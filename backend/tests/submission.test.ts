import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  ALL_STATUS_FILTER,
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  MAX_CAPTION_LENGTH,
  MAX_LIMIT,
  MAX_REVIEW_NOTE_LENGTH,
  MAX_SEARCH_LENGTH,
  REVIEWABLE_SUBMISSION_STATUSES,
  SUBMISSION_MESSAGES,
  SUBMISSION_SORT,
  SUBMISSION_SORT_OPTIONS,
} from '../src/features/submission/submission.constants.js';
import {
  AcceptSubmission,
  FinalSubmitVideo,
  GetCampaignSubmissions,
  GetCreatorSubmissions,
  GetMyCampaignSubmission,
  JoinCampaign,
  RejectSubmission,
  RequestSubmissionRevision,
  SaveDraftSubmission,
} from '../src/features/submission/submission.handlers.js';
import {
  BuildSubmissionsOrderBy,
  BuildSubmissionsWhereClause,
  FormatCampaignSubmissionReviewItem,
  FormatSubmissionResponse,
} from '../src/features/submission/submission.helper.js';
import {
  FinalSubmitVideoSchema,
  RejectSubmissionSchema,
  RequestRevisionSchema,
  SaveDraftSubmissionSchema,
  SubmissionQuerySchema,
} from '../src/features/submission/submission.validators.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { CampaignStatus, Platform, RewardModel, Role, Status, SubmissionStatus } from '../src/generated/prisma/enums.js';
import { prisma } from '../src/utils/prisma.js';
import { CreateMockNext, CreateMockRequest, CreateMockResponse } from './helpers/mock-express.js';

