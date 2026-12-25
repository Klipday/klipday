import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Prisma } from '../src/generated/prisma/client.js';
import {
  CampaignStatus,
  CronSyncStatus,
  CronTriggerSource,
  RewardModel,
  Role,
  Status,
  SubmissionStatus,
} from '../src/generated/prisma/enums.js';
import {
  CalculateMinimumRequiredBudget,
  CalculateTargetReward,
  ComputeCampaignFifoAllocations,
  ComputeCampaignRewardAllocations,
  ComputeCampaignRewardTargets,
  ComputeCreatorPooledTargets,
  ResolveSettlementRewardFields,
} from '../src/features/admin/admin.helper.js';
import {
  CAMPAIGN_SYNC_DECISION,
  CRON_MESSAGES,
  DEFAULT_CRON_TIMEZONE,
  DEFAULT_METRICS_CRON_EXPRESSION,
  LOCK_LEASE_DURATION_MS,
  SCRAPE_OUTCOME_KIND,
} from '../src/features/cron/cron.constants.js';
import {
  ExecuteCampaignMetricsSync,
  GetCronSchedulerStatus,
  StartAutomatedCronScheduler,
  StopAutomatedCronScheduler,
} from '../src/features/cron/cron.engine.js';
import {
  GetCronStatus,
  TriggerManualMetricsSync,
  TriggerScheduledMetricsSync,
} from '../src/features/cron/cron.handlers.js';
import {
  AssertCampaignAllocationInvariants,
  ClampSafePgInt,
  EvaluateCampaignSyncEligibility,
  ResolveMonotonicVerifiedViews,
  RunBoundedPool,
  VerifyScrapedVideoOwnership,
} from '../src/features/cron/cron.helper.js';
import {
  FinalSubmitVideo,
  JoinCampaign,
} from '../src/features/submission/submission.handlers.js';
import { SUBMISSION_MESSAGES } from '../src/features/submission/submission.constants.js';
import { prisma } from '../src/utils/prisma.js';
import {
  CreateMockNext,
  CreateMockRequest,
  CreateMockResponse,
} from './helpers/mock-express.js';