describe('Submission Feature Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(prisma.submission, 'aggregate').mockResolvedValue({
      _sum: { earnings: 0 },
    } as never);
  });

  const futureEndDate = new Date();
  futureEndDate.setDate(futureEndDate.getDate() + 14);

  const mockActiveCampaign = {
    id: 'camp-uuid-1',
    title: 'Awesome Campaign',
    cpm: 50000,
    minViews: 1000,
    budget: 500000,
    platforms: [Platform.TIKTOK],
    maxSubmissions: 1,
    endDate: futureEndDate,
    status: Status.ACTIVE,
    campaignStatus: CampaignStatus.ACTIVE,
  };

  const mockCreator = {
    id: 'creator-uuid-1',
    accountId: 'acc-creator-1',
    fullName: 'Budi Santoso',
    dateOfBirth: new Date('2000-05-15'),
    status: Status.ACTIVE,
  };

  const mockSocialAccount = {
    id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    creatorId: mockCreator.id,
    platform: Platform.TIKTOK,
    username: 'budiclipper',
    avatarUrl: 'https://example.com/avatar.jpg',
    followersCount: 15000,
    isVerified: true,
    verifiedAt: new Date('2026-02-01T00:00:00Z'),
    status: Status.ACTIVE,
  };

  const mockSubmissionRow = {
    id: 'sub-uuid-1',
    campaignId: mockActiveCampaign.id,
    creatorId: mockCreator.id,
    draftVideoUrl: null,
    liveVideoUrl: 'https://www.tiktok.com/@budiclipper/video/7123456789012345678',
    thumbnailUrl: 'https://example.com/thumb.jpg',
    videoCaption: 'Amazing clipping #klipday',
    submissionStatus: SubmissionStatus.JOINED,
    reviewNote: null,
    verifiedViews: 2500,
    earnings: { toString: () => '125000.00' },
    submittedAt: null,
    createdAt: new Date('2026-03-01T00:00:00Z'),
    updatedAt: new Date('2026-03-01T00:00:00Z'),
    socialAccount: mockSocialAccount,
  };

  // ===========================================================================
  // 1. Helpers & Domain Logic Tests
  // ===========================================================================
  describe('Helpers & Domain Logic Suite', () => {
    describe('FormatSubmissionResponse', () => {
      it('serializes Decimal earnings to string and preserves DTO structure', () => {
        const formatted = FormatSubmissionResponse(mockSubmissionRow as never);

        expect(formatted.id).toBe(mockSubmissionRow.id);
        expect(formatted.earnings).toBe('125000.00');
        expect(formatted.liveVideoUrl).toBe(mockSubmissionRow.liveVideoUrl);
        expect(formatted.socialAccount?.username).toBe('budiclipper');
      });

      it('handles null optional fields gracefully', () => {
        const rowWithNulls = {
          ...mockSubmissionRow,
          draftVideoUrl: null,
          liveVideoUrl: null,
          thumbnailUrl: null,
          videoCaption: null,
          reviewNote: null,
          submittedAt: null,
          socialAccount: null,
        };
        const formatted = FormatSubmissionResponse(rowWithNulls as never);

        expect(formatted.liveVideoUrl).toBeNull();
        expect(formatted.socialAccount).toBeNull();
      });
    });

    describe('FormatCampaignSubmissionReviewItem', () => {
      it('formats creator and social account relations for review lists', () => {
        const item = FormatCampaignSubmissionReviewItem({
          ...mockSubmissionRow,
          creator: { id: mockCreator.id, fullName: mockCreator.fullName, avatarUrl: null },
          socialAccount: {
            id: mockSocialAccount.id,
            username: mockSocialAccount.username,
            avatarUrl: mockSocialAccount.avatarUrl,
            followersCount: mockSocialAccount.followersCount,
          },
        });

        expect(item.id).toBe(mockSubmissionRow.id);
        expect(item.creator.fullName).toBe('Budi Santoso');
        expect(item.socialAccount?.username).toBe('budiclipper');
        expect(item.earnings).toBe('125000.00');
      });
    });

    describe('BuildSubmissionsWhereClause', () => {
      it('excludes JOINED status by default when no status filter is provided', () => {
        const where = BuildSubmissionsWhereClause('camp-1', {});

        expect(where.campaignId).toBe('camp-1');
        expect(where.status).toBe(Status.ACTIVE);
        expect(where.submissionStatus).toEqual({ not: SubmissionStatus.JOINED });
      });

      it('excludes JOINED status when status filter is ALL', () => {
        const where = BuildSubmissionsWhereClause('camp-1', { status: ALL_STATUS_FILTER });

        expect(where.submissionStatus).toEqual({ not: SubmissionStatus.JOINED });
      });

      it('filters by specific SubmissionStatus when specified', () => {
        const where = BuildSubmissionsWhereClause('camp-1', {
          status: SubmissionStatus.APPROVED,
        });

        expect(where.submissionStatus).toBe(SubmissionStatus.APPROVED);
      });

      it('applies OR case-insensitive search across caption, username, and creator fullName', () => {
        const where = BuildSubmissionsWhereClause('camp-1', { search: ' viral ' });

        expect(where.OR).toBeDefined();
        expect(where.OR).toHaveLength(3);
        expect(where.OR).toEqual([
          { videoCaption: { contains: 'viral', mode: 'insensitive' } },
          { socialAccount: { username: { contains: 'viral', mode: 'insensitive' } } },
          { creator: { fullName: { contains: 'viral', mode: 'insensitive' } } },
        ]);
      });

      it('ignores whitespace-only search string', () => {
        const where = BuildSubmissionsWhereClause('camp-1', { search: '   ' });

        expect(where.OR).toBeUndefined();
      });
    });

    describe('BuildSubmissionsOrderBy', () => {
      it('returns desc ordering on verifiedViews for views_desc', () => {
        const orderBy = BuildSubmissionsOrderBy(SUBMISSION_SORT.VIEWS_DESC);
        expect(orderBy).toEqual({ verifiedViews: 'desc' });
      });

      it('returns asc ordering on verifiedViews for views_asc', () => {
        const orderBy = BuildSubmissionsOrderBy(SUBMISSION_SORT.VIEWS_ASC);
        expect(orderBy).toEqual({ verifiedViews: 'asc' });
      });

      it('returns asc ordering on submittedAt for oldest', () => {
        const orderBy = BuildSubmissionsOrderBy(SUBMISSION_SORT.OLDEST);
        expect(orderBy).toEqual({ submittedAt: 'asc' });
      });

      it('defaults to desc ordering on submittedAt for latest or undefined', () => {
        expect(BuildSubmissionsOrderBy(SUBMISSION_SORT.LATEST)).toEqual({ submittedAt: 'desc' });
        expect(BuildSubmissionsOrderBy(undefined)).toEqual({ submittedAt: 'desc' });
      });
    });
  });

  // ===========================================================================
  // 2. Validators Suite (Zod Schemas)
  // ===========================================================================
  describe('Validators Suite (Zod Schemas)', () => {
    describe('SaveDraftSubmissionSchema', () => {
      it('validates a valid draft payload successfully', () => {
        const result = SaveDraftSubmissionSchema.safeParse({
          liveVideoUrl: 'https://www.tiktok.com/@user/video/1234567890',
          thumbnailUrl: 'https://p16-sign-sg.tiktokcdn.com/thumbnail.png',
          videoCaption: 'Caption for draft',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });

        expect(result.success).toBe(true);
      });

      it('rejects non-TikTok liveVideoUrl and SSRF thumbnailUrl hosts', () => {
        const evilVideo = SaveDraftSubmissionSchema.safeParse({
          liveVideoUrl: 'https://evil.com/video/12345',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });
        expect(evilVideo.success).toBe(false);

        const ssrfThumb = SaveDraftSubmissionSchema.safeParse({
          liveVideoUrl: 'https://www.tiktok.com/@user/video/1234567890',
          thumbnailUrl: 'http://169.254.169.254/latest/meta-data/',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });
        expect(ssrfThumb.success).toBe(false);
      });

      it('fails when liveVideoUrl is missing or invalid URL', () => {
        const missingUrl = SaveDraftSubmissionSchema.safeParse({
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });
        expect(missingUrl.success).toBe(false);
        if (!missingUrl.success) {
          expect(missingUrl.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.VIDEO_URL_REQUIRED);
        }

        const invalidUrl = SaveDraftSubmissionSchema.safeParse({
          liveVideoUrl: 'not-a-valid-url',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });
        expect(invalidUrl.success).toBe(false);
        if (!invalidUrl.success) {
          expect(invalidUrl.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.VIDEO_URL_INVALID);
        }
      });

      it('fails when socialAccountId is not a valid UUID', () => {
        const result = SaveDraftSubmissionSchema.safeParse({
          liveVideoUrl: 'https://www.tiktok.com/@user/video/1234567890',
          socialAccountId: 'invalid-non-uuid-string',
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.SOCIAL_ACCOUNT_ID_INVALID);
        }
      });

      it('fails when videoCaption exceeds MAX_CAPTION_LENGTH (2000)', () => {
        const longCaption = 'a'.repeat(MAX_CAPTION_LENGTH + 1);
        const result = SaveDraftSubmissionSchema.safeParse({
          liveVideoUrl: 'https://www.tiktok.com/@user/video/1234567890',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
          videoCaption: longCaption,
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.CAPTION_MAX_EXCEEDED);
        }
      });
    });

    describe('FinalSubmitVideoSchema', () => {
      it('validates a complete valid final submission payload', () => {
        const result = FinalSubmitVideoSchema.safeParse({
          liveVideoUrl: 'https://www.tiktok.com/@budiclipper/video/7123456789012345678',
          thumbnailUrl: 'https://p16-sign-sg.tiktokcdn.com/thumb.jpg',
          videoCaption: 'Viral marketing video #brand',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });

        expect(result.success).toBe(true);
      });

      it('fails when liveVideoUrl is missing with TIKTOK_URL_REQUIRED message', () => {
        const result = FinalSubmitVideoSchema.safeParse({
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.TIKTOK_URL_REQUIRED);
        }
      });

      it('fails when thumbnailUrl is not a valid URL', () => {
        const result = FinalSubmitVideoSchema.safeParse({
          liveVideoUrl: 'https://www.tiktok.com/@user/video/1234567890',
          socialAccountId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
          thumbnailUrl: 'invalid-thumb-url',
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.THUMBNAIL_URL_INVALID);
        }
      });
    });

    describe('SubmissionQuerySchema', () => {
      it('parses valid pagination, search, status, and sort parameters', () => {
        const result = SubmissionQuerySchema.safeParse({
          page: '2',
          limit: '25',
          search: '  promo clip  ',
          status: SubmissionStatus.PENDING_REVIEW,
          sort: 'views_desc',
        });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.page).toBe(2);
          expect(result.data.limit).toBe(25);
          expect(result.data.search).toBe('promo clip');
          expect(result.data.status).toBe(SubmissionStatus.PENDING_REVIEW);
          expect(result.data.sort).toBe('views_desc');
        }
      });

      it('permits status filter of ALL', () => {
        const result = SubmissionQuerySchema.safeParse({ status: ALL_STATUS_FILTER });
        expect(result.success).toBe(true);
      });

      it('fails when limit exceeds MAX_LIMIT (100)', () => {
        const result = SubmissionQuerySchema.safeParse({ limit: '101' });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.LIMIT_MAX_EXCEEDED);
        }
      });

      it('fails when search string exceeds MAX_SEARCH_LENGTH (100)', () => {
        const longSearch = 's'.repeat(MAX_SEARCH_LENGTH + 1);
        const result = SubmissionQuerySchema.safeParse({ search: longSearch });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.SEARCH_MAX_EXCEEDED);
        }
      });

      it('fails on invalid sort option', () => {
        const result = SubmissionQuerySchema.safeParse({ sort: 'unsupported_sort' });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.SORT_INVALID);
        }
      });

      it('fails on invalid status enum', () => {
        const result = SubmissionQuerySchema.safeParse({ status: 'INVALID_STATUS' });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.STATUS_FILTER_INVALID);
        }
      });
    });

    describe('RejectSubmissionSchema', () => {
      it('validates empty object successfully', () => {
        const result = RejectSubmissionSchema.safeParse({});
        expect(result.success).toBe(true);
      });

      it('validates valid reviewNote successfully', () => {
        const withReview = RejectSubmissionSchema.safeParse({ reviewNote: 'Klip tidak memenuhi guideline hook.' });
        expect(withReview.success).toBe(true);
      });

      it('fails when note exceeds MAX_REVIEW_NOTE_LENGTH', () => {
        const longNote = 'a'.repeat(MAX_REVIEW_NOTE_LENGTH + 1);
        const result = RejectSubmissionSchema.safeParse({ reviewNote: longNote });
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.REVIEW_NOTE_MAX_EXCEEDED);
        }
      });
    });

    describe('RequestRevisionSchema', () => {
      it('validates when reviewNote is provided and trimmed non-empty', () => {
        const result = RequestRevisionSchema.safeParse({ reviewNote: ' Perbaiki sound musik latar ' });
        expect(result.success).toBe(true);
      });

      it('fails when reviewNote is not provided or note is empty', () => {
        const emptyObj = RequestRevisionSchema.safeParse({});
        expect(emptyObj.success).toBe(false);
        if (!emptyObj.success) {
          expect(emptyObj.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.REVIEW_NOTE_REQUIRED);
        }

        const whitespaceOnly = RequestRevisionSchema.safeParse({ reviewNote: '    ' });
        expect(whitespaceOnly.success).toBe(false);
        if (!whitespaceOnly.success) {
          expect(whitespaceOnly.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.REVIEW_NOTE_REQUIRED);
        }
      });

      it('fails when note exceeds MAX_REVIEW_NOTE_LENGTH', () => {
        const longNote = 'a'.repeat(MAX_REVIEW_NOTE_LENGTH + 1);
        const result = RequestRevisionSchema.safeParse({ reviewNote: longNote });
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(SUBMISSION_MESSAGES.REVIEW_NOTE_MAX_EXCEEDED);
        }
      });
    });
  });

  // ===========================================================================
  // 3. Handler Unit Tests
  // ===========================================================================
  describe('Handler Unit Tests Suite', () => {
    // -------------------------------------------------------------------------
    // 3.1 JoinCampaign
    // -------------------------------------------------------------------------
    describe('JoinCampaign Handler', () => {
      it.each([
        ['has no birth date', null, 400, SUBMISSION_MESSAGES.DATE_OF_BIRTH_REQUIRED],
        ['is under 18', new Date('2015-01-01'), 403, SUBMISSION_MESSAGES.MIN_AGE_REQUIRED],
      ])('refuses a creator who %s', async (_label, dateOfBirth, expectedStatus, expectedMessage) => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue({ ...mockCreator, dateOfBirth } as never);
        const createSpy = jest.spyOn(prisma.submission, 'create');

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(expectedStatus);
        expect(createSpy).not.toHaveBeenCalled();
        expect(jsonMock).toHaveBeenCalledWith({ status: 'error', data: null, message: expectedMessage });
      });

      it('creates placeholder submission with JOINED status for creator (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
        const createSpy = jest.spyOn(prisma.submission, 'create').mockResolvedValue({ id: 'sub-new' } as never);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(createSpy).toHaveBeenCalledWith({
          data: {
            campaignId: mockActiveCampaign.id,
            creatorId: mockCreator.id,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.JOINED,
            status: Status.ACTIVE,
          },
        });
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: null,
          message: SUBMISSION_MESSAGES.JOIN_SUCCESS,
        });
      });

      it('handles concurrent P2002 unique violation idempotently when two tabs join simultaneously (200)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'sub-concurrent', submissionStatus: SubmissionStatus.JOINED } as never);

        const p2002Error = new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed on the fields: (`campaignId`, `creatorId`)',
          { code: 'P2002', clientVersion: '7.9.1' },
        );
        jest.spyOn(prisma.submission, 'create').mockRejectedValue(p2002Error);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: null,
          message: SUBMISSION_MESSAGES.JOIN_SUCCESS,
        });
      });

      it('is idempotent: skips duplicate insert if creator already joined (200 Edge Case)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({ id: 'existing-sub' } as never);
        const createSpy = jest.spyOn(prisma.submission, 'create');

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(createSpy).not.toHaveBeenCalled();
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: null,
          message: SUBMISSION_MESSAGES.JOIN_SUCCESS,
        });
      });

      it('handles concurrent P2002 unique violation idempotently when two tabs join simultaneously (200)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'sub-concurrent', submissionStatus: SubmissionStatus.JOINED } as never);

        const p2002Error = new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed on the fields: (`campaignId`, `creatorId`)',
          { code: 'P2002', clientVersion: '7.9.1' },
        );
        jest.spyOn(prisma.submission, 'create').mockRejectedValue(p2002Error);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: null,
          message: SUBMISSION_MESSAGES.JOIN_SUCCESS,
        });
      });

      it('rejects unauthenticated requests with 401', async () => {
        const req = CreateMockRequest({ params: { id: mockActiveCampaign.id } });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.AUTH_REQUIRED,
        });
      });

      it('rejects non-creator role with 403 Forbidden', async () => {
        const req = CreateMockRequest({
          account: { sub: 'brand-acc', role: Role.BRAND },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ONLY_CREATORS_CAN_JOIN,
        });
      });

      it('returns 404 when campaign is not found or not active', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: 'non-existent-campaign' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(null);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.CAMPAIGN_NOT_FOUND_OR_INACTIVE,
        });
      });

      it('returns 400 when campaign has already ended', async () => {
        const pastEndDate = new Date();
        pastEndDate.setDate(pastEndDate.getDate() - 2);

        const endedCampaign = { ...mockActiveCampaign, endDate: pastEndDate };
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: endedCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(endedCampaign as never);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.CAMPAIGN_ENDED,
        });
      });

      it('returns 400 when campaign budget is below minimum payout requirement', async () => {
        // minViews: 1000, cpm: 50000 => min payout is (1000/1000) * 50000 = 50000.
        // If current budget is 20000 < 50000 => reject
        const lowBudgetCampaign = {
          ...mockActiveCampaign,
          cpm: 50000,
          minViews: 1000,
          budget: 20000,
        };
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: lowBudgetCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(lowBudgetCampaign as never);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.BUDGET_BELOW_MINIMUM,
        });
      });

      it('returns 404 when creator profile does not exist', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(null);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.CREATOR_NOT_FOUND,
        });
      });

      it('returns 400 when creator was already rejected for this campaign', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          id: 'sub-rejected-1',
          submissionStatus: SubmissionStatus.REJECTED,
        } as never);

        await JoinCampaign(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.REJECTED_CANNOT_RESUBMIT,
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3.2 GetMyCampaignSubmission
    // -------------------------------------------------------------------------
    describe('GetMyCampaignSubmission Handler', () => {
      it('returns submission record and linked social account (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([{ ...mockSubmissionRow, platform: Platform.TIKTOK }] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findMany').mockResolvedValue([mockSocialAccount] as never);

        await GetMyCampaignSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submission: expect.objectContaining({ id: mockSubmissionRow.id }),
            socialAccount: mockSocialAccount,
            isJoined: true,
          }),
          message: SUBMISSION_MESSAGES.GET_MY_SUBMISSION_SUCCESS,
        });
      });

      it('falls back to active verified TikTok account when submission has no linked account yet (Edge Case)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        const submissionWithoutAccount = { ...mockSubmissionRow, platform: Platform.TIKTOK, socialAccount: null };

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(mockActiveCampaign as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([submissionWithoutAccount] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findMany').mockResolvedValue([mockSocialAccount] as never);

        await GetMyCampaignSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submission: expect.objectContaining({ id: mockSubmissionRow.id, socialAccount: null }),
            socialAccount: mockSocialAccount,
          }),
          message: SUBMISSION_MESSAGES.GET_MY_SUBMISSION_SUCCESS,
        });
      });

      it('rejects unauthenticated caller with 401', async () => {
        const req = CreateMockRequest({ params: { id: mockActiveCampaign.id } });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetMyCampaignSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.AUTH_REQUIRED,
        });
      });

      it('rejects non-creator role with 403', async () => {
        const req = CreateMockRequest({
          account: { sub: 'admin-acc', role: Role.ADMIN },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetMyCampaignSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ONLY_CREATORS_CAN_ACCESS_SUBMISSIONS,
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3.3 SaveDraftSubmission
    // -------------------------------------------------------------------------
    describe('SaveDraftSubmission Handler', () => {
      const validDraftPayload = {
        liveVideoUrl: 'https://www.tiktok.com/@budiclipper/video/7123456789012345678',
        thumbnailUrl: 'https://p16-sign-sg.tiktokcdn.com/thumb.jpg',
        videoCaption: 'Draft video caption',
        socialAccountId: mockSocialAccount.id,
      };

      it('saves video draft choices when submission is in JOINED status (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce({
            ...mockSubmissionRow,
            submissionStatus: SubmissionStatus.JOINED,
          } as never)
          .mockResolvedValueOnce({
            ...mockSubmissionRow,
            ...validDraftPayload,
          } as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            videoCaption: validDraftPayload.videoCaption,
          }),
          message: SUBMISSION_MESSAGES.DRAFT_SAVED,
        });
      });

      it('allows saving draft when submission is in REVISION_REQUESTED status (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce({
            ...mockSubmissionRow,
            submissionStatus: SubmissionStatus.REVISION_REQUESTED,
          } as never)
          .mockResolvedValueOnce({
            ...mockSubmissionRow,
            ...validDraftPayload,
          } as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            videoCaption: validDraftPayload.videoCaption,
          }),
          message: SUBMISSION_MESSAGES.DRAFT_SAVED,
        });
      });

      it('returns 400 when request body fails validation (Validation Path)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: { liveVideoUrl: 'not-a-valid-url' }, // Missing socialAccountId and bad url
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.VIDEO_URL_INVALID,
        });
      });

      it('returns 404 if creator has not joined campaign yet', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.NOT_JOINED,
        });
      });

      it('returns 400 if submission is already PENDING_REVIEW', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...mockSubmissionRow,
          submissionStatus: SubmissionStatus.PENDING_REVIEW,
        } as never);

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.CANNOT_MODIFY_UNDER_REVIEW,
        });
      });

      it('returns 400 if submission is already APPROVED', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...mockSubmissionRow,
          submissionStatus: SubmissionStatus.APPROVED,
        } as never);

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_APPROVED,
        });
      });

      it('returns 400 if submission is already REJECTED', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...mockSubmissionRow,
          submissionStatus: SubmissionStatus.REJECTED,
        } as never);

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.REJECTED_CANNOT_RESUBMIT,
        });
      });

      it('returns 400 when socialAccountId does not belong to the creator (Security Edge Case)', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validDraftPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...mockSubmissionRow,
          submissionStatus: SubmissionStatus.JOINED,
        } as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(null); // Not owned

        await SaveDraftSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SOCIAL_ACCOUNT_NOT_VERIFIED,
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3.4 FinalSubmitVideo
    // -------------------------------------------------------------------------
    describe('FinalSubmitVideo Handler', () => {
      const validSubmitPayload = {
        liveVideoUrl: 'https://www.tiktok.com/@budiclipper/video/7123456789012345678',
        thumbnailUrl: 'https://p16-sign-sg.tiktokcdn.com/thumb.jpg',
        videoCaption: 'Final video submission',
        socialAccountId: mockSocialAccount.id,
      };

      const MockScrapeCreatorsVideoOwnership = (authorUsername = mockSocialAccount.username) => {
        process.env.SCRAPECREATORS_API_KEY = 'test-api-key';
        return jest.spyOn(globalThis, 'fetch').mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            aweme_detail: {
              aweme_id: '7123456789012345678',
              desc: validSubmitPayload.videoCaption,
              author: {
                unique_id: authorUsername,
                uid: 'uid-budi-1',
              },
              video: {
                cover: { url_list: [validSubmitPayload.thumbnailUrl] },
              },
              statistics: { play_count: 1500 },
            },
          }),
        } as Response);
      };

      it('finalizes video submission and sets status to PENDING_REVIEW (200 Happy Path)', async () => {
        MockScrapeCreatorsVideoOwnership();
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        const initialSubmission = {
          ...mockSubmissionRow,
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.JOINED,
          campaign: mockActiveCampaign,
        };
        const finalizedSubmissionRow = {
          ...mockSubmissionRow,
          ...validSubmitPayload,
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.PENDING_REVIEW,
          submittedAt: new Date(),
        };

        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([initialSubmission] as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null); // No duplicate video
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        const updateManySpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 1 });
        const mockTx = {
          submission: {
            findMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([initialSubmission]),
            findFirst: jest
              .fn<(args?: unknown) => Promise<unknown>>()
              .mockResolvedValueOnce(null) // No duplicate video in tx
              .mockResolvedValueOnce(finalizedSubmissionRow),
            aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 0 } }),
            updateMany: updateManySpy,
          },
        };

        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
          return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
        });

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(updateManySpy).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              submissionStatus: SubmissionStatus.PENDING_REVIEW,
              submittedAt: expect.any(Date),
            }),
          })
        );
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submissionStatus: SubmissionStatus.PENDING_REVIEW,
          }),
          message: SUBMISSION_MESSAGES.SUBMIT_SUCCESS,
        });
      });

      it('resubmits a video from REVISION_REQUESTED to PENDING_REVIEW (200 Happy Path)', async () => {
        MockScrapeCreatorsVideoOwnership();
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        const revisionSubmission = {
          ...mockSubmissionRow,
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.REVISION_REQUESTED,
          campaign: mockActiveCampaign,
        };
        const finalizedSubmissionRow = {
          ...mockSubmissionRow,
          ...validSubmitPayload,
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.PENDING_REVIEW,
          submittedAt: new Date(),
        };

        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([revisionSubmission] as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        const mockTx = {
          submission: {
            findMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([revisionSubmission]),
            findFirst: jest
              .fn<(args?: unknown) => Promise<unknown>>()
              .mockResolvedValueOnce(null)
              .mockResolvedValueOnce(finalizedSubmissionRow),
            aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 0 } }),
            updateMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 1 }),
          },
        };

        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
          return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
        });

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submissionStatus: SubmissionStatus.PENDING_REVIEW,
          }),
          message: SUBMISSION_MESSAGES.SUBMIT_SUCCESS,
        });
      });

      it('returns 409 SUBMISSION_RACE_CONFLICT when two creator tabs submit video simultaneously', async () => {
        MockScrapeCreatorsVideoOwnership();
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        const initialSubmission = {
          ...mockSubmissionRow,
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.JOINED,
          campaign: mockActiveCampaign,
        };
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([initialSubmission] as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        const mockTx = {
          submission: {
            findMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([initialSubmission]),
            findFirst: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValueOnce(null),
            aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 0 } }),
            updateMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 0 }),
          },
        };

        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
          return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
        });

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(409);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_RACE_CONFLICT,
        });
      });

      it('returns 400 when submitted TikTok video belongs to a different author (Anti-Spoofing Guard)', async () => {
        MockScrapeCreatorsVideoOwnership('someoneelse');
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.JOINED,
            campaign: mockActiveCampaign,
          },
        ] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.VIDEO_AUTHOR_MISMATCH('someoneelse', mockSocialAccount.username),
        });
      });

      it('returns 409 when the same TikTok video was already submitted to another campaign', async () => {
        MockScrapeCreatorsVideoOwnership();
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.JOINED,
            campaign: mockActiveCampaign,
          },
        ] as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValueOnce({ id: 'other-sub-uuid' } as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(409);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.VIDEO_ALREADY_SUBMITTED,
        });
      });

      it('lets a REVISION_REQUESTED row block a video only through its verified externalVideoId, not its draft URL', async () => {
        MockScrapeCreatorsVideoOwnership();
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.JOINED,
            campaign: mockActiveCampaign,
          },
        ] as never);
        const duplicateLookupSpy = jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce({ id: 'other-sub-uuid' } as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        await FinalSubmitVideo(req, res, next);

        const duplicateQuery = duplicateLookupSpy.mock.calls[0]?.[0] as {
          where: { OR: Array<Record<string, unknown>> };
        };
        const [urlClaim, revisionClaim] = duplicateQuery.where.OR;
        expect(urlClaim).toMatchObject({
          submissionStatus: {
            notIn: [SubmissionStatus.JOINED, SubmissionStatus.REJECTED, SubmissionStatus.REVISION_REQUESTED],
          },
        });
        expect(revisionClaim).toEqual({
          submissionStatus: SubmissionStatus.REVISION_REQUESTED,
          platform: Platform.TIKTOK,
          externalVideoId: expect.any(String),
        });
      });

      it('returns 400 when submission is already under review by brand', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.PENDING_REVIEW,
            campaign: mockActiveCampaign,
          },
        ] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.UNDER_REVIEW_BY_BRAND,
        });
      });

      it('returns 400 when submission is already approved', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.APPROVED,
            campaign: mockActiveCampaign,
          },
        ] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_APPROVED,
        });
      });

      it('returns 400 when submission is already REJECTED', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.REJECTED,
            campaign: mockActiveCampaign,
          },
        ] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.REJECTED_CANNOT_RESUBMIT,
        });
      });

      it('returns 404 when submission does not exist', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([] as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_NOT_FOUND,
        });
      });

      it('returns 400 when socialAccountId does not belong to creator', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
          body: validSubmitPayload,
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            platform: Platform.TIKTOK,
            submissionStatus: SubmissionStatus.JOINED,
            campaign: mockActiveCampaign,
          },
        ] as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(null);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SOCIAL_ACCOUNT_NOT_VERIFIED,
        });
      });

      it('allows clipper who already submitted TikTok to submit an Instagram Reel on a multi-platform campaign (200)', async () => {
        process.env.SCRAPECREATORS_API_KEY = 'test-api-key';
        jest.spyOn(globalThis, 'fetch').mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              xdt_shortcode_media: {
                shortcode: 'DF5s0duxDts',
                is_video: true,
                video_play_count: 4200,
                owner: { id: 'ig-uid-1', username: 'budi_ig' },
                edge_media_to_caption: { edges: [{ node: { text: 'Reel review #klipday' } }] },
              },
            },
          }),
        } as Response);

        const multiPlatformCampaign = {
          ...mockActiveCampaign,
          platforms: [Platform.TIKTOK, Platform.INSTAGRAM, Platform.YOUTUBE],
          maxSubmissions: 2,
        };
        const igAccount = {
          ...mockSocialAccount,
          id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
          platform: Platform.INSTAGRAM,
          username: 'budi_ig',
          platformUserId: 'ig-uid-1',
        };
        const existingTikTokSubmission = {
          ...mockSubmissionRow,
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.APPROVED,
          campaign: multiPlatformCampaign,
        };
        const createdReelRow = {
          ...mockSubmissionRow,
          id: 'sub-ig-reel-1',
          platform: Platform.INSTAGRAM,
          externalVideoId: 'DF5s0duxDts',
          liveVideoUrl: 'https://www.instagram.com/reel/DF5s0duxDts/',
          submissionStatus: SubmissionStatus.PENDING_REVIEW,
          socialAccount: igAccount,
        };

        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: multiPlatformCampaign.id },
          body: {
            liveVideoUrl: 'https://www.instagram.com/reel/DF5s0duxDts/',
            videoCaption: 'Reel review #klipday',
            socialAccountId: igAccount.id,
          },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([existingTikTokSubmission] as never);
        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(igAccount as never);

        const createSpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue(createdReelRow);
        const mockTx = {
          submission: {
            findMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([existingTikTokSubmission]),
            findFirst: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue(null),
            aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 0 } }),
            create: createSpy,
          },
        };
        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
          return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
        });

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(createSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              platform: Platform.INSTAGRAM,
              externalVideoId: 'DF5s0duxDts',
              submissionStatus: SubmissionStatus.PENDING_REVIEW,
            }),
          }),
        );
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            platform: Platform.INSTAGRAM,
            submissionStatus: SubmissionStatus.PENDING_REVIEW,
          }),
          message: SUBMISSION_MESSAGES.SUBMIT_SUCCESS,
        });
      });

      it('counts the submission limit across all platforms, not per platform (400)', async () => {
        const fetchSpy = jest.spyOn(globalThis, 'fetch');
        const multiPlatformCampaign = {
          ...mockActiveCampaign,
          platforms: [Platform.TIKTOK, Platform.INSTAGRAM, Platform.YOUTUBE],
          maxSubmissions: 2,
        };
        const igAccount = {
          ...mockSocialAccount,
          id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
          platform: Platform.INSTAGRAM,
          username: 'budi_ig',
          platformUserId: 'ig-uid-1',
        };
        const existingTikTokApproved = {
          ...mockSubmissionRow,
          id: 'sub-tt-1',
          platform: Platform.TIKTOK,
          submissionStatus: SubmissionStatus.APPROVED,
          campaign: multiPlatformCampaign,
        };
        const existingYouTubePending = {
          ...mockSubmissionRow,
          id: 'sub-yt-1',
          platform: Platform.YOUTUBE,
          submissionStatus: SubmissionStatus.PENDING_REVIEW,
          campaign: multiPlatformCampaign,
        };

        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: multiPlatformCampaign.id },
          body: {
            liveVideoUrl: 'https://www.instagram.com/reel/DF5s0duxDts/',
            videoCaption: 'Reel review #klipday',
            socialAccountId: igAccount.id,
          },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
        jest
          .spyOn(prisma.submission, 'findMany')
          .mockResolvedValue([existingTikTokApproved, existingYouTubePending] as never);
        jest.spyOn(prisma.submission, 'aggregate').mockResolvedValue({ _sum: { earnings: 0 } } as never);
        jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(igAccount as never);

        await FinalSubmitVideo(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_QUOTA_REACHED(2),
        });
        expect(fetchSpy).not.toHaveBeenCalled();
      });

      it('rejects regular YouTube watch URLs (only YouTube Shorts allowed)', async () => {
        const result = FinalSubmitVideoSchema.safeParse({
          liveVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          socialAccountId: mockSocialAccount.id,
        });
        expect(result.success).toBe(false);

        const shortsResult = FinalSubmitVideoSchema.safeParse({
          liveVideoUrl: 'https://www.youtube.com/shorts/dQw4w9WgXcQ',
          socialAccountId: mockSocialAccount.id,
        });
        expect(shortsResult.success).toBe(true);
      });
    });

    // -------------------------------------------------------------------------
    // 3.5 GetCampaignSubmissions
    // -------------------------------------------------------------------------
    describe('GetCampaignSubmissions Handler', () => {
      const mockBrandAccount = { sub: 'acc-brand-1', role: Role.BRAND };

      it('retrieves paginated submissions for owning brand (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: mockActiveCampaign.id },
          query: { page: '1', limit: '10' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue({ id: mockActiveCampaign.id } as never);
        jest.spyOn(prisma.submission, 'count').mockResolvedValue(1);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([
          {
            ...mockSubmissionRow,
            creator: { id: mockCreator.id, fullName: mockCreator.fullName },
            socialAccount: {
              id: mockSocialAccount.id,
              username: mockSocialAccount.username,
              avatarUrl: mockSocialAccount.avatarUrl,
              followersCount: mockSocialAccount.followersCount,
            },
          },
        ] as never);

        await GetCampaignSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: {
            items: [
              expect.objectContaining({
                id: mockSubmissionRow.id,
                creator: { id: mockCreator.id, fullName: mockCreator.fullName },
                socialAccount: expect.objectContaining({ username: 'budiclipper' }),
              }),
            ],
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
              totalPages: 1,
            },
          },
          message: SUBMISSION_MESSAGES.GET_SUBMISSIONS_SUCCESS,
        });
      });

      it('allows platform ADMIN to access submissions without brand ownership check (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: { sub: 'admin-acc', role: Role.ADMIN },
          params: { id: mockActiveCampaign.id },
          query: {},
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        const findCampaignSpy = jest.spyOn(prisma.campaign, 'findFirst');
        jest.spyOn(prisma.submission, 'count').mockResolvedValue(0);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([]);

        await GetCampaignSubmissions(req, res, next);

        expect(findCampaignSpy).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: {
            items: [],
            pagination: {
              page: DEFAULT_PAGE,
              limit: DEFAULT_LIMIT,
              total: 0,
              totalPages: 1,
            },
          },
          message: SUBMISSION_MESSAGES.GET_SUBMISSIONS_SUCCESS,
        });
      });

      it('rejects creator role with 403 Forbidden', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: mockActiveCampaign.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetCampaignSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ONLY_BRANDS_AND_ADMINS_CAN_REVIEW,
        });
      });

      it('returns 404 when campaign is not owned by the brand (Anti-Enumeration Guard)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: 'other-brand-campaign' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(null);

        await GetCampaignSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.CAMPAIGN_NOT_FOUND,
        });
      });

      it('returns 400 when query validation fails (Validation Path)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: mockActiveCampaign.id },
          query: { limit: '999' }, // exceeds MAX_LIMIT
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetCampaignSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.LIMIT_MAX_EXCEEDED,
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3.6 AcceptSubmission
    // -------------------------------------------------------------------------
    describe('AcceptSubmission Handler', () => {
      const mockBrandAccount = { sub: 'acc-brand-1', role: Role.BRAND };
      const pendingSubmission = {
        ...mockSubmissionRow,
        id: 'sub-review-1',
        submissionStatus: SubmissionStatus.PENDING_REVIEW,
        creator: { id: mockCreator.id, fullName: mockCreator.fullName, avatarUrl: null },
        socialAccount: mockSocialAccount,
      };

      it('approves submission and clears reviewNote (200 Happy Path by Brand)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.APPROVED,
            reviewNote: null,
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            id: pendingSubmission.id,
            submissionStatus: SubmissionStatus.APPROVED,
            reviewNote: null,
          }),
          message: SUBMISSION_MESSAGES.ACCEPT_SUBMISSION_SUCCESS,
        });
      });

      it('allows platform ADMIN to accept submission without brand filter (200 Happy Path by Admin)', async () => {
        const req = CreateMockRequest({
          account: { sub: 'admin-acc', role: Role.ADMIN },
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.APPROVED,
            reviewNote: null,
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            id: pendingSubmission.id,
            submissionStatus: SubmissionStatus.APPROVED,
          }),
          message: SUBMISSION_MESSAGES.ACCEPT_SUBMISSION_SUCCESS,
        });
      });

      it('returns 409 SUBMISSION_RACE_CONFLICT when another reviewer modified the submission concurrently', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValueOnce(pendingSubmission as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 0 } as never);

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(409);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_RACE_CONFLICT,
        });
      });

      it('returns 401 when account is unauthenticated', async () => {
        const req = CreateMockRequest({
          account: undefined,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.AUTH_REQUIRED,
        });
      });

      it('returns 403 when user is a CREATOR', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ONLY_BRANDS_AND_ADMINS_CAN_REVIEW,
        });
      });

      it('returns 404 when submission does not exist or brand ownership fails', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: 'non-existent-sub' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_NOT_FOUND,
        });
      });

      it('returns 400 when submission is already APPROVED', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.APPROVED,
        } as never);

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_APPROVED,
        });
      });

      it('returns 400 when submission status is not reviewable (e.g. JOINED)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.JOINED,
        } as never);

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_STATUS_NOT_REVIEWABLE,
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3.7 RejectSubmission
    // -------------------------------------------------------------------------
    describe('RejectSubmission Handler', () => {
      const mockBrandAccount = { sub: 'acc-brand-1', role: Role.BRAND };
      const pendingSubmission = {
        ...mockSubmissionRow,
        id: 'sub-review-1',
        submissionStatus: SubmissionStatus.PENDING_REVIEW,
        creator: { id: mockCreator.id, fullName: mockCreator.fullName, avatarUrl: null },
        socialAccount: mockSocialAccount,
      };

      it('rejects submission with reviewNote (200 Happy Path by Brand)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Video tidak memenuhi kriteria durasi minimal.' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.REJECTED,
            reviewNote: 'Video tidak memenuhi kriteria durasi minimal.',
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            id: pendingSubmission.id,
            submissionStatus: SubmissionStatus.REJECTED,
            reviewNote: 'Video tidak memenuhi kriteria durasi minimal.',
          }),
          message: SUBMISSION_MESSAGES.REJECT_SUBMISSION_SUCCESS,
        });
      });

      it('rejects submission without note (empty body) (200 Happy Path)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: {},
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.REJECTED,
            reviewNote: null,
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submissionStatus: SubmissionStatus.REJECTED,
            reviewNote: null,
          }),
          message: SUBMISSION_MESSAGES.REJECT_SUBMISSION_SUCCESS,
        });
      });

      it('allows platform ADMIN to reject submission (200 Happy Path by Admin)', async () => {
        const req = CreateMockRequest({
          account: { sub: 'admin-acc', role: Role.ADMIN },
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.REJECTED,
            reviewNote: null,
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submissionStatus: SubmissionStatus.REJECTED,
          }),
          message: SUBMISSION_MESSAGES.REJECT_SUBMISSION_SUCCESS,
        });
      });

      it('returns 401 when account is unauthenticated', async () => {
        const req = CreateMockRequest({
          account: undefined,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.AUTH_REQUIRED,
        });
      });

      it('returns 403 when user is a CREATOR', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ONLY_BRANDS_AND_ADMINS_CAN_REVIEW,
        });
      });

      it('returns 404 when submission does not exist or ownership fails', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: 'non-existent-sub' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_NOT_FOUND,
        });
      });

      it('returns 400 when submission is already REJECTED', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.REJECTED,
        } as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_REJECTED,
        });
      });

      it('returns 400 when submission is already APPROVED', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.APPROVED,
        } as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_APPROVED,
        });
      });

      it('returns 400 when submission status is not reviewable (e.g. JOINED)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.JOINED,
        } as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_STATUS_NOT_REVIEWABLE,
        });
      });

      it('returns 400 when reviewNote exceeds maximum character limit', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'x'.repeat(MAX_REVIEW_NOTE_LENGTH + 1) },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(pendingSubmission as never);

        await RejectSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.REVIEW_NOTE_MAX_EXCEEDED,
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3.8 RequestSubmissionRevision
    // -------------------------------------------------------------------------
    describe('RequestSubmissionRevision Handler', () => {
      const mockBrandAccount = { sub: 'acc-brand-1', role: Role.BRAND };
      const pendingSubmission = {
        ...mockSubmissionRow,
        id: 'sub-review-1',
        submissionStatus: SubmissionStatus.PENDING_REVIEW,
        creator: { id: mockCreator.id, fullName: mockCreator.fullName, avatarUrl: null },
        socialAccount: mockSocialAccount,
      };

      it('requests revision with reviewNote (200 Happy Path by Brand)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Mohon perbaiki hook di 3 detik pertama agar lebih menarik.' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.REVISION_REQUESTED,
            reviewNote: 'Mohon perbaiki hook di 3 detik pertama agar lebih menarik.',
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            id: pendingSubmission.id,
            submissionStatus: SubmissionStatus.REVISION_REQUESTED,
            reviewNote: 'Mohon perbaiki hook di 3 detik pertama agar lebih menarik.',
          }),
          message: SUBMISSION_MESSAGES.REVISE_SUBMISSION_SUCCESS,
        });
      });

      it('allows platform ADMIN to request revision (200 Happy Path by Admin)', async () => {
        const req = CreateMockRequest({
          account: { sub: 'admin-acc', role: Role.ADMIN },
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Admin note for creator.' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(pendingSubmission as never)
          .mockResolvedValueOnce({
            ...pendingSubmission,
            submissionStatus: SubmissionStatus.REVISION_REQUESTED,
            reviewNote: 'Admin note for creator.',
          } as never);
        jest.spyOn(prisma.submission, 'updateMany').mockResolvedValue({ count: 1 } as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: expect.objectContaining({
            submissionStatus: SubmissionStatus.REVISION_REQUESTED,
          }),
          message: SUBMISSION_MESSAGES.REVISE_SUBMISSION_SUCCESS,
        });
      });

      it('returns 401 when account is unauthenticated', async () => {
        const req = CreateMockRequest({
          account: undefined,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Some note' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.AUTH_REQUIRED,
        });
      });

      it('returns 403 when user is a CREATOR', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreator.accountId, role: Role.CREATOR },
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Some note' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ONLY_BRANDS_AND_ADMINS_CAN_REVIEW,
        });
      });

      it('returns 404 when submission does not exist or ownership fails', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: 'non-existent-sub' },
          body: { reviewNote: 'Some note' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_NOT_FOUND,
        });
      });

      it('returns 400 when note is missing or empty', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: {},
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(pendingSubmission as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.REVIEW_NOTE_REQUIRED,
        });
      });

      it('returns 400 when note exceeds MAX_REVIEW_NOTE_LENGTH', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'x'.repeat(MAX_REVIEW_NOTE_LENGTH + 1) },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(pendingSubmission as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.REVIEW_NOTE_MAX_EXCEEDED,
        });
      });

      it('returns 400 when submission is already APPROVED', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Please revise' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.APPROVED,
        } as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_APPROVED,
        });
      });

      it('returns 400 when max revision rounds (2) have been reached', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Minta revisi ke-3 kali.' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          revisionCount: 2,
        } as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.MAX_REVISIONS_EXCEEDED,
        });
      });

      it('returns 400 when submission is already REJECTED', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Please revise' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.REJECTED,
        } as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.ALREADY_REJECTED,
        });
      });

      it('returns 400 when submission status is not reviewable (e.g. JOINED)', async () => {
        const req = CreateMockRequest({
          account: mockBrandAccount,
          params: { id: pendingSubmission.id },
          body: { reviewNote: 'Please revise' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue({
          ...pendingSubmission,
          submissionStatus: SubmissionStatus.JOINED,
        } as never);

        await RequestSubmissionRevision(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.SUBMISSION_STATUS_NOT_REVIEWABLE,
        });
      });
    });

    describe('GetCreatorSubmissions', () => {
      const mockCreatorAccount = {
        sub: 'acc-creator-uuid-99',
        role: Role.CREATOR,
        email: 'creator@klipday.com',
      };

      const mockCreatorRecord = {
        id: 'creator-uuid-99',
        accountId: mockCreatorAccount.sub,
        status: Status.ACTIVE,
      };

      const mockSubmissionItem = {
        id: 'sub-uuid-1',
        campaignId: 'camp-uuid-1',
        creatorId: mockCreatorRecord.id,
        liveVideoUrl: 'https://tiktok.com/@creator/video/1',
        thumbnailUrl: 'https://storage.klipday.com/thumb.jpg',
        videoCaption: 'Test video caption',
        submissionStatus: SubmissionStatus.APPROVED,
        reviewNote: null,
        verifiedViews: 84200,
        earnings: '1263000',
        submittedAt: new Date('2026-03-01'),
        createdAt: new Date('2026-03-01'),
        updatedAt: new Date('2026-03-01'),
        campaign: {
          id: 'camp-uuid-1',
          title: 'Somethinc Serum Campaign',
          description: 'Serum glowing review',
          thumbnailUrl: 'https://storage.klipday.com/camp.jpg',
          cpm: 15000,
          minViews: 1000,
          maxViews: 100000,
          platform: Platform.TIKTOK,
          campaignStatus: CampaignStatus.ACTIVE,
          brand: {
            companyName: 'Somethinc Official',
            logoUrl: 'https://storage.klipday.com/logo.jpg',
          },
        },
        socialAccount: {
          id: 'soc-1',
          username: 'rinaclipper',
          avatarUrl: 'https://storage.klipday.com/avatar.jpg',
        },
      };

      it('returns 401 when account session is missing', async () => {
        const req = CreateMockRequest({ account: undefined });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetCreatorSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
      });

      it('returns 403 when user is not a CREATOR or ADMIN', async () => {
        const req = CreateMockRequest({
          account: { sub: 'brand-acc', role: Role.BRAND },
        });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetCreatorSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(403);
      });

      it('returns 404 when creator profile is not found', async () => {
        const req = CreateMockRequest({ account: mockCreatorAccount });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(null as never);

        await GetCreatorSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
      });

      it('returns 400 when query validation fails', async () => {
        const req = CreateMockRequest({
          account: mockCreatorAccount,
          query: { page: '-1' },
        });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreatorRecord as never);

        await GetCreatorSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
      });

      it('returns paginated submissions and counts on success', async () => {
        const req = CreateMockRequest({
          account: mockCreatorAccount,
          query: { page: '1', limit: '10' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreatorRecord as never);
        jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([mockSubmissionItem] as never);
        jest.spyOn(prisma.submission, 'count').mockResolvedValue(1 as never);
        jest.spyOn(prisma.submission, 'groupBy').mockResolvedValue([
          { submissionStatus: SubmissionStatus.APPROVED, _count: { _all: 1 } },
        ] as never);

        await GetCreatorSubmissions(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'success',
            data: expect.objectContaining({
              items: expect.arrayContaining([
                expect.objectContaining({
                  id: 'sub-uuid-1',
                  campaignTitle: 'Somethinc Serum Campaign',
                  brandName: 'Somethinc Official',
                  cpm: 15000,
                  verifiedViews: 84200,
                  earnings: 1263000,
                }),
              ]),
              counts: expect.objectContaining({
                all: 1,
                approved: 1,
                pendingReview: 0,
              }),
              pagination: {
                page: 1,
                limit: 10,
                total: 1,
                totalPages: 1,
              },
            }),
          }),
        );
      });
    });
  });

  // ===========================================================================
  // Per-video slot rules: slots are taken at submit and paid at a fixed price on approval
  // ===========================================================================
  describe('Per-Video Slot Rules', () => {
    const perVideoCampaign = {
      ...mockActiveCampaign,
      cpm: null,
      minViews: null,
      maxViews: null,
      rewardModel: RewardModel.PER_VIDEO,
      ratePerVideo: 100000,
      budget: 300000,
    };

    const perVideoSubmitPayload = {
      liveVideoUrl: 'https://www.tiktok.com/@budiclipper/video/7123456789012345678',
      thumbnailUrl: 'https://p16-sign-sg.tiktokcdn.com/thumb.jpg',
      videoCaption: 'Final video submission',
      socialAccountId: mockSocialAccount.id,
    };

    const MockVideoOwnershipLookup = () => {
      process.env.SCRAPECREATORS_API_KEY = 'test-api-key';
      return jest.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          aweme_detail: {
            aweme_id: '7123456789012345678',
            desc: perVideoSubmitPayload.videoCaption,
            author: { unique_id: mockSocialAccount.username, uid: 'uid-budi-1' },
            video: { cover: { url_list: [perVideoSubmitPayload.thumbnailUrl] } },
            statistics: { play_count: 1500 },
          },
        }),
      } as Response);
    };

    it('JoinCampaign refuses a new creator once every slot is taken (400)', async () => {
      const req = CreateMockRequest({
        account: { sub: mockCreator.accountId, role: Role.CREATOR },
        params: { id: perVideoCampaign.id },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(perVideoCampaign as never);
      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
      jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma.submission, 'count').mockResolvedValue(3 as never);
      const createSpy = jest.spyOn(prisma.submission, 'create');

      await JoinCampaign(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(createSpy).not.toHaveBeenCalled();
      expect(jsonMock).toHaveBeenCalledWith({
        status: 'error',
        data: null,
        message: SUBMISSION_MESSAGES.CAMPAIGN_SLOTS_FULL,
      });
    });

    it('JoinCampaign ignores the 10% budget rule while a slot is still free (200)', async () => {
      const req = CreateMockRequest({
        account: { sub: mockCreator.accountId, role: Role.CREATOR },
        params: { id: perVideoCampaign.id },
      });
      const { res, statusMock } = CreateMockResponse();
      const next = CreateMockNext();

      const tenSlotCampaign = { ...perVideoCampaign, budget: 1000000 };
      jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(tenSlotCampaign as never);
      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
      jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma.submission, 'aggregate').mockResolvedValue({ _sum: { earnings: 900000 } } as never);
      jest.spyOn(prisma.submission, 'count').mockResolvedValue(9 as never);
      const createSpy = jest.spyOn(prisma.submission, 'create').mockResolvedValue({ id: 'sub-new' } as never);

      await JoinCampaign(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(createSpy).toHaveBeenCalled();
    });

    it('FinalSubmitVideo refuses a first video when slots are full, before the paid video lookup (400)', async () => {
      const fetchSpy = MockVideoOwnershipLookup();
      const req = CreateMockRequest({
        account: { sub: mockCreator.accountId, role: Role.CREATOR },
        params: { id: perVideoCampaign.id },
        body: perVideoSubmitPayload,
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      const joinedRow = {
        ...mockSubmissionRow,
        platform: Platform.TIKTOK,
        submissionStatus: SubmissionStatus.JOINED,
        campaign: perVideoCampaign,
      };
      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
      jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([joinedRow] as never);
      jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);
      jest.spyOn(prisma.submission, 'count').mockResolvedValue(3 as never);

      await FinalSubmitVideo(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(jsonMock).toHaveBeenCalledWith({
        status: 'error',
        data: null,
        message: SUBMISSION_MESSAGES.CAMPAIGN_SLOTS_FULL,
      });
    });

    it('FinalSubmitVideo lets a revision through when slots are full, because it keeps its own slot (200)', async () => {
      MockVideoOwnershipLookup();
      const req = CreateMockRequest({
        account: { sub: mockCreator.accountId, role: Role.CREATOR },
        params: { id: perVideoCampaign.id },
        body: perVideoSubmitPayload,
      });
      const { res, statusMock } = CreateMockResponse();
      const next = CreateMockNext();

      const revisionRow = {
        ...mockSubmissionRow,
        platform: Platform.TIKTOK,
        submissionStatus: SubmissionStatus.REVISION_REQUESTED,
        campaign: perVideoCampaign,
      };
      const finalizedRow = {
        ...mockSubmissionRow,
        ...perVideoSubmitPayload,
        platform: Platform.TIKTOK,
        submissionStatus: SubmissionStatus.PENDING_REVIEW,
        submittedAt: new Date(),
      };

      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
      jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([revisionRow] as never);
      jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);
      const countSpy = jest.spyOn(prisma.submission, 'count').mockResolvedValue(3 as never);

      const lockSpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([]);
      const txCountSpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue(3);
      const updateManySpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 1 });
      const mockTx = {
        $queryRaw: lockSpy,
        submission: {
          findMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([revisionRow]),
          findFirst: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValueOnce(null).mockResolvedValueOnce(finalizedRow),
          aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 0 } }),
          count: txCountSpy,
          updateMany: updateManySpy,
        },
      };
      jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
        return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
      });

      await FinalSubmitVideo(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(lockSpy).toHaveBeenCalled();
      expect(countSpy).not.toHaveBeenCalled();
      expect(txCountSpy).not.toHaveBeenCalled();
      expect(updateManySpy).toHaveBeenCalled();
    });

    it('FinalSubmitVideo re-checks slots under the campaign lock and refuses when another creator took the last one (400)', async () => {
      MockVideoOwnershipLookup();
      const req = CreateMockRequest({
        account: { sub: mockCreator.accountId, role: Role.CREATOR },
        params: { id: perVideoCampaign.id },
        body: perVideoSubmitPayload,
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      const joinedRow = {
        ...mockSubmissionRow,
        platform: Platform.TIKTOK,
        submissionStatus: SubmissionStatus.JOINED,
        campaign: perVideoCampaign,
      };
      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
      jest.spyOn(prisma.submission, 'findMany').mockResolvedValue([joinedRow] as never);
      jest.spyOn(prisma.submission, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma.creatorSocialAccount, 'findFirst').mockResolvedValue(mockSocialAccount as never);
      jest.spyOn(prisma.submission, 'count').mockResolvedValue(2 as never);

      const updateManySpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 1 });
      const mockTx = {
        $queryRaw: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([]),
        submission: {
          findMany: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([joinedRow]),
          findFirst: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue(null),
          aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 0 } }),
          count: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue(3),
          updateMany: updateManySpy,
        },
      };
      jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
        return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
      });

      await FinalSubmitVideo(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(updateManySpy).not.toHaveBeenCalled();
      expect(jsonMock).toHaveBeenCalledWith({
        status: 'error',
        data: null,
        message: SUBMISSION_MESSAGES.CAMPAIGN_SLOTS_FULL,
      });
    });

    describe('AcceptSubmission on per-video campaigns', () => {
      const perVideoPending = {
        ...mockSubmissionRow,
        id: 'sub-per-video-1',
        submissionStatus: SubmissionStatus.PENDING_REVIEW,
        creator: { id: mockCreator.id, fullName: mockCreator.fullName, avatarUrl: null, accountId: mockCreator.accountId },
        socialAccount: mockSocialAccount,
        campaign: perVideoCampaign,
      };

      it('fixes the payout at the price per video inside a locked transaction (200)', async () => {
        const req = CreateMockRequest({
          account: { sub: 'acc-brand-1', role: Role.BRAND },
          params: { id: perVideoPending.id },
        });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.submission, 'findFirst')
          .mockResolvedValueOnce(perVideoPending as never)
          .mockResolvedValueOnce({ ...perVideoPending, submissionStatus: SubmissionStatus.APPROVED } as never);
        const outsideUpdateSpy = jest.spyOn(prisma.submission, 'updateMany');

        const lockSpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([]);
        const updateManySpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 1 });
        const mockTx = {
          $queryRaw: lockSpy,
          submission: {
            aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 100000 } }),
            updateMany: updateManySpy,
          },
        };
        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
          return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
        });

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(lockSpy).toHaveBeenCalled();
        expect(outsideUpdateSpy).not.toHaveBeenCalled();
        const approveCall = updateManySpy.mock.calls[0]?.[0] as { data: { submissionStatus: string; earnings: unknown } };
        expect(approveCall.data.submissionStatus).toBe(SubmissionStatus.APPROVED);
        expect(String(approveCall.data.earnings)).toBe('100000');
      });

      it('refuses to approve once the escrow cannot pay another video (400)', async () => {
        const req = CreateMockRequest({
          account: { sub: 'acc-brand-1', role: Role.BRAND },
          params: { id: perVideoPending.id },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.submission, 'findFirst').mockResolvedValueOnce(perVideoPending as never);

        const updateManySpy = jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ count: 1 });
        const mockTx = {
          $queryRaw: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue([]),
          submission: {
            aggregate: jest.fn<(args?: unknown) => Promise<unknown>>().mockResolvedValue({ _sum: { earnings: 300000 } }),
            updateMany: updateManySpy,
          },
        };
        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: unknown) => {
          return (cb as (tx: unknown) => Promise<unknown>)(mockTx);
        });

        await AcceptSubmission(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(updateManySpy).not.toHaveBeenCalled();
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: SUBMISSION_MESSAGES.CAMPAIGN_BUDGET_FULL,
        });
      });
    });

    it('GetMyCampaignSubmission reports free slots and blocks new videos once they are gone (200)', async () => {
      const req = CreateMockRequest({
        account: { sub: mockCreator.accountId, role: Role.CREATOR },
        params: { id: perVideoCampaign.id },
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();
      const next = CreateMockNext();

      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(mockCreator as never);
      jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(perVideoCampaign as never);
      jest
        .spyOn(prisma.submission, 'findMany')
        .mockResolvedValue([{ ...mockSubmissionRow, platform: Platform.TIKTOK }] as never);
      jest.spyOn(prisma.creatorSocialAccount, 'findMany').mockResolvedValue([mockSocialAccount] as never);
      jest.spyOn(prisma.submission, 'count').mockResolvedValue(3 as never);

      await GetMyCampaignSubmission(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        status: 'success',
        data: expect.objectContaining({
          canSubmitMore: false,
          campaignSlots: { videoSlots: 3, remainingSlots: 0 },
          rewardPool: expect.objectContaining({
            rewardModel: RewardModel.PER_VIDEO,
            ratePerVideo: '100000',
          }),
        }),
        message: SUBMISSION_MESSAGES.GET_MY_SUBMISSION_SUCCESS,
      });
    });
  });
});