describe('Daily Automated Metrics & Escrow Calculation Cron Engine', () => {
  describe('1. Exact Reward & FIFO Math Invariants', () => {
    it('calculates target reward with zero IEEE-754 floating-point drift', () => {
      // 1,140 views with Rp 1,000 CPM:
      // Binary64 float (1140 / 1000) * 1000 previously drifted to 1139.9999999999998 -> Math.floor gave 1,139.
      // BigInt Sen-scaled integer division must give exactly 1,140 Rupiah.
      const rewardExact1140 = CalculateTargetReward(1140, 1000, 0, 1000);
      expect(rewardExact1140).toBe(1140);

      const reward570 = CalculateTargetReward(570, 500, 0, 100);
      expect(reward570).toBe(57);
    });

    it('returns zero reward when verified views are below minViews or CPM is zero', () => {
      expect(CalculateTargetReward(999, 1000, 0, 1500)).toBe(0);
      expect(CalculateTargetReward(5000, 1000, 0, 0)).toBe(0);
      expect(CalculateTargetReward(0, 0, 0, 1500)).toBe(0);
    });

    it('respects maxViews threshold when specified', () => {
      // 5,000 views, capped at 3,000 views with Rp 2,000 CPM
      const cappedReward = CalculateTargetReward(5000, 1000, 3000, 2000);
      expect(cappedReward).toBe(6000);
    });

    it('preserves previously locked earnings in Pass 1 and allocates remaining budget FIFO in Pass 2', () => {
      const budget = 10_000;
      const minViews = 1000;
      const maxViews = 0;
      const cpm = 1000;

      // Cycle 1: Sub #1 had 4,000 views (target 4,000), Sub #2 had 6,000 views (target 6,000). Total = 10,000 (budget exhausted).
      // Cycle 2: Sub #1 viral jump to 20,000 views (target 20,000).
      // Sub #2 already locked Rp 6,000 in Cycle 1. Sub #2's 6,000 MUST NOT be clawed back!
      const submissions = [
        { id: 'sub-1', creatorId: 'creator-1', verifiedViews: 20_000, currentEarnings: 4000 },
        { id: 'sub-2', creatorId: 'creator-2', verifiedViews: 6_000, currentEarnings: 6000 },
      ];

      const result = ComputeCampaignFifoAllocations(budget, minViews, maxViews, cpm, submissions);

      expect(result.allocations[0].allocatedEarnings).toBe(4000);
      expect(result.allocations[0].targetEarnings).toBe(20000);
      expect(result.allocations[0].isCappedByBudget).toBe(true);

      expect(result.allocations[1].allocatedEarnings).toBe(6000);
      expect(result.allocations[1].targetEarnings).toBe(6000);
      expect(result.allocations[1].isCappedByBudget).toBe(false);

      expect(result.totalAllocated).toBe(10_000);
      expect(result.remainingRefund).toBe(0);
    });

    it("pools a creator's videos so the minimum applies to their total views", () => {
      // Minimum 10,000 views: 5,000 + 3,000 + 2,000 views together earn the reward for 10,000 views
      const targets = ComputeCreatorPooledTargets(10_000, 1_000_000, 1000, [
        { id: 'video-a', creatorId: 'creator-1', verifiedViews: 5000 },
        { id: 'video-b', creatorId: 'creator-1', verifiedViews: 3000 },
        { id: 'video-c', creatorId: 'creator-1', verifiedViews: 2000 },
      ]);

      expect(targets.get('video-a')).toBe(5000);
      expect(targets.get('video-b')).toBe(3000);
      expect(targets.get('video-c')).toBe(2000);
    });

    it("pays nothing while a creator's pooled views stay under the minimum", () => {
      const targets = ComputeCreatorPooledTargets(10_000, 0, 1000, [
        { id: 'video-a', creatorId: 'creator-1', verifiedViews: 6000 },
        { id: 'video-b', creatorId: 'creator-1', verifiedViews: 3000 },
        { id: 'video-c', creatorId: 'creator-2', verifiedViews: 12_000 },
      ]);

      expect(targets.get('video-a')).toBe(0);
      expect(targets.get('video-b')).toBe(0);
      expect(targets.get('video-c')).toBe(12_000);
    });

    it("claws back a creator's earnings once their pooled views fall under the minimum", () => {
      // The 6,000 view video was disqualified, leaving 3,000 + 2,000 views against a 10,000 view minimum
      const budget = 100_000;
      const submissions = [
        { id: 'video-b', creatorId: 'creator-1', verifiedViews: 3000, currentEarnings: 3000 },
        { id: 'video-c', creatorId: 'creator-1', verifiedViews: 2000, currentEarnings: 2000 },
      ];

      const result = ComputeCampaignFifoAllocations(budget, 10_000, 0, 1000, submissions);

      expect(result.allocations[0].allocatedEarnings).toBe(0);
      expect(result.allocations[1].allocatedEarnings).toBe(0);
      expect(result.totalAllocated).toBe(0);
      expect(result.remainingRefund).toBe(budget);
    });

    it("caps a creator's pooled views at the maximum and fills it in FIFO order", () => {
      // Max 1,000,000 views at Rp 10,000 CPM: 600k + 300k + 400k = 1.3M views, only 1M views are paid
      const targets = ComputeCreatorPooledTargets(10_000, 1_000_000, 10_000, [
        { id: 'video-a', creatorId: 'creator-1', verifiedViews: 600_000 },
        { id: 'video-b', creatorId: 'creator-1', verifiedViews: 300_000 },
        { id: 'video-c', creatorId: 'creator-1', verifiedViews: 400_000 },
      ]);

      expect(targets.get('video-a')).toBe(6_000_000);
      expect(targets.get('video-b')).toBe(3_000_000);
      expect(targets.get('video-c')).toBe(1_000_000);
    });

    it('keeps per-video targets summing exactly to the pooled reward despite Rupiah rounding', () => {
      // CPM Rp 1,500: 333 + 333 + 334 views = 1,000 views, pooled reward exactly Rp 1,500
      const targets = ComputeCreatorPooledTargets(0, 0, 1500, [
        { id: 'video-a', creatorId: 'creator-1', verifiedViews: 333 },
        { id: 'video-b', creatorId: 'creator-1', verifiedViews: 333 },
        { id: 'video-c', creatorId: 'creator-1', verifiedViews: 334 },
      ]);

      const totalTarget = [...targets.values()].reduce((sum, value) => sum + value, 0);
      expect(totalTarget).toBe(CalculateTargetReward(1000, 0, 0, 1500));
    });

    it('applies the pooled cap inside FIFO budget allocation across creators', () => {
      const budget = 5_000;
      const submissions = [
        { id: 'sub-1', creatorId: 'creator-1', verifiedViews: 3000, currentEarnings: 0 },
        { id: 'sub-2', creatorId: 'creator-2', verifiedViews: 2000, currentEarnings: 0 },
        { id: 'sub-3', creatorId: 'creator-1', verifiedViews: 3000, currentEarnings: 0 },
      ];

      // Max 4,000 views per creator: creator-1 earns 3,000 + 1,000, creator-2 earns 2,000, total over budget by 1,000
      const result = ComputeCampaignFifoAllocations(budget, 0, 4000, 1000, submissions);

      expect(result.allocations[0].allocatedEarnings).toBe(3000);
      expect(result.allocations[1].allocatedEarnings).toBe(2000);
      expect(result.allocations[2].targetEarnings).toBe(1000);
      expect(result.allocations[2].allocatedEarnings).toBe(0);
      expect(result.allocations[2].isCappedByBudget).toBe(true);
      expect(result.totalAllocated + result.remainingRefund).toBe(budget);
    });

    it('asserts campaign allocation invariants and catches over-allocation', () => {
      const budget = 10_000;
      const validSummary = {
        allocations: [
          {
            id: 'sub-1',
            verifiedViews: 5000,
            targetEarnings: 5000,
            allocatedEarnings: 5000,
            unpaidShortfall: 0,
            isCappedByBudget: false,
          },
        ],
        totalAllocated: 5000,
        remainingRefund: 5000,
      };

      expect(() => AssertCampaignAllocationInvariants(budget, validSummary, 1)).not.toThrow();

      const invalidSummary = {
        allocations: [
          {
            id: 'sub-1',
            verifiedViews: 5000,
            targetEarnings: 5000,
            allocatedEarnings: 15000,
            unpaidShortfall: 0,
            isCappedByBudget: false,
          },
        ],
        totalAllocated: 15000,
        remainingRefund: 0,
      };

      expect(() => AssertCampaignAllocationInvariants(budget, invalidSummary, 1)).toThrow();
    });
  });

  describe('1b. Reward Allocation by Reward Model', () => {
    const perVideoCampaign = {
      rewardModel: RewardModel.PER_VIDEO,
      budget: new Prisma.Decimal(300_000),
      ratePerVideo: new Prisma.Decimal(100_000),
      cpm: null,
      minViews: null,
      maxViews: null,
    };

    it('pays the fixed price per approved video whatever its views', () => {
      const submissions = [
        { id: 'a', creatorId: 'c-1', verifiedViews: 0 },
        { id: 'b', creatorId: 'c-2', verifiedViews: 250_000 },
      ];

      const targets = ComputeCampaignRewardTargets(perVideoCampaign, submissions);

      expect(targets.get('a')).toBe(100_000);
      expect(targets.get('b')).toBe(100_000);
    });

    it('keeps approved per-video earnings and refunds the unused slots', () => {
      const submissions = [
        { id: 'a', creatorId: 'c-1', verifiedViews: 120, currentEarnings: 100_000 },
        { id: 'b', creatorId: 'c-2', verifiedViews: 0, currentEarnings: 100_000 },
      ];

      const result = ComputeCampaignRewardAllocations(perVideoCampaign, submissions);

      expect(result.allocations.map((item) => item.allocatedEarnings)).toEqual([100_000, 100_000]);
      expect(result.totalAllocated).toBe(200_000);
      expect(result.remainingRefund).toBe(100_000);
      expect(result.totalAllocated + result.remainingRefund).toBe(300_000);
    });

    it('fills an approved per-video row that lost its payout while escrow remains', () => {
      const submissions = [{ id: 'a', creatorId: 'c-1', verifiedViews: 0, currentEarnings: 0 }];

      const result = ComputeCampaignRewardAllocations(perVideoCampaign, submissions);

      expect(result.allocations[0]?.allocatedEarnings).toBe(100_000);
      expect(result.remainingRefund).toBe(200_000);
    });

    it('matches the pooled CPM allocation for CPM campaigns', () => {
      const submissions = [
        { id: 'a', creatorId: 'c-1', verifiedViews: 6000, currentEarnings: 0 },
        { id: 'b', creatorId: 'c-1', verifiedViews: 5000, currentEarnings: 0 },
      ];
      const cpmCampaign = {
        rewardModel: RewardModel.CPM,
        budget: new Prisma.Decimal(100_000),
        cpm: new Prisma.Decimal(1000),
        minViews: 10_000,
        maxViews: 0,
        ratePerVideo: null,
      };

      const unified = ComputeCampaignRewardAllocations(cpmCampaign, submissions);
      const legacy = ComputeCampaignFifoAllocations(100_000, 10_000, 0, 1000, submissions);

      expect(unified).toEqual(legacy);
    });

    it('resolves settlement reward fields with slot count for per-video and nulls for CPM', () => {
      expect(ResolveSettlementRewardFields(perVideoCampaign)).toEqual({
        rewardModel: RewardModel.PER_VIDEO,
        ratePerVideo: 100_000,
        videoSlots: 3,
      });
      expect(ResolveSettlementRewardFields({ budget: new Prisma.Decimal(50_000), cpm: new Prisma.Decimal(1000) })).toEqual({
        rewardModel: RewardModel.CPM,
        ratePerVideo: null,
        videoSlots: null,
      });
    });
  });

  describe('2. Campaign Sync Eligibility & Lifecycle Freezing', () => {
    it('evaluates active running campaign as eligible for sync', () => {
      const evaluation = EvaluateCampaignSyncEligibility({
        budget: 10_000_000,
        allocatedEarnings: 4_000_000,
        endDate: new Date(Date.now() + 86400000),
        finalSnapshotSyncedAt: null,
        now: new Date(),
        forceSingleCampaign: false,
      });

      expect(evaluation.isEligible).toBe(true);
      expect(evaluation.decision).toBe(CAMPAIGN_SYNC_DECISION.ACTIVE_RUNNING);
      expect(evaluation.shouldStampFinalSnapshot).toBe(false);
    });

    it('skips campaigns that have reached BUDGET_FULL during scheduled runs', () => {
      const evaluation = EvaluateCampaignSyncEligibility({
        budget: 5_000_000,
        allocatedEarnings: 5_000_000,
        endDate: new Date(Date.now() + 86400000),
        finalSnapshotSyncedAt: null,
        now: new Date(),
        forceSingleCampaign: false,
      });

      expect(evaluation.isEligible).toBe(false);
      expect(evaluation.decision).toBe(CAMPAIGN_SYNC_DECISION.SKIP_BUDGET_FULL);
    });

    it('executes one post-expiry final snapshot when endDate has passed', () => {
      const evaluation = EvaluateCampaignSyncEligibility({
        budget: 10_000_000,
        allocatedEarnings: 2_000_000,
        endDate: new Date(Date.now() - 3600000), // Ended 1 hour ago
        finalSnapshotSyncedAt: null,
        now: new Date(),
        forceSingleCampaign: false,
      });

      expect(evaluation.isEligible).toBe(true);
      expect(evaluation.decision).toBe(CAMPAIGN_SYNC_DECISION.POST_EXPIRY_FINAL_SNAPSHOT);
      expect(evaluation.shouldStampFinalSnapshot).toBe(true);
    });

    it('skips expired campaigns that have already been snapshotted', () => {
      const evaluation = EvaluateCampaignSyncEligibility({
        budget: 10_000_000,
        allocatedEarnings: 2_000_000,
        endDate: new Date(Date.now() - 3600000),
        finalSnapshotSyncedAt: new Date(Date.now() - 1800000),
        now: new Date(),
        forceSingleCampaign: false,
      });

      expect(evaluation.isEligible).toBe(false);
      expect(evaluation.decision).toBe(CAMPAIGN_SYNC_DECISION.SKIP_EXPIRED_ALREADY_SNAPSHOTTED);
    });

    it('permits manual force sync even on budget-full or expired campaigns', () => {
      const evaluation = EvaluateCampaignSyncEligibility({
        budget: 10_000_000,
        allocatedEarnings: 10_000_000,
        endDate: new Date(Date.now() - 3600000),
        finalSnapshotSyncedAt: new Date(),
        now: new Date(),
        forceSingleCampaign: true,
      });

      expect(evaluation.isEligible).toBe(true);
      expect(evaluation.decision).toBe(CAMPAIGN_SYNC_DECISION.MANUAL_FORCE_SYNC);
    });
  });

  describe('3. Monotonic Views, Ownership Validation & Concurrency Pool', () => {
    it('maintains monotonic high-water mark if scraped view count dips', () => {
      const result = ResolveMonotonicVerifiedViews(15420, 15410);
      expect(result).toBe(15420);

      const increased = ResolveMonotonicVerifiedViews(15420, 16000);
      expect(increased).toBe(16000);
    });

    it('validates video author ownership against linked social account', () => {
      const linkedAccount = {
        id: 'acc-1',
        username: 'klipcreator',
        platformUserId: 'uid-12345',
        status: Status.ACTIVE,
      };

      // Match by UID
      expect(
        VerifyScrapedVideoOwnership(
          {
            id: 'v-1',
            url: 'https://tiktok.com/@newhandle/video/1',
            authorPlatformUserId: 'uid-12345',
            authorUsername: 'newhandle',
          },
          linkedAccount,
        ),
      ).toBe(true);

      // Match by username fallback
      expect(
        VerifyScrapedVideoOwnership(
          {
            id: 'v-2',
            url: 'https://tiktok.com/@klipcreator/video/2',
            authorPlatformUserId: undefined,
            authorUsername: 'KLIPCREATOR',
          },
          linkedAccount,
        ),
      ).toBe(true);

      // Mismatch
      expect(
        VerifyScrapedVideoOwnership(
          {
            id: 'v-3',
            url: 'https://tiktok.com/@hijacker/video/3',
            authorPlatformUserId: 'uid-99999',
            authorUsername: 'hijacker',
          },
          linkedAccount,
        ),
      ).toBe(false);

      // Fail-closed when linked social account snapshot is missing
      expect(
        VerifyScrapedVideoOwnership(
          {
            id: 'v-4',
            url: 'https://tiktok.com/@anyone/video/4',
            authorPlatformUserId: 'uid-00001',
            authorUsername: 'anyone',
          },
          null,
        ),
      ).toBe(false);
    });

    it('processes items through bounded concurrency pool without dropping elements', async () => {
      const items = [1, 2, 3, 4, 5, 6, 7, 8];
      const results = await RunBoundedPool(items, 3, async (item) => item * 2);
      expect(results).toEqual([2, 4, 6, 8, 10, 12, 14, 16]);
    });
  });

  describe('4. Scheduler Configuration & Live Status', () => {
    it('returns configured daily 00:00 WIB schedule and timezone in runtime snapshot', () => {
      const status = GetCronSchedulerStatus();
      expect(status.cronExpression).toBe(DEFAULT_METRICS_CRON_EXPRESSION);
      expect(status.cronExpression).toBe('0 0 * * *');
      expect(status.timezone).toBe(DEFAULT_CRON_TIMEZONE);
      expect(status.timezone).toBe('Asia/Jakarta');
      expect(status.isRunning).toBe(false);
    });

    it('skips starting automated timer in test environment', () => {
      const job = StartAutomatedCronScheduler();
      expect(job).toBeNull();
      StopAutomatedCronScheduler();
    });
  });

  describe('5. Admin Cron Endpoints (GET /admin/cron/status & POST /admin/cron/metrics-sync)', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('requires authentication on GET /admin/cron/status (401)', async () => {
      const req = CreateMockRequest({ account: undefined });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await GetCronStatus(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: CRON_MESSAGES.AUTH_REQUIRED }),
      );
    });

    it('blocks non-admin roles on GET /admin/cron/status (403)', async () => {
      const req = CreateMockRequest({
        account: { sub: 'creator-acc', role: Role.CREATOR },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await GetCronStatus(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: CRON_MESSAGES.ADMIN_ONLY }),
      );
    });

    it('returns live status and recent runs for authenticated ADMIN (200)', async () => {
      const findFirstMock = jest.spyOn(prisma.cronJobLock, 'findFirst').mockResolvedValue(null);
      const findManyMock = jest.spyOn(prisma.cronSyncRun, 'findMany').mockResolvedValue([]);

      const req = CreateMockRequest({
        account: { sub: 'admin-acc', role: Role.ADMIN },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await GetCronStatus(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'success',
          data: expect.objectContaining({
            cronExpression: '0 0 * * *',
            timezone: 'Asia/Jakarta',
            recentRuns: expect.any(Array),
          }),
        }),
      );

      findFirstMock.mockRestore();
      findManyMock.mockRestore();
    });

    it('validates target campaign on POST /admin/cron/metrics-sync and returns 404 if missing', async () => {
      const findFirstMock = jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(null);

      const req = CreateMockRequest({
        account: { sub: 'admin-acc', role: Role.ADMIN },
        body: { campaignId: 'c9f0c2e6-7a1b-4f5d-9b8a-3e2c1d0f5e6a' },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await TriggerManualMetricsSync(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: CRON_MESSAGES.CAMPAIGN_NOT_FOUND }),
      );

      findFirstMock.mockRestore();
    });

    it('rejects scheduled cron sync with 503 when CRON_SECRET is missing and 401 when bearer token mismatches', async () => {
      const prevSecret = process.env.CRON_SECRET;
      delete process.env.CRON_SECRET;

      const reqMissing = CreateMockRequest({ headers: {} });
      const { res: resMissing, statusMock: statusMissing, jsonMock: jsonMissing } = CreateMockResponse();
      await TriggerScheduledMetricsSync(reqMissing, resMissing, CreateMockNext());
      expect(statusMissing).toHaveBeenCalledWith(503);
      expect(jsonMissing).toHaveBeenCalledWith(
        expect.objectContaining({ message: CRON_MESSAGES.CRON_SECRET_MISSING }),
      );

      process.env.CRON_SECRET = 'super-secret-launch-token';
      const reqBad = CreateMockRequest({ headers: { authorization: 'Bearer wrong-token' } });
      const { res: resBad, statusMock: statusBad, jsonMock: jsonBad } = CreateMockResponse();
      await TriggerScheduledMetricsSync(reqBad, resBad, CreateMockNext());
      expect(statusBad).toHaveBeenCalledWith(401);
      expect(jsonBad).toHaveBeenCalledWith(
        expect.objectContaining({ message: CRON_MESSAGES.CRON_SECRET_INVALID }),
      );

      if (prevSecret === undefined) {
        delete process.env.CRON_SECRET;
      } else {
        process.env.CRON_SECRET = prevSecret;
      }
    });
  });

  describe('6. Escrow Entry Gate Defense (JoinCampaign & FinalSubmitVideo)', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('rejects JoinCampaign when remaining campaign escrow is fully allocated (BUDGET_FULL)', async () => {
      const campaignMock = {
        id: 'camp-1',
        budget: new Prisma.Decimal(100_000),
        cpm: new Prisma.Decimal(1000),
        minViews: 1000,
        endDate: new Date(Date.now() + 86400000),
        submissions: [
          { earnings: new Prisma.Decimal(100_000) }, // 100% budget allocated
        ],
      };
      const creatorMock = { id: 'creator-1', accountId: 'creator-acc', dateOfBirth: new Date('2000-05-15') };

      const findCampaignMock = jest
        .spyOn(prisma.campaign, 'findFirst')
        .mockResolvedValue(campaignMock as never);
      const findCreatorMock = jest
        .spyOn(prisma.creator, 'findFirst')
        .mockResolvedValue(creatorMock as never);
      const findExistingSubmissionMock = jest
        .spyOn(prisma.submission, 'findFirst')
        .mockResolvedValue(null);
      const aggregateMock = jest
        .spyOn(prisma.submission, 'aggregate')
        .mockResolvedValue({ _sum: { earnings: new Prisma.Decimal(100_000) } } as never);

      const req = CreateMockRequest({
        account: { sub: 'creator-acc', role: Role.CREATOR },
        params: { id: 'camp-1' },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await JoinCampaign(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: SUBMISSION_MESSAGES.CAMPAIGN_BUDGET_FULL }),
      );

      findCampaignMock.mockRestore();
      findCreatorMock.mockRestore();
      findExistingSubmissionMock.mockRestore();
      aggregateMock.mockRestore();
    });

    it('rejects JoinCampaign when remaining escrow is at or below 10% of the budget (BUDGET_ALMOST_FULL)', async () => {
      const campaignMock = {
        id: 'camp-1',
        budget: new Prisma.Decimal(100_000),
        cpm: new Prisma.Decimal(1000),
        minViews: 1000,
        endDate: new Date(Date.now() + 86400000),
      };

      const findCampaignMock = jest
        .spyOn(prisma.campaign, 'findFirst')
        .mockResolvedValue(campaignMock as never);
      const findCreatorMock = jest
        .spyOn(prisma.creator, 'findFirst')
        .mockResolvedValue({ id: 'creator-1', accountId: 'creator-acc', dateOfBirth: new Date('2000-05-15') } as never);
      const findExistingSubmissionMock = jest
        .spyOn(prisma.submission, 'findFirst')
        .mockResolvedValue(null);
      const aggregateMock = jest
        .spyOn(prisma.submission, 'aggregate')
        .mockResolvedValue({ _sum: { earnings: new Prisma.Decimal(90_000) } } as never);
      const createSubmissionMock = jest.spyOn(prisma.submission, 'create');

      const req = CreateMockRequest({
        account: { sub: 'creator-acc', role: Role.CREATOR },
        params: { id: 'camp-1' },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await JoinCampaign(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: SUBMISSION_MESSAGES.CAMPAIGN_BUDGET_ALMOST_FULL }),
      );
      expect(createSubmissionMock).not.toHaveBeenCalled();

      findCampaignMock.mockRestore();
      findCreatorMock.mockRestore();
      findExistingSubmissionMock.mockRestore();
      aggregateMock.mockRestore();
      createSubmissionMock.mockRestore();
    });

    it('allows JoinCampaign when remaining escrow is just above 10% of the budget', async () => {
      const campaignMock = {
        id: 'camp-1',
        budget: new Prisma.Decimal(100_000),
        cpm: new Prisma.Decimal(1000),
        minViews: 1000,
        endDate: new Date(Date.now() + 86400000),
        platforms: ['TIKTOK'],
      };

      const findCampaignMock = jest
        .spyOn(prisma.campaign, 'findFirst')
        .mockResolvedValue(campaignMock as never);
      const findCreatorMock = jest
        .spyOn(prisma.creator, 'findFirst')
        .mockResolvedValue({ id: 'creator-1', accountId: 'creator-acc', dateOfBirth: new Date('2000-05-15') } as never);
      const findExistingSubmissionMock = jest
        .spyOn(prisma.submission, 'findFirst')
        .mockResolvedValue(null);
      const aggregateMock = jest
        .spyOn(prisma.submission, 'aggregate')
        .mockResolvedValue({ _sum: { earnings: new Prisma.Decimal(89_999) } } as never);
      const createSubmissionMock = jest
        .spyOn(prisma.submission, 'create')
        .mockResolvedValue({ id: 'sub-new' } as never);

      const req = CreateMockRequest({
        account: { sub: 'creator-acc', role: Role.CREATOR },
        params: { id: 'camp-1' },
      });
      const { res, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await JoinCampaign(req, res, next);

      expect(createSubmissionMock).toHaveBeenCalled();
      expect(jsonMock).not.toHaveBeenCalledWith(
        expect.objectContaining({ message: SUBMISSION_MESSAGES.CAMPAIGN_BUDGET_ALMOST_FULL }),
      );

      findCampaignMock.mockRestore();
      findCreatorMock.mockRestore();
      findExistingSubmissionMock.mockRestore();
      aggregateMock.mockRestore();
      createSubmissionMock.mockRestore();
    });

    it('rejects FinalSubmitVideo when campaign budget is already 100% allocated', async () => {
      const existingSubMock = {
        id: 'sub-1',
        submissionStatus: SubmissionStatus.JOINED,
        campaign: {
          id: 'camp-1',
          status: Status.ACTIVE,
          campaignStatus: CampaignStatus.ACTIVE,
          budget: new Prisma.Decimal(50_000),
          endDate: new Date(Date.now() + 86400000),
        },
      };

      const findCreatorMock = jest
        .spyOn(prisma.creator, 'findFirst')
        .mockResolvedValue({ id: 'creator-1' } as never);
      const findExistingSubMock = jest
        .spyOn(prisma.submission, 'findMany')
        .mockResolvedValue([existingSubMock] as never);
      const aggregateMock = jest
        .spyOn(prisma.submission, 'aggregate')
        .mockResolvedValue({ _sum: { earnings: new Prisma.Decimal(50_000) } } as never);

      const req = CreateMockRequest({
        account: { sub: 'creator-acc', role: Role.CREATOR },
        params: { id: 'camp-1' },
        body: {
          liveVideoUrl: 'https://www.tiktok.com/@creator/video/1234567890123456789',
          thumbnailUrl: 'https://p16-sign-sg.tiktokcdn.com/thumb.jpg',
          videoCaption: 'Klipday campaign video review',
          socialAccountId: '11111111-1111-4111-8111-111111111111',
        },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      await FinalSubmitVideo(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: SUBMISSION_MESSAGES.CAMPAIGN_BUDGET_FULL }),
      );

      findCreatorMock.mockRestore();
      findExistingSubMock.mockRestore();
      aggregateMock.mockRestore();
    });
  });

  describe('7. Calculation Drift, Transient Freeze Protection & Stale Lock Recovery', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('calculates exact minimum required budget with BigInt ceil division and zero float drift', () => {
      expect(CalculateMinimumRequiredBudget(570, 100)).toBe(57);
      expect(CalculateMinimumRequiredBudget(1140, 1000)).toBe(1140);
      expect(CalculateMinimumRequiredBudget(1500, 1001)).toBe(1502);
      expect(CalculateTargetReward(1500, 1500, 0, 1001)).toBe(1501);
    });

    it('reports scheduler enabled when CRON_ENABLED=false but CRON_SECRET is configured for an external scheduler', () => {
      const prevCronEnabled = process.env.CRON_ENABLED;
      const prevSecret = process.env.CRON_SECRET;

      process.env.CRON_ENABLED = 'false';
      process.env.CRON_SECRET = 'external-cron-secret';

      const status = GetCronSchedulerStatus();
      expect(status.isEnabled).toBe(true);
      expect(status.nextRunAt).toBeInstanceOf(Date);

      delete process.env.CRON_SECRET;
      const disabledStatus = GetCronSchedulerStatus();
      expect(disabledStatus.isEnabled).toBe(false);
      expect(disabledStatus.nextRunAt).toBeNull();

      if (prevCronEnabled === undefined) {
        delete process.env.CRON_ENABLED;
      } else {
        process.env.CRON_ENABLED = prevCronEnabled;
      }
      if (prevSecret === undefined) {
        delete process.env.CRON_SECRET;
      } else {
        process.env.CRON_SECRET = prevSecret;
      }
    });

    it('does not stamp finalSnapshotSyncedAt when expired campaign experiences TRANSIENT_ERROR, and recovers stale RUNNING runs', async () => {
      const now = new Date('2026-12-03T12:00:00.000Z');
      const pastEndDate = new Date('2026-12-02T12:00:00.000Z');

      const reclaimMock = jest
        .spyOn(prisma.cronJobLock, 'updateMany')
        .mockResolvedValue({ count: 1 } as never);
      const staleRunRecoverMock = jest
        .spyOn(prisma.cronSyncRun, 'updateMany')
        .mockResolvedValue({ count: 1 } as never);
      const createRunMock = jest
        .spyOn(prisma.cronSyncRun, 'create')
        .mockResolvedValue({ id: 'run-transient-1' } as never);
      const updateRunMock = jest.spyOn(prisma.cronSyncRun, 'update').mockResolvedValue({
        id: 'run-transient-1',
        triggerSource: CronTriggerSource.SCHEDULED,
        triggeredByAccountId: null,
        targetCampaignId: null,
        cronStatus: CronSyncStatus.PARTIAL_FAILURE,
        startedAt: now,
        finishedAt: now,
        durationMs: 10,
        campaignsEvaluated: 1,
        campaignsSynced: 1,
        campaignsSkippedFrozen: 0,
        submissionsScraped: 1,
        submissionsUpdated: 0,
        submissionsFailed: 1,
        totalViewsDelta: 0,
        totalAllocatedDelta: new Prisma.Decimal(0),
        errorMessage: null,
        createdAt: now,
      } as never);

      const expiredCampaignRecord = {
        id: 'camp-expired-1',
        title: 'Expired Promo',
        cpm: new Prisma.Decimal(1000),
        minViews: 1000,
        maxViews: 0,
        budget: new Prisma.Decimal(100_000),
        endDate: pastEndDate,
        lastMetricsSyncedAt: null,
        finalSnapshotSyncedAt: null,
        submissions: [
          {
            id: 'sub-expired-1',
            platform: 'TIKTOK',
            liveVideoUrl: 'https://www.tiktok.com/@creator/video/7400000000000000001',
            verifiedViews: 1000,
            earnings: new Prisma.Decimal(1000),
            syncFailureStreak: 0,
            lastSyncError: null,
            socialAccount: {
              id: 'soc-1',
              platform: 'TIKTOK',
              username: 'creator',
              platformUserId: 'uid-1',
              status: Status.ACTIVE,
            },
          },
        ],
      };

      const findCampaignsMock = jest
        .spyOn(prisma.campaign, 'findMany')
        .mockResolvedValue([expiredCampaignRecord] as never);

      // Force network failure so ScrapeSubmissionMetricsWithRetry returns TRANSIENT_ERROR
      const fetchSpy = jest
        .spyOn(globalThis, 'fetch')
        .mockRejectedValue(new Error('Upstream 503 temporary network outage'));

      const txCampaignUpdateMock = jest.fn<(args: unknown) => Promise<unknown>>().mockResolvedValue({});
      const txSubUpdateMock = jest.fn<() => Promise<unknown>>().mockResolvedValue({});

      const txMock = {
        $queryRaw: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
        campaign: {
          findFirst: jest.fn<() => Promise<unknown>>().mockResolvedValue({
            id: 'camp-expired-1',
            campaignStatus: CampaignStatus.ACTIVE,
            budget: new Prisma.Decimal(100_000),
            minViews: 1000,
            maxViews: 0,
            cpm: new Prisma.Decimal(1000),
            endDate: pastEndDate,
            finalSnapshotSyncedAt: null,
          }),
          update: txCampaignUpdateMock,
        },
        submission: {
          findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([
            {
              id: 'sub-expired-1',
              verifiedViews: 1000,
              earnings: new Prisma.Decimal(1000),
              syncFailureStreak: 0,
              lastSyncError: null,
            },
          ]),
          update: txSubUpdateMock,
        },
      };

      const txSpy = jest
        .spyOn(prisma, '$transaction')
        .mockImplementation(async (cb: (tx: never) => Promise<unknown>) => cb(txMock as never));

      const syncResult = await ExecuteCampaignMetricsSync({
        triggerSource: CronTriggerSource.SCHEDULED,
        now,
        scrapeConfigOverride: {
          maxRetries: 0,
          interRequestPacingMs: 0,
        },
      });

      expect(syncResult.acquiredLock).toBe(true);
      expect(syncResult.run?.cronStatus).toBe(CronSyncStatus.PARTIAL_FAILURE);
      expect(syncResult.run?.submissionsFailed).toBe(1);

      // Verify stale RUNNING run recovery used LOCK_LEASE_DURATION_MS cutoff
      expect(staleRunRecoverMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            cronStatus: CronSyncStatus.RUNNING,
            startedAt: {
              lte: new Date(now.getTime() - LOCK_LEASE_DURATION_MS),
            },
          },
          data: expect.objectContaining({
            cronStatus: CronSyncStatus.FAILED,
            errorMessage: CRON_MESSAGES.STALE_RUN_RECOVERED,
          }),
        }),
      );

      // CRITICAL: finalSnapshotSyncedAt MUST remain unstamped so next cron retries this expired campaign!
      expect(txCampaignUpdateMock).toHaveBeenCalledWith({
        where: { id: 'camp-expired-1' },
        data: {
          lastMetricsSyncedAt: now,
        },
      });

      fetchSpy.mockRestore();
      txSpy.mockRestore();
      reclaimMock.mockRestore();
      staleRunRecoverMock.mockRestore();
      createRunMock.mockRestore();
      updateRunMock.mockRestore();
      findCampaignsMock.mockRestore();
    });

    it('keeps per-video payouts at the fixed price when the daily sync recalculates rewards', async () => {
      const now = new Date('2026-12-03T12:00:00.000Z');
      const futureEndDate = new Date('2027-01-03T12:00:00.000Z');

      const reclaimMock = jest.spyOn(prisma.cronJobLock, 'updateMany').mockResolvedValue({ count: 1 } as never);
      const staleRunRecoverMock = jest.spyOn(prisma.cronSyncRun, 'updateMany').mockResolvedValue({ count: 0 } as never);
      const createRunMock = jest.spyOn(prisma.cronSyncRun, 'create').mockResolvedValue({ id: 'run-pv-1' } as never);
      const updateRunMock = jest.spyOn(prisma.cronSyncRun, 'update').mockResolvedValue({
        id: 'run-pv-1',
        triggerSource: CronTriggerSource.SCHEDULED,
        triggeredByAccountId: null,
        targetCampaignId: null,
        cronStatus: CronSyncStatus.PARTIAL_FAILURE,
        startedAt: now,
        finishedAt: now,
        durationMs: 10,
        campaignsEvaluated: 1,
        campaignsSynced: 1,
        campaignsSkippedFrozen: 0,
        submissionsScraped: 1,
        submissionsUpdated: 0,
        submissionsFailed: 1,
        totalViewsDelta: 0,
        totalAllocatedDelta: new Prisma.Decimal(0),
        errorMessage: null,
        createdAt: now,
      } as never);

      const findCampaignsMock = jest.spyOn(prisma.campaign, 'findMany').mockResolvedValue([
        {
          id: 'camp-pv-1',
          title: 'UGC Per Video',
          cpm: null,
          minViews: null,
          maxViews: null,
          budget: new Prisma.Decimal(300_000),
          endDate: futureEndDate,
          lastMetricsSyncedAt: null,
          finalSnapshotSyncedAt: null,
          submissions: [
            {
              id: 'sub-pv-1',
              platform: 'TIKTOK',
              liveVideoUrl: 'https://www.tiktok.com/@creator/video/7400000000000000002',
              verifiedViews: 120,
              earnings: new Prisma.Decimal(100_000),
              syncFailureStreak: 0,
              lastSyncError: null,
              socialAccount: {
                id: 'soc-1',
                platform: 'TIKTOK',
                username: 'creator',
                platformUserId: 'uid-1',
                status: Status.ACTIVE,
              },
            },
          ],
        },
      ] as never);

      const fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Upstream 503'));

      const txSubUpdateMock = jest.fn<(args: unknown) => Promise<unknown>>().mockResolvedValue({});
      const txMock = {
        $queryRaw: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
        campaign: {
          findFirst: jest.fn<() => Promise<unknown>>().mockResolvedValue({
            id: 'camp-pv-1',
            campaignStatus: CampaignStatus.ACTIVE,
            rewardModel: RewardModel.PER_VIDEO,
            ratePerVideo: new Prisma.Decimal(100_000),
            budget: new Prisma.Decimal(300_000),
            minViews: null,
            maxViews: null,
            cpm: null,
            endDate: futureEndDate,
            finalSnapshotSyncedAt: null,
          }),
          update: jest.fn<() => Promise<unknown>>().mockResolvedValue({}),
        },
        submission: {
          findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([
            {
              id: 'sub-pv-1',
              creatorId: 'creator-1',
              verifiedViews: 120,
              earnings: new Prisma.Decimal(100_000),
              syncFailureStreak: 0,
              lastSyncError: null,
            },
          ]),
          update: txSubUpdateMock,
        },
      };
      const txSpy = jest
        .spyOn(prisma, '$transaction')
        .mockImplementation(async (cb: (tx: never) => Promise<unknown>) => cb(txMock as never));

      const syncResult = await ExecuteCampaignMetricsSync({
        triggerSource: CronTriggerSource.SCHEDULED,
        now,
        scrapeConfigOverride: { maxRetries: 0, interRequestPacingMs: 0 },
      });

      expect(syncResult.acquiredLock).toBe(true);
      // The failed scrape still writes the failure streak, so the row update shows the recalculated earnings
      expect(txSubUpdateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sub-pv-1' },
          data: expect.objectContaining({ earnings: 100_000 }),
        }),
      );

      fetchSpy.mockRestore();
      txSpy.mockRestore();
      reclaimMock.mockRestore();
      staleRunRecoverMock.mockRestore();
      createRunMock.mockRestore();
      updateRunMock.mockRestore();
      findCampaignsMock.mockRestore();
    });
  });
});
