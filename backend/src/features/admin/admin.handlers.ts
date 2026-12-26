import bcrypt from 'bcrypt';
import type { NextFunction, Request, Response } from 'express';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import {
  CampaignStatus,
  NotificationType,
  PaymentStatus,
  PayoutStatus,
  Platform,
  RewardModel,
  Role,
  Status,
  SubmissionStatus,
  VerificationStatus,
  WalletTransactionType,
} from '../../generated/prisma/enums.js';
import { SendError, SendSuccess } from '../../utils/api-response.js';
import { prisma } from '../../utils/prisma.js';
import {
  DispatchNotification,
  NotifyCampaignApproved,
  NotifyCampaignRejected,
  NotifyCampaignRevision,
  NotifyKycApproved,
  NotifyKycRejected,
  NotifySettlementFinalizedForBrand,
  NotifySettlementFinalizedForCreator,
  NotifyTopUpApproved,
  NotifyTopUpRejected,
  NotifyWithdrawalApproved,
  NotifyWithdrawalRejected,
} from '../../services/notification/notification.dispatcher.js';
import { AUTH_COOKIE_NAME } from '../authentication/auth.constants.js';
import { GetAuthCookieOptions } from '../authentication/auth.cookie.js';
import { SignSessionToken } from '../authentication/auth.helper.js';
import { CAMPAIGN_DETAIL_SELECT } from '../campaign/campaign.constants.js';
import {
  GenerateWalletTransactionReferenceCode,
  ProvisionAccountWallet,
} from '../wallet/wallet.helper.js';
import {
  ADMIN_KYC_SELECT,
  ADMIN_MESSAGES,
  ADMIN_PASSWORD_SALT_ROUNDS,
  ADMIN_TOPUP_SELECT,
  ADMIN_WITHDRAWAL_SELECT,
  DASHBOARD_PREVIEW_LIMIT,
  DEFAULT_FEATURED_ORDER,
  FIFO_SUBMISSION_ORDER_BY,
  FREEZE_REASON,
  KYC_FILTER,
  KYC_REVIEW_ACTION,
  KYC_ROLE_FILTER,
  MODERATION_ACTION,
  MODERATION_FILTER,
  SETTLEMENT_FILTER,
  TOPUP_FILTER,
  TOPUP_REVIEW_ACTION,
  WITHDRAWAL_FILTER,
  WITHDRAWAL_REVIEW_ACTION,
  WITHDRAWAL_ROLE_FILTER,
} from './admin.constants.js';
import {
  BuildCampaignSettlementSummaryById,
  BuildKycPhoneSearchVariants,
  CalculateTargetReward,
  CheckHolderNameMismatch,
  ComputeCampaignRewardAllocations,
  DetermineCampaignFreezeReason,
  GenerateSettlementTransactionRefCode,
  ResolveSettlementRewardFields,
  MapAdminKycToDto,
  MapAdminTopUpToDto,
  MapAdminWithdrawalToDto,
} from './admin.helper.js';
import {
  AdminKycQuerySchema,
  AdminModerateCampaignSchema,
  AdminModerationQuerySchema,
  AdminSettlementQuerySchema,
  AdminTopUpQuerySchema,
  AdminWithdrawalQuerySchema,
  ChangeAdminPasswordSchema,
  DisqualifySubmissionSchema,
  ReviewBrandTopUpSchema,
  ReviewKycSchema,
  ReviewWithdrawalSchema,
  ToggleFeaturedCampaignSchema,
  UpdateAdminProfileSchema,
  UpdateSubmissionViewsSchema,
} from './admin.schemas.js';
import type {
  AdminCampaignSettlementSummaryDto,
  AdminFifoSubmissionItemDto,
  AdminKycItemDto,
  AdminKycPaginatedDto,
  AdminModerationCampaignCardDto,
  AdminModerationCampaignsPaginatedDto,
  AdminSettlementCampaignCardDto,
  AdminSettlementCampaignsPaginatedDto,
  AdminSettlementCountsDto,
  AdminTopUpItemDto,
  AdminTopUpsPaginatedDto,
  AdminWithdrawalCountsDto,
  AdminWithdrawalItemDto,
  AdminWithdrawalsPaginatedDto,
  AdminDashboardActionItemsDto,
  AdminDashboardCampaignActionItemDto,
  AdminDashboardKycActionItemDto,
  AdminDashboardMetricsDto,
  AdminDashboardQueuesDto,
  AdminDashboardSummaryDto,
  AdminDashboardTopUpActionItemDto,
  AdminDashboardTransactionActionItemDto,
  AdminDashboardWithdrawalActionItemDto,
  AdminProfileDto,
  FifoSubmissionAllocationInput,
} from './admin.types.js';

/**
 * Expected HTTP error thrown inside admin Prisma transactions so PostgreSQL rolls back
 * partial writes cleanly before translating to a standardized API error response.
 */
class AdminTransactionError extends Error {
  public readonly statusCode: number;

  /**
   * Creates a typed transaction error with an HTTP status code and localized message.
   *
   * @param statusCode - HTTP response status code.
   * @param message - Localized API error message.
   */
  public constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Atomically claims an IN_REVIEW campaign row inside a transaction before applying side effects.
 * Throws a 409 conflict error if another moderator concurrently transitioned the campaign.
 *
 * @param tx - Active Prisma transaction client.
 * @param campaignId - Target campaign ID.
 * @param targetStatus - Next moderation lifecycle status.
 * @param adminNote - Optional moderation or rejection note.
 */
async function ClaimInReviewCampaignInTx(
  tx: Prisma.TransactionClient,
  campaignId: string,
  targetStatus: CampaignStatus,
  adminNote: string | null,
): Promise<void> {
  const claimed = await tx.campaign.updateMany({
    where: {
      id: campaignId,
      status: Status.ACTIVE,
      campaignStatus: CampaignStatus.IN_REVIEW,
    },
    data: {
      campaignStatus: targetStatus,
      adminNote,
    },
  });

  if (claimed.count === 0) {
    throw new AdminTransactionError(409, ADMIN_MESSAGES.MODERATION_RACE_CONFLICT);
  }
}

interface LockedSettlementCampaign {
  id: string;
  title: string | null;
  campaignStatus: CampaignStatus;
  rewardModel: RewardModel;
  ratePerVideo: Prisma.Decimal | number | null;
  budget: Prisma.Decimal | number | null;
  cpm: Prisma.Decimal | number | null;
  minViews: number | null;
  maxViews: number | null;
  endDate: Date | null;
  brand: {
    accountId: string;
  } | null;
}

/**
 * Acquires a PostgreSQL `FOR UPDATE` row lock on the target campaign and re-reads its fresh parameters inside
 * the transaction, preventing concurrent settlement/disqualification/cron races on budget or status.
 *
 * @param tx - Active Prisma transaction client.
 * @param campaignId - Target campaign ID.
 * @returns Fresh locked settlement campaign payload.
 */
async function LockActiveCampaignForSettlementInTx(
  tx: Prisma.TransactionClient,
  campaignId: string,
): Promise<LockedSettlementCampaign> {
  if (typeof tx.$queryRaw === 'function') {
    await tx.$queryRaw`SELECT id FROM campaigns WHERE id = ${campaignId} FOR UPDATE`;
  }

  const liveCampaignQuery = {
    where: {
      id: campaignId,
      status: Status.ACTIVE,
      brand: { status: Status.ACTIVE },
    },
    select: {
      id: true,
      title: true,
      campaignStatus: true,
      rewardModel: true,
      ratePerVideo: true,
      budget: true,
      cpm: true,
      minViews: true,
      maxViews: true,
      endDate: true,
      brand: {
        select: {
          accountId: true,
        },
      },
    },
  };
  const liveCampaign = await tx.campaign.findFirst(liveCampaignQuery);

  if (!liveCampaign) {
    throw new AdminTransactionError(404, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND);
  }

  if (liveCampaign.campaignStatus === CampaignStatus.FINISHED) {
    throw new AdminTransactionError(409, ADMIN_MESSAGES.CAMPAIGN_ALREADY_SETTLED);
  }

  if (liveCampaign.campaignStatus !== CampaignStatus.ACTIVE) {
    throw new AdminTransactionError(400, ADMIN_MESSAGES.CAMPAIGN_NOT_ACTIVE_FOR_SETTLEMENT);
  }

  return liveCampaign;
}

/**
 * Queries all active APPROVED submissions on a locked campaign in FIFO order, recalculates
 * reward allocations via Two-Pass FIFO for the campaign's reward model, and updates rows whose earnings changed.
 * On per-video campaigns every approved video keeps the fixed price, so a disqualification only frees its slot.
 *
 * @param tx - Active Prisma transaction client.
 * @param campaign - Fresh locked settlement campaign payload.
 */
async function SyncApprovedSubmissionsFifoInTx(
  tx: Prisma.TransactionClient,
  campaign: LockedSettlementCampaign,
): Promise<void> {
  const approvedQuery = {
    where: {
      campaignId: campaign.id,
      status: Status.ACTIVE,
      submissionStatus: SubmissionStatus.APPROVED,
    },
    orderBy: FIFO_SUBMISSION_ORDER_BY,
    select: {
      id: true,
      creatorId: true,
      verifiedViews: true,
      earnings: true,
    },
  };
  const approvedSubmissions = await tx.submission.findMany(approvedQuery);

  const existingEarningsById = new Map<string, number>();
  const fifoInputs: FifoSubmissionAllocationInput[] = approvedSubmissions.map((sub) => {
    const currentEarnings = Math.max(0, Math.floor(Number(sub.earnings ?? 0)));
    existingEarningsById.set(sub.id, currentEarnings);
    const inputItem: FifoSubmissionAllocationInput = {
      id: sub.id,
      creatorId: sub.creatorId,
      verifiedViews: sub.verifiedViews,
      currentEarnings,
    };
    return inputItem;
  });

  const recalculated = ComputeCampaignRewardAllocations(campaign, fifoInputs);

  for (const allocation of recalculated.allocations) {
    const existingEarnings = existingEarningsById.get(allocation.id) ?? 0;
    if (allocation.allocatedEarnings === existingEarnings) {
      continue;
    }

    const updateAllocationPayload = {
      where: { id: allocation.id },
      data: {
        earnings: new Prisma.Decimal(allocation.allocatedEarnings),
      },
    };
    await tx.submission.update(updateAllocationPayload);
  }
}

/**
 * Atomically approves a SUBMITTED manual bank transfer payment inside a transaction,
 * credits any transfer unique-code surplus to the brand wallet's active balance,
 * and records the corresponding CAMPAIGN_PAYMENT ledger entry.
 *
 * @param tx - Active Prisma transaction client.
 * @param params - Payment, campaign, admin, ledger description, and unique-code credit options.
 * @returns Provisioned/active brand wallet record if found.
 */
async function ApproveSubmittedPaymentInTx(
  tx: Prisma.TransactionClient,
  params: {
    campaignId: string;
    brandAccountId: string;
    adminId: string;
    payment: {
      id: string;
      amount?: Prisma.Decimal | number | null;
      uniqueCode?: number | null;
      totalPayable: Prisma.Decimal | number;
    };
    description: string;
    creditUniqueCodeToWallet?: boolean;
  },
) {
  const claimedPayment = await tx.campaignPayment.updateMany({
    where: {
      id: params.payment.id,
      status: Status.ACTIVE,
      paymentStatus: PaymentStatus.SUBMITTED,
    },
    data: {
      paymentStatus: PaymentStatus.APPROVED,
      verifiedByAdminId: params.adminId,
      verifiedAt: new Date(),
      rejectionReason: null,
    },
  });

  if (claimedPayment.count === 0) {
    throw new AdminTransactionError(409, ADMIN_MESSAGES.MODERATION_RACE_CONFLICT);
  }

  const brandWallet = await ProvisionAccountWallet(params.brandAccountId, Role.BRAND, tx);
  const totalPayable = Number(params.payment.totalPayable);
  const rawAmount =
    params.payment.amount !== undefined && params.payment.amount !== null
      ? Number(params.payment.amount)
      : totalPayable - Number(params.payment.uniqueCode ?? 0);
  const campaignAmount = rawAmount > 0 ? rawAmount : totalPayable;
  const shouldCreditSurplus = params.creditUniqueCodeToWallet !== false;
  const uniqueCodeCredit = shouldCreditSurplus ? Math.max(0, totalPayable - campaignAmount) : 0;

  if (brandWallet) {
    const balanceBefore = Number(brandWallet.balance);
    let balanceAfter = balanceBefore;

    const ledgerAmount = shouldCreditSurplus ? campaignAmount : totalPayable;
    const paymentRefCode = GenerateSettlementTransactionRefCode(0);
    await tx.walletTransaction.create({
      data: {
        referenceCode: paymentRefCode,
        walletId: brandWallet.id,
        type: WalletTransactionType.CAMPAIGN_PAYMENT,
        amount: new Prisma.Decimal(ledgerAmount),
        balanceBefore: new Prisma.Decimal(balanceBefore),
        balanceAfter: new Prisma.Decimal(balanceBefore),
        description: params.description,
        campaignId: params.campaignId,
        transactionDate: new Date(),
        status: Status.ACTIVE,
      },
    });

    if (uniqueCodeCredit > 0) {
      const updatedWallet = await tx.wallet.update({
        where: { id: brandWallet.id },
        data: { balance: { increment: new Prisma.Decimal(uniqueCodeCredit) } },
        select: { balance: true },
      });
      balanceAfter = Number(updatedWallet?.balance ?? balanceBefore + uniqueCodeCredit);

      const surplusRefCode = GenerateSettlementTransactionRefCode(1);
      await tx.walletTransaction.create({
        data: {
          referenceCode: surplusRefCode,
          walletId: brandWallet.id,
          type: WalletTransactionType.BRAND_DEPOSIT,
          amount: new Prisma.Decimal(uniqueCodeCredit),
          balanceBefore: new Prisma.Decimal(balanceBefore),
          balanceAfter: new Prisma.Decimal(balanceAfter),
          description: ADMIN_MESSAGES.MANUAL_CAMPAIGN_UNIQUE_CODE_CREDIT_DESC,
          campaignId: params.campaignId,
          transactionDate: new Date(),
          status: Status.ACTIVE,
        },
      });
    }
  }

  return brandWallet;
}

/**
 * Atomically credits a permanent-rejection campaign refund back to the brand wallet
 * using SQL relative `increment` so concurrent wallet activity cannot lose updates.
 *
 * @param tx - Active Prisma transaction client.
 * @param params - Target wallet, refund amount, campaign details, and ref offset.
 */
async function CreditBrandWalletRefundInTx(
  tx: Prisma.TransactionClient,
  params: {
    wallet: { id: string; balance: Prisma.Decimal | number };
    refundAmount: number;
    campaignId: string;
    campaignTitle: string | null;
    refOffset?: number;
  },
): Promise<void> {
  if (params.refundAmount <= 0) {
    return;
  }

  const updatedWallet = await tx.wallet.update({
    where: { id: params.wallet.id },
    data: { balance: { increment: new Prisma.Decimal(params.refundAmount) } },
    select: { balance: true },
  });

  const balanceAfter = Number(updatedWallet?.balance ?? Number(params.wallet.balance) + params.refundAmount);
  const balanceBefore = balanceAfter - params.refundAmount;
  const refundRefCode = GenerateSettlementTransactionRefCode(params.refOffset);

  await tx.walletTransaction.create({
    data: {
      referenceCode: refundRefCode,
      walletId: params.wallet.id,
      type: WalletTransactionType.CAMPAIGN_REFUND,
      amount: new Prisma.Decimal(params.refundAmount),
      balanceBefore: new Prisma.Decimal(balanceBefore),
      balanceAfter: new Prisma.Decimal(balanceAfter),
      description: `Pengembalian dana (refund) kampanye "${params.campaignTitle ?? 'Klipday'}" ditolak permanen`,
      campaignId: params.campaignId,
      transactionDate: new Date(),
      status: Status.ACTIVE,
    },
  });
}

/**
 * Handles `GET /admin/settlements`:
 * Lists campaigns eligible for settlement review (expired or 100% budget reached) as well as settled campaigns.
 *
 * @param req - Express request with filter, search, page, and limit query parameters.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetAdminSettlementCampaigns(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parsedQuery = AdminSettlementQuerySchema.safeParse(req.query);

    if (!parsedQuery.success) {
      const firstIssue = parsedQuery.error.issues[0];
      const message = firstIssue ? firstIssue.message : ADMIN_MESSAGES.INVALID_PAYLOAD;
      SendError(res, message, 400);
      return;
    }

    const { filter, search, page, limit } = parsedQuery.data;

    const campaignsQuery = {
      where: {
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
        campaignStatus: {
          in: [CampaignStatus.ACTIVE, CampaignStatus.FINISHED],
        },
      },
      orderBy: { updatedAt: 'desc' as const },
      select: {
        id: true,
        title: true,
        campaignCategory: true,
        campaignType: true,
        campaignStatus: true,
        thumbnailUrl: true,
        rewardModel: true,
        ratePerVideo: true,
        cpm: true,
        minViews: true,
        maxViews: true,
        budget: true,
        endDate: true,
        lastMetricsSyncedAt: true,
        createdAt: true,
        brand: {
          select: {
            id: true,
            companyName: true,
            logoUrl: true,
          },
        },
        submissions: {
          where: {
            status: Status.ACTIVE,
            submissionStatus: {
              in: [
                SubmissionStatus.APPROVED,
                SubmissionStatus.VERIFIED,
                SubmissionStatus.REJECTED,
              ],
            },
          },
          orderBy: FIFO_SUBMISSION_ORDER_BY,
          select: {
            id: true,
            creatorId: true,
            submissionStatus: true,
            verifiedViews: true,
            earnings: true,
            syncFailureStreak: true,
            lastSyncError: true,
          },
        },
      },
    };

    const campaigns = await prisma.campaign.findMany(campaignsQuery);
    const now = new Date();

    const mappedCards: AdminSettlementCampaignCardDto[] = campaigns.map((campaign) => {
      const budget = Number(campaign.budget ?? 0);
      const cpm = Number(campaign.cpm ?? 0);
      const minViews = campaign.minViews ?? 0;
      const maxViews = campaign.maxViews ?? 0;

      const approvedSubs = campaign.submissions.filter(
        (sub) => sub.submissionStatus === SubmissionStatus.APPROVED,
      );
      const verifiedSubs = campaign.submissions.filter(
        (sub) => sub.submissionStatus === SubmissionStatus.VERIFIED,
      );
      const disqualifiedSubs = campaign.submissions.filter(
        (sub) => sub.submissionStatus === SubmissionStatus.REJECTED,
      );
      const flaggedSubsCount = approvedSubs.filter(
        (sub) => (sub.syncFailureStreak ?? 0) > 0 && Boolean(sub.lastSyncError),
      ).length;

      const fifoInputs: FifoSubmissionAllocationInput[] = approvedSubs.map((sub) => ({
        id: sub.id,
        creatorId: sub.creatorId,
        verifiedViews: sub.verifiedViews,
        currentEarnings: Number(sub.earnings ?? 0),
      }));

      const fifoSummary = ComputeCampaignRewardAllocations(campaign, fifoInputs);
      const rewardFields = ResolveSettlementRewardFields(campaign);

      const verifiedEarnings = verifiedSubs.reduce(
        (sum, sub) => sum + Math.floor(Number(sub.earnings ?? 0)),
        0,
      );

      const allocatedEarnings =
        campaign.campaignStatus === CampaignStatus.FINISHED
          ? verifiedEarnings
          : fifoSummary.totalAllocated;

      const remainingRefund = Math.max(0, Math.floor(budget) - allocatedEarnings);
      const freezeReason = DetermineCampaignFreezeReason(
        campaign.campaignStatus,
        budget,
        allocatedEarnings,
        campaign.endDate,
        now,
      );

      const card: AdminSettlementCampaignCardDto = {
        id: campaign.id,
        title: campaign.title ?? 'Kampanye Tanpa Judul',
        campaignCategory: campaign.campaignCategory,
        campaignType: campaign.campaignType,
        campaignStatus: campaign.campaignStatus,
        thumbnailUrl: campaign.thumbnailUrl,
        rewardModel: rewardFields.rewardModel,
        cpm,
        minViews,
        maxViews,
        ratePerVideo: rewardFields.ratePerVideo,
        videoSlots: rewardFields.videoSlots,
        budget,
        allocatedEarnings,
        verifiedEarnings,
        remainingRefund,
        freezeReason,
        approvedSubmissionsCount: approvedSubs.length,
        verifiedSubmissionsCount: verifiedSubs.length,
        disqualifiedSubmissionsCount: disqualifiedSubs.length,
        flaggedSubmissionsCount: flaggedSubsCount,
        lastMetricsSyncedAt: campaign.lastMetricsSyncedAt ?? null,
        endDate: campaign.endDate,
        createdAt: campaign.createdAt,
        brand: {
          id: campaign.brand.id,
          companyName: campaign.brand.companyName,
          logoUrl: campaign.brand.logoUrl,
        },
      };

      return card;
    });

    // Apply optional search filter before computing tab counts or after?
    // Compute tab counts across all settlement-relevant campaigns first
    const counts: AdminSettlementCountsDto = {
      needSettlement: mappedCards.filter(
        (c) =>
          c.freezeReason === FREEZE_REASON.BUDGET_FULL ||
          c.freezeReason === FREEZE_REASON.EXPIRED,
      ).length,
      budgetFull: mappedCards.filter((c) => c.freezeReason === FREEZE_REASON.BUDGET_FULL).length,
      expired: mappedCards.filter((c) => c.freezeReason === FREEZE_REASON.EXPIRED).length,
      finished: mappedCards.filter((c) => c.freezeReason === FREEZE_REASON.FINISHED).length,
    };

    const filteredByTab = mappedCards.filter((card) => {
      if (filter === SETTLEMENT_FILTER.BUDGET_FULL) {
        return card.freezeReason === FREEZE_REASON.BUDGET_FULL;
      }
      if (filter === SETTLEMENT_FILTER.EXPIRED) {
        return card.freezeReason === FREEZE_REASON.EXPIRED;
      }
      if (filter === SETTLEMENT_FILTER.FINISHED) {
        return card.freezeReason === FREEZE_REASON.FINISHED;
      }
      // Default: NEED_SETTLEMENT includes only frozen campaigns (BUDGET_FULL or EXPIRED)
      return (
        card.freezeReason === FREEZE_REASON.BUDGET_FULL ||
        card.freezeReason === FREEZE_REASON.EXPIRED
      );
    });

    const searchNormalized = search ? search.trim().toLowerCase() : '';
    const filteredBySearch =
      searchNormalized.length > 0
        ? filteredByTab.filter(
            (card) =>
              card.title.toLowerCase().includes(searchNormalized) ||
              card.brand.companyName.toLowerCase().includes(searchNormalized),
          )
        : filteredByTab;

    const total = filteredBySearch.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const startIndex = (page - 1) * limit;
    const paginatedItems = filteredBySearch.slice(startIndex, startIndex + limit);

    const responsePayload: AdminSettlementCampaignsPaginatedDto = {
      items: paginatedItems,
      counts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };

    SendSuccess(res, responsePayload, ADMIN_MESSAGES.GET_SETTLEMENTS_SUCCESS);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles `GET /admin/settlements/campaigns/:id`:
 * Returns the 4-column settlement ledger summary and FIFO submission queue for a campaign.
 *
 * @param req - Express request with campaign ID parameter.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetAdminCampaignSettlementSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const campaignId = req.params.id as string;
    const summary = await BuildCampaignSettlementSummaryById(campaignId);

    if (!summary) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    SendSuccess(res, summary, ADMIN_MESSAGES.GET_CAMPAIGN_SETTLEMENT_SUMMARY_SUCCESS);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles `POST /admin/settlements/submissions/:id/disqualify`:
 * Disqualifies an APPROVED submission during settlement audit, zeroes its earnings,
 * and automatically reshuffles freed budget down the FIFO queue to remaining APPROVED submissions.
 *
 * @param req - Express request with submission ID param and optional reviewNote body.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function DisqualifySettlementSubmission(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parsedBody = DisqualifySubmissionSchema.safeParse(req.body ?? {});

    if (!parsedBody.success) {
      const firstIssue = parsedBody.error.issues[0];
      const message = firstIssue ? firstIssue.message : ADMIN_MESSAGES.INVALID_PAYLOAD;
      SendError(res, message, 400);
      return;
    }

    const submissionId = req.params.id as string;

    const submissionLookupQuery = {
      where: {
        id: submissionId,
        status: Status.ACTIVE,
        campaign: { status: Status.ACTIVE },
      },
      select: {
        id: true,
        campaignId: true,
        submissionStatus: true,
        campaign: {
          select: {
            id: true,
            campaignStatus: true,
            budget: true,
            cpm: true,
            minViews: true,
            maxViews: true,
          },
        },
      },
    };

    const targetSubmission = await prisma.submission.findFirst(submissionLookupQuery);

    if (!targetSubmission) {
      SendError(res, ADMIN_MESSAGES.SUBMISSION_NOT_FOUND, 404);
      return;
    }

    if (targetSubmission.campaign.campaignStatus === CampaignStatus.FINISHED) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_ALREADY_SETTLED, 400);
      return;
    }

    if (targetSubmission.submissionStatus !== SubmissionStatus.APPROVED) {
      SendError(res, ADMIN_MESSAGES.SUBMISSION_NOT_ELIGIBLE_FOR_DISQUALIFY, 400);
      return;
    }

    const disqualifyNote =
      parsedBody.data.reviewNote && parsedBody.data.reviewNote.trim().length > 0
        ? parsedBody.data.reviewNote.trim()
        : ADMIN_MESSAGES.DEFAULT_DISQUALIFY_REASON;

    await prisma.$transaction(async (tx) => {
      const liveCampaign = await LockActiveCampaignForSettlementInTx(
        tx,
        targetSubmission.campaignId,
      );

      const rejectClaimPayload = {
        where: {
          id: targetSubmission.id,
          status: Status.ACTIVE,
          submissionStatus: SubmissionStatus.APPROVED,
        },
        data: {
          submissionStatus: SubmissionStatus.REJECTED,
          earnings: new Prisma.Decimal(0),
          reviewNote: disqualifyNote,
        },
      };
      const rejectClaim = await tx.submission.updateMany(rejectClaimPayload);

      if (rejectClaim.count === 0) {
        throw new AdminTransactionError(409, ADMIN_MESSAGES.SETTLEMENT_RACE_CONFLICT);
      }

      await SyncApprovedSubmissionsFifoInTx(tx, liveCampaign);
    });

    const updatedSummary = await BuildCampaignSettlementSummaryById(targetSubmission.campaignId);

    if (!updatedSummary) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    SendSuccess(res, updatedSummary, ADMIN_MESSAGES.DISQUALIFY_SUBMISSION_SUCCESS);
  } catch (err) {
    if (err instanceof AdminTransactionError) {
      SendError(res, err.message, err.statusCode);
      return;
    }
    next(err);
  }
}

/**
 * Handles `PATCH /admin/settlements/submissions/:id/views`:
 * Updates the verified views of an APPROVED submission during settlement audit
 * and recalculates FIFO reward allocations across the campaign.
 *
 * @param req - Express request with submission ID param and verifiedViews body.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function UpdateSettlementSubmissionViews(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parsedBody = UpdateSubmissionViewsSchema.safeParse(req.body);

    if (!parsedBody.success) {
      const firstIssue = parsedBody.error.issues[0];
      const message = firstIssue ? firstIssue.message : ADMIN_MESSAGES.INVALID_PAYLOAD;
      SendError(res, message, 400);
      return;
    }

    const submissionId = req.params.id as string;

    const submissionLookupQuery = {
      where: {
        id: submissionId,
        status: Status.ACTIVE,
        campaign: { status: Status.ACTIVE },
      },
      select: {
        id: true,
        campaignId: true,
        submissionStatus: true,
        campaign: {
          select: {
            id: true,
            campaignStatus: true,
            budget: true,
            cpm: true,
            minViews: true,
            maxViews: true,
          },
        },
      },
    };

    const targetSubmission = await prisma.submission.findFirst(submissionLookupQuery);

    if (!targetSubmission) {
      SendError(res, ADMIN_MESSAGES.SUBMISSION_NOT_FOUND, 404);
      return;
    }

    if (targetSubmission.campaign.campaignStatus === CampaignStatus.FINISHED) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_ALREADY_SETTLED, 400);
      return;
    }

    if (targetSubmission.submissionStatus !== SubmissionStatus.APPROVED) {
      SendError(res, ADMIN_MESSAGES.SUBMISSION_NOT_ELIGIBLE_FOR_VIEWS_UPDATE, 400);
      return;
    }

    await prisma.$transaction(async (tx) => {
      const liveCampaign = await LockActiveCampaignForSettlementInTx(
        tx,
        targetSubmission.campaignId,
      );

      const updateViewsPayload = {
        where: {
          id: targetSubmission.id,
          status: Status.ACTIVE,
          submissionStatus: SubmissionStatus.APPROVED,
        },
        data: {
          verifiedViews: parsedBody.data.verifiedViews,
          syncFailureStreak: 0,
          lastSyncError: null,
          lastMetricsSyncedAt: new Date(),
        },
      };
      const updatedSubmission = await tx.submission.updateMany(updateViewsPayload);

      if (updatedSubmission.count === 0) {
        throw new AdminTransactionError(409, ADMIN_MESSAGES.SETTLEMENT_RACE_CONFLICT);
      }

      await SyncApprovedSubmissionsFifoInTx(tx, liveCampaign);
    });

    const updatedSummary = await BuildCampaignSettlementSummaryById(targetSubmission.campaignId);

    if (!updatedSummary) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    SendSuccess(res, updatedSummary, ADMIN_MESSAGES.UPDATE_VIEWS_RESHUFFLE_SUCCESS);
  } catch (err) {
    if (err instanceof AdminTransactionError) {
      SendError(res, err.message, err.statusCode);
      return;
    }
    next(err);
  }
}

/**
 * Handles `POST /admin/settlements/campaigns/:id/recalculate`:
 * Recalculates and persists FIFO reward allocations across all APPROVED submissions of a campaign.
 *
 * @param req - Express request with campaign ID parameter.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function RecalculateCampaignSettlementFifo(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const campaignId = req.params.id as string;

    const campaignLookupQuery = {
      where: {
        id: campaignId,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
      select: {
        id: true,
        campaignStatus: true,
        budget: true,
        cpm: true,
        minViews: true,
        maxViews: true,
      },
    };

    const campaign = await prisma.campaign.findFirst(campaignLookupQuery);

    if (!campaign) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    if (campaign.campaignStatus === CampaignStatus.FINISHED) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_ALREADY_SETTLED, 400);
      return;
    }

    if (campaign.campaignStatus !== CampaignStatus.ACTIVE) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_ACTIVE_FOR_SETTLEMENT, 400);
      return;
    }

    await prisma.$transaction(async (tx) => {
      const liveCampaign = await LockActiveCampaignForSettlementInTx(tx, campaign.id);
      await SyncApprovedSubmissionsFifoInTx(tx, liveCampaign);
    });

    const updatedSummary = await BuildCampaignSettlementSummaryById(campaign.id);

    if (!updatedSummary) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    SendSuccess(res, updatedSummary, ADMIN_MESSAGES.RECALCULATE_FIFO_SUCCESS);
  } catch (err) {
    if (err instanceof AdminTransactionError) {
      SendError(res, err.message, err.statusCode);
      return;
    }
    next(err);
  }
}

/**
 * Handles `POST /admin/settlements/campaigns/:id/finalize`:
 * Atomically finalizes campaign settlement:
 * 1. Computes final FIFO allocations for all APPROVED submissions and marks them VERIFIED.
 * 2. Credits each Creator's wallet with their verified earnings and logs `CAMPAIGN_EARNING`.
 * 3. Refunds any unspent escrow budget back to the Brand's wallet and logs `CAMPAIGN_REFUND`.
 * 4. Transitions the campaign status to `FINISHED`.
 *
 * @param req - Express request with campaign ID parameter.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function FinalizeCampaignSettlement(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const campaignId = req.params.id as string;

    const campaignLookupQuery = {
      where: {
        id: campaignId,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
      select: {
        id: true,
        title: true,
        campaignStatus: true,
        budget: true,
        cpm: true,
        minViews: true,
        maxViews: true,
        brand: {
          select: {
            id: true,
            accountId: true,
            companyName: true,
          },
        },
      },
    };

    const campaign = await prisma.campaign.findFirst(campaignLookupQuery);

    if (!campaign) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    if (campaign.campaignStatus === CampaignStatus.FINISHED) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_ALREADY_SETTLED, 400);
      return;
    }

    if (campaign.campaignStatus !== CampaignStatus.ACTIVE) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_ACTIVE_FOR_SETTLEMENT, 400);
      return;
    }

    let campaignTitle = campaign.title ?? 'Kampanye Klipday';
    let brandAccountId = campaign.brand?.accountId ?? null;
    let brandRefundAmount = 0;
    const settledCreatorPayouts: Array<{
      creatorAccountId: string;
      submissionId: string;
      rewardAmount: number;
    }> = [];

    await prisma.$transaction(async (tx) => {
      const liveCampaign = await LockActiveCampaignForSettlementInTx(tx, campaign.id);
      campaignTitle = liveCampaign.title ?? campaignTitle;
      brandAccountId = liveCampaign.brand?.accountId ?? brandAccountId;

      const liveBudget = Number(liveCampaign.budget ?? 0);

      const approvedQuery = {
        where: {
          campaignId: liveCampaign.id,
          status: Status.ACTIVE,
          submissionStatus: SubmissionStatus.APPROVED,
        },
        orderBy: FIFO_SUBMISSION_ORDER_BY,
        select: {
          id: true,
          creatorId: true,
          verifiedViews: true,
          earnings: true,
          creator: {
            select: {
              id: true,
              accountId: true,
              fullName: true,
            },
          },
        },
      };

      const approvedSubmissions = await tx.submission.findMany(approvedQuery);

      const fifoInputs: FifoSubmissionAllocationInput[] = approvedSubmissions.map((sub) => ({
        id: sub.id,
        creatorId: sub.creatorId,
        verifiedViews: sub.verifiedViews,
        currentEarnings: Number(sub.earnings ?? 0),
      }));

      const finalFifo = ComputeCampaignRewardAllocations(liveCampaign, fifoInputs);

      const freezeReason = DetermineCampaignFreezeReason(
        liveCampaign.campaignStatus,
        liveBudget,
        finalFifo.totalAllocated,
        liveCampaign.endDate,
        new Date(),
      );

      if (freezeReason === FREEZE_REASON.ACTIVE_RUNNING) {
        throw new AdminTransactionError(400, ADMIN_MESSAGES.CAMPAIGN_NOT_READY_FOR_SETTLEMENT);
      }

      // Atomically claim ACTIVE -> FINISHED under FOR UPDATE lock before distributing any funds
      const claimSettlementPayload = {
        where: {
          id: liveCampaign.id,
          status: Status.ACTIVE,
          campaignStatus: CampaignStatus.ACTIVE,
        },
        data: {
          campaignStatus: CampaignStatus.FINISHED,
        },
      };
      const settlementClaim = await tx.campaign.updateMany(claimSettlementPayload);

      if (settlementClaim.count === 0) {
        throw new AdminTransactionError(409, ADMIN_MESSAGES.CAMPAIGN_ALREADY_SETTLED);
      }

      const allocationById = new Map(
        finalFifo.allocations.map((alloc) => [alloc.id, alloc]),
      );

      let txSequence = 1;

      // 1. Mark each APPROVED submission as VERIFIED and distribute creator earnings
      for (const sub of approvedSubmissions) {
        const allocation = allocationById.get(sub.id);
        const finalReward = allocation ? allocation.allocatedEarnings : 0;

        if (sub.creator?.accountId) {
          settledCreatorPayouts.push({
            creatorAccountId: sub.creator.accountId,
            submissionId: sub.id,
            rewardAmount: finalReward,
          });
        }

        const verifySubPayload = {
          where: { id: sub.id },
          data: {
            submissionStatus: SubmissionStatus.VERIFIED,
            earnings: new Prisma.Decimal(finalReward),
          },
        };
        await tx.submission.update(verifySubPayload);

        if (finalReward > 0) {
          const creatorWallet = await ProvisionAccountWallet(
            sub.creator.accountId,
            Role.CREATOR,
            tx,
          );

          if (creatorWallet) {
            const fallbackCreatorBalanceBefore = Number(creatorWallet.balance);
            const updateCreatorWalletPayload = {
              where: { id: creatorWallet.id },
              data: {
                balance: { increment: new Prisma.Decimal(finalReward) },
              },
              select: { balance: true },
            };
            const updatedCreatorWallet = await tx.wallet.update(updateCreatorWalletPayload);
            const balanceAfter =
              updatedCreatorWallet && updatedCreatorWallet.balance !== undefined
                ? Number(updatedCreatorWallet.balance)
                : fallbackCreatorBalanceBefore + finalReward;
            const balanceBefore = balanceAfter - finalReward;

            const earningRefCode = GenerateSettlementTransactionRefCode(txSequence);
            txSequence += 1;

            const createEarningTxPayload = {
              data: {
                referenceCode: earningRefCode,
                walletId: creatorWallet.id,
                type: WalletTransactionType.CAMPAIGN_EARNING,
                amount: new Prisma.Decimal(finalReward),
                balanceBefore: new Prisma.Decimal(balanceBefore),
                balanceAfter: new Prisma.Decimal(balanceAfter),
                description: `Reward settlement video kampanye: ${campaignTitle}`,
                campaignId: liveCampaign.id,
                submissionId: sub.id,
                transactionDate: new Date(),
                status: Status.ACTIVE,
              },
            };
            await tx.walletTransaction.create(createEarningTxPayload);
          }
        }
      }

      // 2. Close out any remaining unapproved submissions (JOINED, PENDING_REVIEW, REVISION_REQUESTED)
      const closeUnapprovedPayload = {
        where: {
          campaignId: liveCampaign.id,
          status: Status.ACTIVE,
          submissionStatus: {
            in: [
              SubmissionStatus.JOINED,
              SubmissionStatus.PENDING_REVIEW,
              SubmissionStatus.REVISION_REQUESTED,
            ],
          },
        },
        data: {
          submissionStatus: SubmissionStatus.REJECTED,
          earnings: new Prisma.Decimal(0),
          reviewNote: ADMIN_MESSAGES.LEFTOVER_SUBMISSION_SETTLEMENT_NOTE,
        },
      };
      await tx.submission.updateMany(closeUnapprovedPayload);

      // 3. Refund any unspent budget back to the Brand's wallet
      brandRefundAmount = finalFifo.remainingRefund;
      if (brandRefundAmount > 0 && brandAccountId) {
        const brandWallet = await ProvisionAccountWallet(
          brandAccountId,
          Role.BRAND,
          tx,
        );

        if (brandWallet) {
          const fallbackBrandBalanceBefore = Number(brandWallet.balance);
          const updateBrandWalletPayload = {
            where: { id: brandWallet.id },
            data: {
              balance: { increment: new Prisma.Decimal(brandRefundAmount) },
            },
            select: { balance: true },
          };
          const updatedBrandWallet = await tx.wallet.update(updateBrandWalletPayload);
          const brandBalanceAfter =
            updatedBrandWallet && updatedBrandWallet.balance !== undefined
              ? Number(updatedBrandWallet.balance)
              : fallbackBrandBalanceBefore + brandRefundAmount;
          const brandBalanceBefore = brandBalanceAfter - brandRefundAmount;

          const refundRefCode = GenerateSettlementTransactionRefCode(txSequence);
          txSequence += 1;

          const createRefundTxPayload = {
            data: {
              referenceCode: refundRefCode,
              walletId: brandWallet.id,
              type: WalletTransactionType.CAMPAIGN_REFUND,
              amount: new Prisma.Decimal(brandRefundAmount),
              balanceBefore: new Prisma.Decimal(brandBalanceBefore),
              balanceAfter: new Prisma.Decimal(brandBalanceAfter),
              description: `Pengembalian sisa budget kampanye: ${campaignTitle}`,
              campaignId: liveCampaign.id,
              transactionDate: new Date(),
              status: Status.ACTIVE,
            },
          };
          await tx.walletTransaction.create(createRefundTxPayload);
        }
      }
    });

    // Notify Brand about settlement completion
    if (brandAccountId) {
      void NotifySettlementFinalizedForBrand({
        brandAccountId,
        campaignTitle,
        campaignId: campaign.id,
        refundAmount: brandRefundAmount,
      });
    }

    // Notify clippers (creators) about settlement reward distributed
    for (const payout of settledCreatorPayouts) {
      void NotifySettlementFinalizedForCreator({
        creatorAccountId: payout.creatorAccountId,
        campaignTitle,
        campaignId: campaign.id,
        submissionId: payout.submissionId,
        rewardAmount: payout.rewardAmount,
      });
    }

    const settledSummary = await BuildCampaignSettlementSummaryById(campaign.id);

    if (!settledSummary) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    SendSuccess(res, settledSummary, ADMIN_MESSAGES.FINALIZE_SETTLEMENT_SUCCESS);
  } catch (err) {
    if (err instanceof AdminTransactionError) {
      SendError(res, err.message, err.statusCode);
      return;
    }
    next(err);
  }
}

/**
 * Fetches a paginated list of campaigns for the admin moderation queue (`GET /admin/campaigns`).
 * Supports tab status filtering ('IN_REVIEW', 'REVISION', 'ACTIVE', 'REJECTED', 'ALL'),
 * search by campaign title or brand company name, and returns live tab counts.
 *
 * @param req - Express request with admin account and query params.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetAdminModerationCampaigns(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parseResult = AdminModerationQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const { filter, search, page, limit } = parseResult.data;

    const whereClause: Prisma.CampaignWhereInput = {
      status: Status.ACTIVE,
      brand: { status: Status.ACTIVE },
    };

    if (filter === MODERATION_FILTER.IN_REVIEW) {
      whereClause.campaignStatus = CampaignStatus.IN_REVIEW;
    } else if (filter === MODERATION_FILTER.REVISION) {
      whereClause.campaignStatus = CampaignStatus.REVISION;
    } else if (filter === MODERATION_FILTER.ACTIVE) {
      whereClause.campaignStatus = CampaignStatus.ACTIVE;
    } else if (filter === MODERATION_FILTER.REJECTED) {
      whereClause.campaignStatus = CampaignStatus.REJECTED;
    } else if (filter === MODERATION_FILTER.ALL) {
      whereClause.campaignStatus = {
        in: [
          CampaignStatus.IN_REVIEW,
          CampaignStatus.REVISION,
          CampaignStatus.ACTIVE,
          CampaignStatus.REJECTED,
        ],
      };
    }

    if (search && search.trim().length > 0) {
      const queryTrimmed = search.trim();
      whereClause.AND = [
        {
          OR: [
            { title: { contains: queryTrimmed, mode: 'insensitive' } },
            { brand: { companyName: { contains: queryTrimmed, mode: 'insensitive' } } },
          ],
        },
      ];
    }

    const skip = (page - 1) * limit;
    const moderationStatuses = [
      CampaignStatus.IN_REVIEW,
      CampaignStatus.REVISION,
      CampaignStatus.ACTIVE,
      CampaignStatus.REJECTED,
    ];

    const [campaigns, totalFiltered, statusGroups] = await Promise.all([
      prisma.campaign.findMany({
        where: whereClause,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          campaignCategory: true,
          campaignType: true,
          campaignStatus: true,
          thumbnailUrl: true,
          contentFormat: true,
          rewardModel: true,
          ratePerVideo: true,
          cpm: true,
          minViews: true,
          maxViews: true,
          budget: true,
          startDate: true,
          endDate: true,
          createdAt: true,
          updatedAt: true,
          adminNote: true,
          isFeatured: true,
          featuredOrder: true,
          brand: {
            select: {
              id: true,
              companyName: true,
              logoUrl: true,
              accountId: true,
            },
          },
          brief: {
            where: { status: Status.ACTIVE },
            select: {
              id: true,
              purpose: true,
              keyMessage: true,
              narration: true,
              guidelines: true,
              callToAction: true,
              requiredCaption: true,
            },
          },
          _count: {
            select: {
              materials: { where: { status: Status.ACTIVE } },
            },
          },
          payments: {
            where: { status: Status.ACTIVE },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              amount: true,
              uniqueCode: true,
              totalPayable: true,
              destinationBank: true,
              destinationAccount: true,
              senderProviderName: true,
              senderAccountName: true,
              transferProofUrl: true,
              paymentStatus: true,
              verifiedAt: true,
            },
          },
        },
      }),
      prisma.campaign.count({ where: whereClause }),
      prisma.campaign.groupBy({
        by: ['campaignStatus'],
        where: {
          status: Status.ACTIVE,
          campaignStatus: { in: moderationStatuses },
          brand: { status: Status.ACTIVE },
        },
        _count: { _all: true },
      }),
    ]);

    const statusCountMap = new Map<CampaignStatus, number>();
    for (const row of statusGroups) {
      statusCountMap.set(row.campaignStatus, row._count._all);
    }

    const countInReview = statusCountMap.get(CampaignStatus.IN_REVIEW) ?? 0;
    const countRevision = statusCountMap.get(CampaignStatus.REVISION) ?? 0;
    const countActive = statusCountMap.get(CampaignStatus.ACTIVE) ?? 0;
    const countRejected = statusCountMap.get(CampaignStatus.REJECTED) ?? 0;
    const countAll = countInReview + countRevision + countActive + countRejected;

    const items: AdminModerationCampaignCardDto[] = campaigns.map((campaign) => {
      const payment = campaign.payments?.[0];
      const isWallet =
        payment?.destinationBank === 'SALDO_KLIPDAY' ||
        (payment?.uniqueCode === 0 && !payment?.senderProviderName && !payment?.transferProofUrl);

      const isBriefComplete = Boolean(
        campaign.brief &&
          campaign.brief.purpose?.trim() &&
          campaign.brief.keyMessage?.trim() &&
          campaign.brief.callToAction?.trim(),
      );

      const item: AdminModerationCampaignCardDto = {
        id: campaign.id,
        title: campaign.title ?? 'Kampanye Tanpa Judul',
        campaignCategory: campaign.campaignCategory,
        campaignType: campaign.campaignType,
        campaignStatus: campaign.campaignStatus,
        thumbnailUrl: campaign.thumbnailUrl,
        contentFormat: campaign.contentFormat,
        rewardModel: campaign.rewardModel,
        ratePerVideo: campaign.ratePerVideo ? Number(campaign.ratePerVideo) : null,
        cpm: campaign.cpm ? Number(campaign.cpm) : 0,
        minViews: campaign.minViews ?? 0,
        maxViews: campaign.maxViews ?? 0,
        budget: campaign.budget ? Number(campaign.budget) : 0,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
        adminNote: campaign.adminNote,
        materialsCount: campaign._count.materials,
        isBriefComplete,
        isFeatured: campaign.isFeatured,
        featuredOrder: campaign.featuredOrder,
        brand: {
          id: campaign.brand.id,
          companyName: campaign.brand.companyName,
          logoUrl: campaign.brand.logoUrl,
          accountId: campaign.brand.accountId,
        },
        payment: payment
          ? {
              id: payment.id,
              amount: Number(payment.amount),
              uniqueCode: payment.uniqueCode,
              totalPayable: Number(payment.totalPayable),
              destinationBank: payment.destinationBank,
              destinationAccount: payment.destinationAccount,
              senderProviderName: payment.senderProviderName,
              senderAccountName: payment.senderAccountName,
              transferProofUrl: payment.transferProofUrl,
              paymentStatus: payment.paymentStatus,
              verifiedAt: payment.verifiedAt,
              isWalletPayment: isWallet,
            }
          : null,
      };
      return item;
    });

    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const result: AdminModerationCampaignsPaginatedDto = {
      items,
      counts: {
        inReview: countInReview,
        revision: countRevision,
        active: countActive,
        rejected: countRejected,
        all: countAll,
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages,
      },
    };

    SendSuccess(res, result, ADMIN_MESSAGES.GET_MODERATION_CAMPAIGNS_SUCCESS);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles administrative campaign moderation decisions (`POST /admin/campaigns/:id/moderate`).
 * Supports:
 * - 'APPROVE': Approves manual transfer if pending and activates campaign for creators.
 * - 'REVISION': Locks manual transfer as approved and requests changes from brand with mandatory notes.
 * - 'REJECT_PAYMENT': Rejects transfer proof and reverts campaign to AWAITING_PAYMENT.
 * - 'REJECT_CAMPAIGN': Permanently rejects campaign with automatic wallet balance refund.
 *
 * @param req - Express request with admin account and moderation payload.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function ModerateCampaign(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const campaignId = req.params.id as string;

    const parseResult = AdminModerateCampaignSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const input = parseResult.data;

    const admin = await prisma.admin.findFirst({
      where: { accountId: account.sub, status: Status.ACTIVE },
      select: { id: true },
    });

    if (!admin) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 403);
      return;
    }

    const findCampaignQuery = {
      where: {
        id: campaignId,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
      select: {
        id: true,
        title: true,
        budget: true,
        campaignStatus: true,
        brandId: true,
        brand: {
          select: {
            id: true,
            accountId: true,
            companyName: true,
          },
        },
        payments: {
          where: { status: Status.ACTIVE },
          orderBy: { createdAt: 'desc' as const },
          take: 1,
        },
      },
    };

    const campaign = await prisma.campaign.findFirst(findCampaignQuery);

    if (!campaign) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    if (campaign.campaignStatus !== CampaignStatus.IN_REVIEW) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_IN_REVIEW, 400);
      return;
    }

    const latestPayment = campaign.payments?.[0];

    if (input.action === MODERATION_ACTION.APPROVE) {
      await prisma.$transaction(async (tx) => {
        await ClaimInReviewCampaignInTx(tx, campaign.id, CampaignStatus.ACTIVE, null);

        if (latestPayment && latestPayment.paymentStatus === PaymentStatus.SUBMITTED) {
          await ApproveSubmittedPaymentInTx(tx, {
            campaignId: campaign.id,
            brandAccountId: campaign.brand.accountId,
            adminId: admin.id,
            payment: latestPayment,
            description: `Pembayaran transfer manual kampanye "${campaign.title ?? 'Klipday'}" diverifikasi admin`,
          });
        }
      });
    } else if (input.action === MODERATION_ACTION.REVISION) {
      await prisma.$transaction(async (tx) => {
        await ClaimInReviewCampaignInTx(
          tx,
          campaign.id,
          CampaignStatus.REVISION,
          input.adminNote ?? null,
        );

        // If payment was SUBMITTED, lock the payment as APPROVED so brand does not have to pay again
        if (latestPayment && latestPayment.paymentStatus === PaymentStatus.SUBMITTED) {
          await ApproveSubmittedPaymentInTx(tx, {
            campaignId: campaign.id,
            brandAccountId: campaign.brand.accountId,
            adminId: admin.id,
            payment: latestPayment,
            description: `Pembayaran transfer manual kampanye "${campaign.title ?? 'Klipday'}" diverifikasi admin (status revisi)`,
          });
        }
      });
    } else if (input.action === MODERATION_ACTION.REJECT_PAYMENT) {
      if (!latestPayment || latestPayment.paymentStatus !== PaymentStatus.SUBMITTED) {
        SendError(res, ADMIN_MESSAGES.PAYMENT_NOT_SUBMITTED_FOR_REJECT, 400);
        return;
      }

      await prisma.$transaction(async (tx) => {
        await ClaimInReviewCampaignInTx(
          tx,
          campaign.id,
          CampaignStatus.AWAITING_PAYMENT,
          input.adminNote ?? null,
        );

        const claimedPayment = await tx.campaignPayment.updateMany({
          where: {
            id: latestPayment.id,
            status: Status.ACTIVE,
            paymentStatus: PaymentStatus.SUBMITTED,
          },
          data: {
            paymentStatus: PaymentStatus.REJECTED,
            rejectionReason: input.adminNote ?? null,
            verifiedByAdminId: admin.id,
            verifiedAt: new Date(),
          },
        });

        if (claimedPayment.count === 0) {
          throw new AdminTransactionError(409, ADMIN_MESSAGES.MODERATION_RACE_CONFLICT);
        }
      });
    } else if (input.action === MODERATION_ACTION.REJECT_CAMPAIGN) {
      await prisma.$transaction(async (tx) => {
        await ClaimInReviewCampaignInTx(
          tx,
          campaign.id,
          CampaignStatus.REJECTED,
          input.adminNote ?? null,
        );

        const budgetAmount = Number(campaign.budget ?? 0);

        if (latestPayment?.paymentStatus === PaymentStatus.APPROVED) {
          const brandWallet = await ProvisionAccountWallet(
            campaign.brand.accountId,
            Role.BRAND,
            tx,
          );
          const refundAmount = Number(latestPayment.amount ?? latestPayment.totalPayable ?? budgetAmount);
          if (brandWallet) {
            await CreditBrandWalletRefundInTx(tx, {
              wallet: brandWallet,
              refundAmount,
              campaignId: campaign.id,
              campaignTitle: campaign.title,
            });
          }
        } else if (latestPayment?.paymentStatus === PaymentStatus.SUBMITTED) {
          if (input.refundConfirmedManualPayment === true) {
            const payableAmount = Number(latestPayment.totalPayable);
            const brandWallet = await ApproveSubmittedPaymentInTx(tx, {
              campaignId: campaign.id,
              brandAccountId: campaign.brand.accountId,
              adminId: admin.id,
              payment: latestPayment,
              description: `Penerimaan transfer manual kampanye "${campaign.title ?? 'Klipday'}" sebelum penolakan`,
              creditUniqueCodeToWallet: false,
            });

            if (brandWallet) {
              await CreditBrandWalletRefundInTx(tx, {
                wallet: brandWallet,
                refundAmount: payableAmount,
                campaignId: campaign.id,
                campaignTitle: campaign.title,
                refOffset: 1,
              });
            }
          } else {
            const claimedPayment = await tx.campaignPayment.updateMany({
              where: {
                id: latestPayment.id,
                status: Status.ACTIVE,
                paymentStatus: PaymentStatus.SUBMITTED,
              },
              data: {
                paymentStatus: PaymentStatus.REJECTED,
                rejectionReason: input.adminNote ?? null,
                verifiedByAdminId: admin.id,
                verifiedAt: new Date(),
              },
            });

            if (claimedPayment.count === 0) {
              throw new AdminTransactionError(409, ADMIN_MESSAGES.MODERATION_RACE_CONFLICT);
            }
          }
        }
      });
    }

    const updatedCampaignQuery = {
      where: { id: campaign.id, status: Status.ACTIVE },
      select: CAMPAIGN_DETAIL_SELECT,
    };
    const updatedCampaign = await prisma.campaign.findFirst(updatedCampaignQuery);

    if (input.action === MODERATION_ACTION.APPROVE) {
      void NotifyCampaignApproved({
        brandAccountId: campaign.brand.accountId,
        campaignTitle: campaign.title ?? 'Kampanye',
        campaignId: campaign.id,
      });
    } else if (input.action === MODERATION_ACTION.REVISION) {
      void NotifyCampaignRevision({
        brandAccountId: campaign.brand.accountId,
        campaignTitle: campaign.title ?? 'Kampanye',
        campaignId: campaign.id,
        adminNote: input.adminNote ?? '',
      });
    } else if (input.action === MODERATION_ACTION.REJECT_CAMPAIGN) {
      void NotifyCampaignRejected({
        brandAccountId: campaign.brand.accountId,
        campaignTitle: campaign.title ?? 'Kampanye',
        campaignId: campaign.id,
        rejectionReason: input.adminNote ?? 'Kampanye tidak memenuhi kriteria moderasi platform.',
      });
    }

    SendSuccess(res, updatedCampaign, ADMIN_MESSAGES.MODERATE_CAMPAIGN_SUCCESS);
  } catch (err) {
    if (err instanceof AdminTransactionError) {
      SendError(res, err.message, err.statusCode);
      return;
    }
    next(err);
  }
}

/**
 * Toggles and updates the featured promotion status, display order, banner, and duration for a campaign.
 * Restricted to administrators.
 *
 * @param req - Express request with campaign ID param and ToggleFeaturedCampaign payload.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function ToggleCampaignFeaturedStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const campaignId = req.params.id as string;

    const parseResult = ToggleFeaturedCampaignSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const input = parseResult.data;

    const findCampaignQuery = {
      where: {
        id: campaignId,
        status: Status.ACTIVE,
      },
      select: {
        id: true,
        isFeatured: true,
        featuredOrder: true,
        featuredUntil: true,
        featuredBannerUrl: true,
      },
    };

    const campaign = await prisma.campaign.findFirst(findCampaignQuery);

    if (!campaign) {
      SendError(res, ADMIN_MESSAGES.CAMPAIGN_NOT_FOUND, 404);
      return;
    }

    const updatePayload: Prisma.CampaignUpdateInput = {
      isFeatured: input.isFeatured,
      featuredOrder: input.isFeatured
        ? (input.featuredOrder !== undefined
            ? input.featuredOrder
            : (campaign.featuredOrder ?? DEFAULT_FEATURED_ORDER))
        : null,
      featuredUntil: input.isFeatured
        ? (input.featuredUntil !== undefined ? input.featuredUntil : campaign.featuredUntil)
        : null,
      featuredBannerUrl: input.isFeatured
        ? (input.featuredBannerUrl !== undefined
            ? input.featuredBannerUrl
            : campaign.featuredBannerUrl)
        : null,
    };

    const updateCampaignQuery = {
      where: { id: campaignId },
      data: updatePayload,
      select: CAMPAIGN_DETAIL_SELECT,
    };

    const updatedCampaign = await prisma.campaign.update(updateCampaignQuery);

    SendSuccess(res, updatedCampaign, ADMIN_MESSAGES.CAMPAIGN_FEATURED_UPDATED);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles `GET /api/admin/top-ups`: queries paginated manual top-up requests across brands,
 * with search and tab counts for verification and audit.
 *
 * @param req - Express request with filter, search, page, limit query parameters.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetAdminTopUpRequests(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parseResult = AdminTopUpQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const { filter, search, page, limit } = parseResult.data;

    const baseWhereClause: Prisma.TopUpRequestWhereInput = {
      recordStatus: Status.ACTIVE,
      wallet: {
        status: Status.ACTIVE,
        account: {
          status: Status.ACTIVE,
          brand: { status: Status.ACTIVE },
        },
      },
    };

    const whereClause: Prisma.TopUpRequestWhereInput = {
      ...baseWhereClause,
    };

    if (filter === TOPUP_FILTER.SUBMITTED) {
      whereClause.status = PaymentStatus.SUBMITTED;
    } else if (filter === TOPUP_FILTER.PENDING) {
      whereClause.status = PaymentStatus.PENDING;
    } else if (filter === TOPUP_FILTER.APPROVED) {
      whereClause.status = PaymentStatus.APPROVED;
    } else if (filter === TOPUP_FILTER.REJECTED) {
      whereClause.status = PaymentStatus.REJECTED;
    } else if (filter === TOPUP_FILTER.ALL) {
      whereClause.status = {
        in: [
          PaymentStatus.PENDING,
          PaymentStatus.SUBMITTED,
          PaymentStatus.APPROVED,
          PaymentStatus.REJECTED,
        ],
      };
    }

    if (search && search.trim().length > 0) {
      const queryTrimmed = search.trim();
      whereClause.AND = [
        {
          OR: [
            { referenceCode: { contains: queryTrimmed, mode: 'insensitive' } },
            { senderAccountName: { contains: queryTrimmed, mode: 'insensitive' } },
            {
              wallet: {
                account: {
                  brand: {
                    companyName: { contains: queryTrimmed, mode: 'insensitive' },
                  },
                },
              },
            },
            {
              wallet: {
                account: {
                  email: { contains: queryTrimmed, mode: 'insensitive' },
                },
              },
            },
          ],
        },
      ];
    }

    const skip = (page - 1) * limit;

    const [
      topUps,
      totalFiltered,
      countSubmitted,
      countPending,
      countApproved,
      countRejected,
      countAll,
    ] = await Promise.all([
      prisma.topUpRequest.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: ADMIN_TOPUP_SELECT,
      }),
      prisma.topUpRequest.count({ where: whereClause }),
      prisma.topUpRequest.count({
        where: { ...baseWhereClause, status: PaymentStatus.SUBMITTED },
      }),
      prisma.topUpRequest.count({
        where: { ...baseWhereClause, status: PaymentStatus.PENDING },
      }),
      prisma.topUpRequest.count({
        where: { ...baseWhereClause, status: PaymentStatus.APPROVED },
      }),
      prisma.topUpRequest.count({
        where: { ...baseWhereClause, status: PaymentStatus.REJECTED },
      }),
      prisma.topUpRequest.count({
        where: {
          ...baseWhereClause,
          status: {
            in: [
              PaymentStatus.PENDING,
              PaymentStatus.SUBMITTED,
              PaymentStatus.APPROVED,
              PaymentStatus.REJECTED,
            ],
          },
        },
      }),
    ]);

    const items: AdminTopUpItemDto[] = topUps.map(MapAdminTopUpToDto);

    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const result: AdminTopUpsPaginatedDto = {
      items,
      counts: {
        submitted: countSubmitted,
        pending: countPending,
        approved: countApproved,
        rejected: countRejected,
        all: countAll,
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages,
      },
    };

    SendSuccess(res, result, ADMIN_MESSAGES.GET_TOP_UPS_SUCCESS);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles `POST /api/admin/top-ups/:id/review`: approves or rejects a submitted brand top-up request.
 * On APPROVE, atomic transaction credits `totalPayable` to brand wallet balance and creates a BRAND_DEPOSIT transaction.
 * On REJECT, sets status to REJECTED and stores the admin rejection reason.
 *
 * @param req - Express request with top-up id parameter and review decision payload.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function ReviewBrandTopUpRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const admin = await prisma.admin.findFirst({
      where: { accountId: account.sub, status: Status.ACTIVE },
      select: { id: true },
    });

    if (!admin) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 403);
      return;
    }

    const topUpId = req.params.id as string;

    const parseResult = ReviewBrandTopUpSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const input = parseResult.data;

    const findTopUpQuery = {
      where: {
        id: topUpId,
        recordStatus: Status.ACTIVE,
        wallet: { status: Status.ACTIVE },
      },
      include: {
        wallet: true,
      },
    };

    const topUp = await prisma.topUpRequest.findFirst(findTopUpQuery);

    if (!topUp) {
      SendError(res, ADMIN_MESSAGES.TOP_UP_NOT_FOUND, 404);
      return;
    }

    if (topUp.status !== PaymentStatus.SUBMITTED) {
      SendError(res, ADMIN_MESSAGES.TOP_UP_NOT_SUBMITTED, 400);
      return;
    }

    const verifiedDate = new Date();

    if (input.decision === TOPUP_REVIEW_ACTION.APPROVE) {
      await prisma.$transaction(async (tx) => {
        const topUpUpdateResult = await tx.topUpRequest.updateMany({
          where: {
            id: topUp.id,
            status: PaymentStatus.SUBMITTED,
            recordStatus: Status.ACTIVE,
          },
          data: {
            status: PaymentStatus.APPROVED,
            rejectionReason: null,
            verifiedByAdminId: admin.id,
            verifiedAt: verifiedDate,
          },
        });

        if (topUpUpdateResult.count === 0) {
          throw new Error('TOP_UP_NOT_SUBMITTED');
        }

        const creditedAmount = Number(topUp.totalPayable);
        const fallbackBalanceBefore = Number(topUp.wallet?.balance ?? 0);

        const walletUpdatePayload = {
          where: { id: topUp.walletId },
          data: {
            balance: { increment: new Prisma.Decimal(creditedAmount) },
          },
          select: { balance: true },
        };
        const updatedWallet = await tx.wallet.update(walletUpdatePayload);
        const balanceAfter =
          updatedWallet && updatedWallet.balance !== undefined
            ? Number(updatedWallet.balance)
            : fallbackBalanceBefore + creditedAmount;
        const balanceBefore = balanceAfter - creditedAmount;

        const transactionReference = GenerateWalletTransactionReferenceCode();

        const walletTransactionPayload = {
          data: {
            referenceCode: transactionReference,
            walletId: topUp.walletId,
            type: WalletTransactionType.BRAND_DEPOSIT,
            amount: new Prisma.Decimal(creditedAmount),
            balanceBefore: new Prisma.Decimal(balanceBefore),
            balanceAfter: new Prisma.Decimal(balanceAfter),
            description: `Top Up Saldo Dompet (${topUp.referenceCode})`,
            transactionDate: verifiedDate,
            status: Status.ACTIVE,
          },
        };
        await tx.walletTransaction.create(walletTransactionPayload);
      });
    } else {
      const topUpRejectResult = await prisma.topUpRequest.updateMany({
        where: {
          id: topUp.id,
          status: PaymentStatus.SUBMITTED,
          recordStatus: Status.ACTIVE,
        },
        data: {
          status: PaymentStatus.REJECTED,
          rejectionReason: input.rejectionReason ?? null,
          verifiedByAdminId: admin.id,
          verifiedAt: verifiedDate,
        },
      });

      if (topUpRejectResult.count === 0) {
        SendError(res, ADMIN_MESSAGES.TOP_UP_NOT_SUBMITTED, 400);
        return;
      }
    }

    const updatedTopUpQuery = {
      where: { id: topUp.id, recordStatus: Status.ACTIVE },
      select: ADMIN_TOPUP_SELECT,
    };
    const updatedTopUp = await prisma.topUpRequest.findFirst(updatedTopUpQuery);

    if (!updatedTopUp) {
      SendError(res, ADMIN_MESSAGES.TOP_UP_NOT_FOUND, 404);
      return;
    }

    const result = MapAdminTopUpToDto(updatedTopUp);

    if (topUp.wallet?.accountId) {
      if (input.decision === TOPUP_REVIEW_ACTION.APPROVE) {
        void NotifyTopUpApproved({
          brandAccountId: topUp.wallet.accountId,
          amount: Number(topUp.totalPayable),
        });
      } else {
        void NotifyTopUpRejected({
          brandAccountId: topUp.wallet.accountId,
          amount: Number(topUp.totalPayable),
          rejectionReason: input.rejectionReason ?? 'Bukti transfer tidak valid.',
        });
      }
    }

    SendSuccess(res, result, ADMIN_MESSAGES.REVIEW_TOP_UP_SUCCESS);
  } catch (err) {
    if (err instanceof Error && err.message === 'TOP_UP_NOT_SUBMITTED') {
      SendError(res, ADMIN_MESSAGES.TOP_UP_NOT_SUBMITTED, 400);
      return;
    }
    next(err);
  }
}

/**
 * Handles `GET /api/admin/withdrawals`: queries paginated withdrawal requests across creators and brands,
 * with status filter, role filter, keyword search, and live tab counts.
 *
 * @param req - Express request with filter, role, search, page, limit query parameters.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetAdminWithdrawals(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parseResult = AdminWithdrawalQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const { filter, role, search, page, limit } = parseResult.data;

    const baseWhereClause: Prisma.PayoutRequestWhereInput = {
      status: Status.ACTIVE,
      wallet: {
        status: Status.ACTIVE,
        account: {
          status: Status.ACTIVE,
          ...(role === WITHDRAWAL_ROLE_FILTER.CREATOR
            ? { role: Role.CREATOR }
            : role === WITHDRAWAL_ROLE_FILTER.BRAND
              ? { role: Role.BRAND }
              : {}),
        },
      },
    };

    const whereClause: Prisma.PayoutRequestWhereInput = {
      ...baseWhereClause,
    };

    if (filter === WITHDRAWAL_FILTER.PENDING) {
      whereClause.payoutStatus = PayoutStatus.PENDING;
      whereClause.cancellationRequestedAt = null;
    } else if (filter === WITHDRAWAL_FILTER.CANCELLATION) {
      whereClause.payoutStatus = PayoutStatus.PENDING;
      whereClause.cancellationRequestedAt = { not: null };
    } else if (filter === WITHDRAWAL_FILTER.APPROVED) {
      whereClause.payoutStatus = PayoutStatus.APPROVED;
    } else if (filter === WITHDRAWAL_FILTER.REJECTED) {
      whereClause.payoutStatus = PayoutStatus.REJECTED;
    } else if (filter === WITHDRAWAL_FILTER.ALL) {
      whereClause.payoutStatus = {
        in: [
          PayoutStatus.PENDING,
          PayoutStatus.APPROVED,
          PayoutStatus.REJECTED,
        ],
      };
    }

    if (search && search.trim().length > 0) {
      const queryTrimmed = search.trim();
      whereClause.AND = [
        {
          OR: [
            { referenceCode: { contains: queryTrimmed, mode: 'insensitive' } },
            { accountProvider: { contains: queryTrimmed, mode: 'insensitive' } },
            { accountNumber: { contains: queryTrimmed, mode: 'insensitive' } },
            { accountHolderName: { contains: queryTrimmed, mode: 'insensitive' } },
            {
              wallet: {
                account: {
                  email: { contains: queryTrimmed, mode: 'insensitive' },
                },
              },
            },
            {
              wallet: {
                account: {
                  brand: {
                    companyName: { contains: queryTrimmed, mode: 'insensitive' },
                  },
                },
              },
            },
            {
              wallet: {
                account: {
                  creator: {
                    fullName: { contains: queryTrimmed, mode: 'insensitive' },
                  },
                },
              },
            },
          ],
        },
      ];
    }

    const skip = (page - 1) * limit;

    const findWithdrawalsQuery = {
      where: whereClause,
      orderBy: { createdAt: 'desc' as const },
      skip,
      take: limit,
      select: ADMIN_WITHDRAWAL_SELECT,
    };
    const countFilteredQuery = { where: whereClause };
    const countPendingQuery = {
      where: {
        ...baseWhereClause,
        payoutStatus: PayoutStatus.PENDING,
        cancellationRequestedAt: null,
      },
    };
    const countCancellationQuery = {
      where: {
        ...baseWhereClause,
        payoutStatus: PayoutStatus.PENDING,
        cancellationRequestedAt: { not: null },
      },
    };
    const countApprovedQuery = {
      where: { ...baseWhereClause, payoutStatus: PayoutStatus.APPROVED },
    };
    const countRejectedQuery = {
      where: { ...baseWhereClause, payoutStatus: PayoutStatus.REJECTED },
    };
    const countAllQuery = {
      where: {
        ...baseWhereClause,
        payoutStatus: {
          in: [
            PayoutStatus.PENDING,
            PayoutStatus.APPROVED,
            PayoutStatus.REJECTED,
          ],
        },
      },
    };

    const [
      withdrawals,
      totalFiltered,
      countPending,
      countCancellation,
      countApproved,
      countRejected,
      countAll,
    ] = await Promise.all([
      prisma.payoutRequest.findMany(findWithdrawalsQuery),
      prisma.payoutRequest.count(countFilteredQuery),
      prisma.payoutRequest.count(countPendingQuery),
      prisma.payoutRequest.count(countCancellationQuery),
      prisma.payoutRequest.count(countApprovedQuery),
      prisma.payoutRequest.count(countRejectedQuery),
      prisma.payoutRequest.count(countAllQuery),
    ]);

    const items: AdminWithdrawalItemDto[] = withdrawals.map(MapAdminWithdrawalToDto);

    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const result: AdminWithdrawalsPaginatedDto = {
      items,
      counts: {
        pending: countPending,
        cancellation: countCancellation,
        approved: countApproved,
        rejected: countRejected,
        all: countAll,
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages,
      },
    };

    SendSuccess(res, result, ADMIN_MESSAGES.GET_WITHDRAWALS_SUCCESS);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles `POST /api/admin/withdrawals/:id/review`:
 * Reviews a pending withdrawal request from a creator or brand.
 * On APPROVE: marks payoutStatus APPROVED, records admin details, and ensures a WITHDRAWAL transaction exists.
 * On REJECT: marks payoutStatus REJECTED, records rejectionReason, refunds amount to wallet balance,
 * and soft-deletes any premature WITHDRAWAL transaction.
 *
 * @param req - Express request with withdrawal id parameter and review decision payload.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function ReviewWithdrawalRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const findAdminQuery = {
      where: { accountId: account.sub, status: Status.ACTIVE },
      select: { id: true },
    };
    const admin = await prisma.admin.findFirst(findAdminQuery);

    if (!admin) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 403);
      return;
    }

    const withdrawalId = req.params.id as string;

    const parseResult = ReviewWithdrawalSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const input = parseResult.data;

    const findWithdrawalQuery = {
      where: {
        id: withdrawalId,
        status: Status.ACTIVE,
        wallet: { status: Status.ACTIVE },
      },
      include: {
        wallet: true,
      },
    };

    const withdrawal = await prisma.payoutRequest.findFirst(findWithdrawalQuery);

    if (!withdrawal) {
      SendError(res, ADMIN_MESSAGES.WITHDRAWAL_NOT_FOUND, 404);
      return;
    }

    if (withdrawal.payoutStatus !== PayoutStatus.PENDING) {
      SendError(res, ADMIN_MESSAGES.WITHDRAWAL_NOT_PENDING, 400);
      return;
    }

    const processedDate = new Date();

    if (input.decision === WITHDRAWAL_REVIEW_ACTION.APPROVE) {
      await prisma.$transaction(async (tx) => {
        const updatePayoutPayload = {
          where: {
            id: withdrawal.id,
            payoutStatus: PayoutStatus.PENDING,
            status: Status.ACTIVE,
          },
          data: {
            payoutStatus: PayoutStatus.APPROVED,
            processedByAdminId: admin.id,
            processedAt: processedDate,
            adminNote: input.adminNote ?? null,
            transferProofUrl: input.transferProofUrl ?? null,
          },
        };
        const updateResult = await tx.payoutRequest.updateMany(updatePayoutPayload);

        if (updateResult.count === 0) {
          throw new Error('WITHDRAWAL_NOT_PENDING');
        }

        const findExistingTxnQuery = {
          where: {
            walletId: withdrawal.walletId,
            type: WalletTransactionType.WITHDRAWAL,
            status: Status.ACTIVE,
            OR: [
              { referenceCode: withdrawal.referenceCode },
              { description: { contains: withdrawal.referenceCode } },
            ],
          },
        };
        const existingTxn = await tx.walletTransaction.findFirst(findExistingTxnQuery);

        if (!existingTxn) {
          const transactionReference = GenerateWalletTransactionReferenceCode();
          const findWalletQuery = {
            where: { id: withdrawal.walletId },
          };
          const currentWallet = await tx.wallet.findUniqueOrThrow(findWalletQuery);
          const withdrawalAmount = Number(withdrawal.amount);
          const balanceAfter = Number(currentWallet.balance);
          const balanceBefore = balanceAfter + withdrawalAmount;

          const transactionPayload = {
            data: {
              referenceCode: transactionReference,
              walletId: withdrawal.walletId,
              type: WalletTransactionType.WITHDRAWAL,
              amount: new Prisma.Decimal(withdrawalAmount),
              balanceBefore: new Prisma.Decimal(balanceBefore),
              balanceAfter: new Prisma.Decimal(balanceAfter),
              description: `Penarikan saldo ke ${withdrawal.accountProvider} (${withdrawal.accountNumber}) a.n ${withdrawal.accountHolderName} (${withdrawal.referenceCode})`,
              transactionDate: processedDate,
              status: Status.ACTIVE,
            },
          };
          await tx.walletTransaction.create(transactionPayload);
        }
      });
    } else if (input.decision === WITHDRAWAL_REVIEW_ACTION.REJECT) {
      await prisma.$transaction(async (tx) => {
        const updatePayoutPayload = {
          where: {
            id: withdrawal.id,
            payoutStatus: PayoutStatus.PENDING,
            status: Status.ACTIVE,
          },
          data: {
            payoutStatus: PayoutStatus.REJECTED,
            rejectionReason: input.rejectionReason,
            processedByAdminId: admin.id,
            processedAt: processedDate,
            adminNote: input.adminNote ?? null,
          },
        };
        const updateResult = await tx.payoutRequest.updateMany(updatePayoutPayload);

        if (updateResult.count === 0) {
          throw new Error('WITHDRAWAL_NOT_PENDING');
        }

        const refundPayload = {
          where: { id: withdrawal.walletId },
          data: {
            balance: {
              increment: withdrawal.amount,
            },
          },
        };
        await tx.wallet.update(refundPayload);

        const findPrematureTxnQuery = {
          where: {
            walletId: withdrawal.walletId,
            type: WalletTransactionType.WITHDRAWAL,
            status: Status.ACTIVE,
            OR: [
              { referenceCode: withdrawal.referenceCode },
              { description: { contains: withdrawal.referenceCode } },
            ],
          },
        };
        const prematureTxn = await tx.walletTransaction.findFirst(findPrematureTxnQuery);

        if (prematureTxn) {
          const deletePrematureTxnPayload = {
            where: { id: prematureTxn.id },
            data: { status: Status.DELETED },
          };
          await tx.walletTransaction.update(deletePrematureTxnPayload);
        }
      });
    }

    const updatedWithdrawalQuery = {
      where: { id: withdrawal.id, status: Status.ACTIVE },
      select: ADMIN_WITHDRAWAL_SELECT,
    };
    const updatedWithdrawal = await prisma.payoutRequest.findFirst(updatedWithdrawalQuery);

    if (!updatedWithdrawal) {
      SendError(res, ADMIN_MESSAGES.WITHDRAWAL_NOT_FOUND, 404);
      return;
    }

    const result = MapAdminWithdrawalToDto(updatedWithdrawal);

    if (withdrawal.wallet?.accountId) {
      if (input.decision === WITHDRAWAL_REVIEW_ACTION.APPROVE) {
        void NotifyWithdrawalApproved({
          creatorAccountId: withdrawal.wallet.accountId,
          amount: Number(withdrawal.amount),
        });
      } else {
        void NotifyWithdrawalRejected({
          creatorAccountId: withdrawal.wallet.accountId,
          amount: Number(withdrawal.amount),
          rejectionReason: input.rejectionReason ?? 'Permintaan penarikan dana ditolak admin.',
        });
      }
    }

    SendSuccess(res, result, ADMIN_MESSAGES.REVIEW_WITHDRAWAL_SUCCESS);
  } catch (err) {
    if (err instanceof Error && err.message === 'WITHDRAWAL_NOT_PENDING') {
      SendError(res, ADMIN_MESSAGES.WITHDRAWAL_NOT_PENDING, 400);
      return;
    }
    next(err);
  }
}

/**
 * Handles `GET /api/admin/kyc`: queries paginated payout account KYC submissions across creators and brands,
 * enforcing soft-delete filters, status/role filters, keyword search, and live status tab counts.
 *
 * @param req - Express request with filter, role, search, page, limit query parameters.
 * @param res - Express response object.
 * @param next - Express next function.
 * @returns Promise resolving after sending the standardized JSON response.
 */
export async function GetAdminKycRequests(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const parseResult = AdminKycQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const { filter, role, search, page, limit } = parseResult.data;

    const accountRoleWhere: Prisma.AccountWhereInput =
      role === KYC_ROLE_FILTER.CREATOR
        ? {
            status: Status.ACTIVE,
            role: Role.CREATOR,
            creator: { status: Status.ACTIVE },
          }
        : role === KYC_ROLE_FILTER.BRAND
          ? {
              status: Status.ACTIVE,
              role: Role.BRAND,
              brand: { status: Status.ACTIVE },
            }
          : {
              status: Status.ACTIVE,
              OR: [
                { role: Role.CREATOR, creator: { status: Status.ACTIVE } },
                { role: Role.BRAND, brand: { status: Status.ACTIVE } },
              ],
            };

    const baseWhereClause: Prisma.BrandPayoutAccountWhereInput = {
      status: Status.ACTIVE,
      wallet: {
        status: Status.ACTIVE,
        account: accountRoleWhere,
      },
    };

    const whereClause: Prisma.BrandPayoutAccountWhereInput = {
      ...baseWhereClause,
    };

    if (filter === KYC_FILTER.PENDING) {
      whereClause.verificationStatus = VerificationStatus.PENDING;
    } else if (filter === KYC_FILTER.VERIFIED) {
      whereClause.verificationStatus = VerificationStatus.VERIFIED;
    } else if (filter === KYC_FILTER.REJECTED) {
      whereClause.verificationStatus = VerificationStatus.REJECTED;
    } else if (filter === KYC_FILTER.ALL) {
      whereClause.verificationStatus = {
        in: [
          VerificationStatus.PENDING,
          VerificationStatus.VERIFIED,
          VerificationStatus.REJECTED,
        ],
      };
    }

    if (search && search.trim().length > 0) {
      const queryTrimmed = search.trim();
      const phoneVariants = BuildKycPhoneSearchVariants(queryTrimmed);
      const searchConditions: Prisma.BrandPayoutAccountWhereInput[] = [
        { provider: { contains: queryTrimmed, mode: 'insensitive' } },
        { accountNumber: { contains: queryTrimmed, mode: 'insensitive' } },
        { accountHolderName: { contains: queryTrimmed, mode: 'insensitive' } },
        {
          wallet: {
            account: {
              email: { contains: queryTrimmed, mode: 'insensitive' },
            },
          },
        },
        {
          wallet: {
            account: {
              brand: {
                companyName: { contains: queryTrimmed, mode: 'insensitive' },
              },
            },
          },
        },
        {
          wallet: {
            account: {
              brand: {
                phoneNumber: { contains: queryTrimmed, mode: 'insensitive' },
              },
            },
          },
        },
        {
          wallet: {
            account: {
              creator: {
                fullName: { contains: queryTrimmed, mode: 'insensitive' },
              },
            },
          },
        },
        {
          wallet: {
            account: {
              creator: {
                phoneNumber: { contains: queryTrimmed, mode: 'insensitive' },
              },
            },
          },
        },
      ];

      for (const variant of phoneVariants) {
        searchConditions.push(
          { accountNumber: { contains: variant, mode: 'insensitive' } },
          {
            wallet: {
              account: {
                brand: {
                  phoneNumber: { contains: variant, mode: 'insensitive' },
                },
              },
            },
          },
          {
            wallet: {
              account: {
                creator: {
                  phoneNumber: { contains: variant, mode: 'insensitive' },
                },
              },
            },
          },
        );
      }

      whereClause.AND = [{ OR: searchConditions }];
    }

    const skip = (page - 1) * limit;

    const findKycRequestsQuery = {
      where: whereClause,
      orderBy: { createdAt: 'desc' as const },
      skip,
      take: limit,
      select: ADMIN_KYC_SELECT,
    };
    const countFilteredQuery = { where: whereClause };
    const countPendingQuery = {
      where: {
        ...baseWhereClause,
        verificationStatus: VerificationStatus.PENDING,
      },
    };
    const countVerifiedQuery = {
      where: {
        ...baseWhereClause,
        verificationStatus: VerificationStatus.VERIFIED,
      },
    };
    const countRejectedQuery = {
      where: {
        ...baseWhereClause,
        verificationStatus: VerificationStatus.REJECTED,
      },
    };
    const countAllQuery = {
      where: {
        ...baseWhereClause,
        verificationStatus: {
          in: [
            VerificationStatus.PENDING,
            VerificationStatus.VERIFIED,
            VerificationStatus.REJECTED,
          ],
        },
      },
    };

    const [
      kycRecords,
      totalFiltered,
      countPending,
      countVerified,
      countRejected,
      countAll,
    ] = await Promise.all([
      prisma.brandPayoutAccount.findMany(findKycRequestsQuery),
      prisma.brandPayoutAccount.count(countFilteredQuery),
      prisma.brandPayoutAccount.count(countPendingQuery),
      prisma.brandPayoutAccount.count(countVerifiedQuery),
      prisma.brandPayoutAccount.count(countRejectedQuery),
      prisma.brandPayoutAccount.count(countAllQuery),
    ]);

    const items: AdminKycItemDto[] = kycRecords.map(MapAdminKycToDto);

    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const result: AdminKycPaginatedDto = {
      items,
      counts: {
        pending: countPending,
        verified: countVerified,
        rejected: countRejected,
        all: countAll,
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages,
      },
    };

    SendSuccess(res, result, ADMIN_MESSAGES.GET_KYC_SUCCESS);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles `POST /api/admin/kyc/:id/review`: approves or rejects a pending payout account KYC submission.
 * Enforces fast-fail guard ordering (401 -> 403 -> 400 -> 404/409 -> atomic transaction) and reconciles
 * `isPrimary` automatically inside the database transaction so every wallet maintains at most one primary
 * account and falls back to an active verified account whenever no primary remains.
 *
 * @param req - Express request with KYC payout account ID parameter and review decision payload.
 * @param res - Express response object.
 * @param next - Express next function.
 * @returns Promise resolving after sending the standardized JSON response.
 */
export async function ReviewKycRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const rawKycId = req.params.id;
    const kycId = typeof rawKycId === 'string' ? rawKycId.trim() : '';
    if (kycId.length === 0) {
      SendError(res, ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const parseResult = ReviewKycSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      SendError(res, firstIssue?.message || ADMIN_MESSAGES.INVALID_PAYLOAD, 400);
      return;
    }

    const input = parseResult.data;

    const findKycQuery = {
      where: {
        id: kycId,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            OR: [
              { role: Role.CREATOR, creator: { status: Status.ACTIVE } },
              { role: Role.BRAND, brand: { status: Status.ACTIVE } },
            ],
          },
        },
      },
      select: {
        id: true,
        walletId: true,
        isPrimary: true,
        verificationStatus: true,
        wallet: {
          select: {
            accountId: true,
          },
        },
      },
    };

    const targetKyc = await prisma.brandPayoutAccount.findFirst(findKycQuery);

    if (!targetKyc) {
      SendError(res, ADMIN_MESSAGES.KYC_NOT_FOUND, 404);
      return;
    }

    if (targetKyc.verificationStatus !== VerificationStatus.PENDING) {
      SendError(res, ADMIN_MESSAGES.KYC_NOT_PENDING, 409);
      return;
    }

    const reviewedAt = new Date();

    if (input.decision === KYC_REVIEW_ACTION.APPROVE) {
      await prisma.$transaction(async (tx) => {
        const approveUpdatePayload = {
          where: {
            id: targetKyc.id,
            verificationStatus: VerificationStatus.PENDING,
            status: Status.ACTIVE,
          },
          data: {
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: reviewedAt,
            rejectionReason: null,
          },
        };
        const updateResult = await tx.brandPayoutAccount.updateMany(approveUpdatePayload);

        if (updateResult.count === 0) {
          throw new Error('KYC_NOT_PENDING');
        }

        const findVerifiedPrimaryQuery = {
          where: {
            walletId: targetKyc.walletId,
            status: Status.ACTIVE,
            verificationStatus: VerificationStatus.VERIFIED,
            isPrimary: true,
            id: { not: targetKyc.id },
          },
          select: { id: true },
        };
        const existingVerifiedPrimary = await tx.brandPayoutAccount.findFirst(
          findVerifiedPrimaryQuery,
        );

        if (!existingVerifiedPrimary) {
          const clearOtherPrimaryPayload = {
            where: {
              walletId: targetKyc.walletId,
              status: Status.ACTIVE,
              id: { not: targetKyc.id },
              isPrimary: true,
            },
            data: {
              isPrimary: false,
            },
          };
          await tx.brandPayoutAccount.updateMany(clearOtherPrimaryPayload);

          const promoteApprovedPayload = {
            where: { id: targetKyc.id },
            data: { isPrimary: true },
          };
          await tx.brandPayoutAccount.update(promoteApprovedPayload);
        } else {
          // Enforce <= 1 primary inside the transaction without trusting pre-tx targetKyc.isPrimary
          const demoteDuplicatePrimaryPayload = {
            where: {
              id: targetKyc.id,
              status: Status.ACTIVE,
              isPrimary: true,
            },
            data: { isPrimary: false },
          };
          await tx.brandPayoutAccount.updateMany(demoteDuplicatePrimaryPayload);
        }
      });
    } else {
      await prisma.$transaction(async (tx) => {
        const rejectUpdatePayload = {
          where: {
            id: targetKyc.id,
            verificationStatus: VerificationStatus.PENDING,
            status: Status.ACTIVE,
          },
          data: {
            verificationStatus: VerificationStatus.REJECTED,
            rejectionReason: input.rejectionReason ?? null,
            verifiedAt: null,
            isPrimary: false,
          },
        };
        const updateResult = await tx.brandPayoutAccount.updateMany(rejectUpdatePayload);

        if (updateResult.count === 0) {
          throw new Error('KYC_NOT_PENDING');
        }

        // Determine remaining primary status strictly inside tx to prevent concurrent primary-switch races
        const findRemainingPrimaryQuery = {
          where: {
            walletId: targetKyc.walletId,
            status: Status.ACTIVE,
            isPrimary: true,
            id: { not: targetKyc.id },
          },
          select: { id: true },
        };
        const remainingPrimaryAccount = await tx.brandPayoutAccount.findFirst(
          findRemainingPrimaryQuery,
        );

        if (!remainingPrimaryAccount) {
          const findFallbackVerifiedQuery = {
            where: {
              walletId: targetKyc.walletId,
              status: Status.ACTIVE,
              verificationStatus: VerificationStatus.VERIFIED,
              id: { not: targetKyc.id },
            },
            orderBy: [
              { verifiedAt: 'desc' as const },
              { createdAt: 'desc' as const },
            ],
            select: { id: true },
          };
          const fallbackVerifiedAccount = await tx.brandPayoutAccount.findFirst(
            findFallbackVerifiedQuery,
          );

          if (fallbackVerifiedAccount) {
            const promoteFallbackPayload = {
              where: { id: fallbackVerifiedAccount.id },
              data: { isPrimary: true },
            };
            await tx.brandPayoutAccount.update(promoteFallbackPayload);
          }
        }
      });
    }

    const updatedKycQuery = {
      where: { id: targetKyc.id, status: Status.ACTIVE },
      select: ADMIN_KYC_SELECT,
    };
    const updatedKyc = await prisma.brandPayoutAccount.findFirst(updatedKycQuery);

    if (!updatedKyc) {
      SendError(res, ADMIN_MESSAGES.KYC_NOT_FOUND, 404);
      return;
    }

    const result = MapAdminKycToDto(updatedKyc);
    const successMessage =
      input.decision === KYC_REVIEW_ACTION.APPROVE
        ? ADMIN_MESSAGES.KYC_APPROVE_SUCCESS
        : ADMIN_MESSAGES.KYC_REJECT_SUCCESS;

    if (targetKyc.wallet?.accountId) {
      if (input.decision === KYC_REVIEW_ACTION.APPROVE) {
        void NotifyKycApproved({
          creatorAccountId: targetKyc.wallet.accountId,
          role: result.user.role,
        });
      } else {
        void NotifyKycRejected({
          creatorAccountId: targetKyc.wallet.accountId,
          rejectionReason: input.rejectionReason ?? 'Dokumen belum memenuhi kriteria.',
          role: result.user.role,
        });
      }
    }

    SendSuccess(res, result, successMessage);
  } catch (err) {
    if (err instanceof Error && err.message === 'KYC_NOT_PENDING') {
      SendError(res, ADMIN_MESSAGES.KYC_NOT_PENDING, 409);
      return;
    }
    next(err);
  }
}

/**
 * Retrieves the comprehensive operational admin dashboard summary.
 * Aggregates all 5 actionable review queues (Moderation, Settlement, Top Up, Withdraw, KYC),
 * platform-wide financial & ecosystem health metrics (Locked Campaign Budgets, User Wallets,
 * Paid Rewards, Views, User counts), and oldest-first triage preview lists in a single roundtrip.
 *
 * @param req - Express request object containing authenticated admin session.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetAdminDashboardSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    if (account.role !== Role.ADMIN) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
      return;
    }

    const adminQuery = {
      where: {
        accountId: account.sub,
        status: Status.ACTIVE,
      },
      include: {
        account: {
          select: {
            email: true,
            status: true,
          },
        },
      },
    };
    const admin = await prisma.admin.findFirst(adminQuery);

    if (!admin || admin.account.status !== Status.ACTIVE) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 404);
      return;
    }

    // 1. Queue 1: Campaign Moderation counts
    const campaignInReviewCountQuery: Prisma.CampaignCountArgs = {
      where: {
        campaignStatus: CampaignStatus.IN_REVIEW,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
    };
    const campaignInReviewCountPromise = prisma.campaign.count(campaignInReviewCountQuery);

    const campaignManualPaymentCountQuery: Prisma.CampaignCountArgs = {
      where: {
        campaignStatus: CampaignStatus.IN_REVIEW,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
        payments: {
          some: {
            paymentStatus: PaymentStatus.SUBMITTED,
            status: Status.ACTIVE,
          },
        },
      },
    };
    const campaignManualPaymentCountPromise = prisma.campaign.count(campaignManualPaymentCountQuery);

    const campaignRevisionCountQuery: Prisma.CampaignCountArgs = {
      where: {
        campaignStatus: CampaignStatus.REVISION,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
    };
    const campaignRevisionCountPromise = prisma.campaign.count(campaignRevisionCountQuery);

    // 2. Queue 2: Settlement Campaigns
    const settlementCampaignsQuery = {
      where: {
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
        campaignStatus: {
          in: [CampaignStatus.ACTIVE, CampaignStatus.FINISHED],
        },
      },
      orderBy: { createdAt: 'asc' as const },
      select: {
        id: true,
        title: true,
        campaignCategory: true,
        campaignType: true,
        campaignStatus: true,
        thumbnailUrl: true,
        rewardModel: true,
        ratePerVideo: true,
        cpm: true,
        minViews: true,
        maxViews: true,
        budget: true,
        endDate: true,
        createdAt: true,
        payments: {
          where: { status: Status.ACTIVE },
          orderBy: { createdAt: 'desc' as const },
          take: 1,
          select: {
            paymentStatus: true,
          },
        },
        brand: {
          select: {
            id: true,
            companyName: true,
            logoUrl: true,
          },
        },
        submissions: {
          where: {
            status: Status.ACTIVE,
          },
          orderBy: [
            { submittedAt: 'asc' as const },
            { createdAt: 'asc' as const },
          ],
          select: {
            id: true,
            creatorId: true,
            submissionStatus: true,
            verifiedViews: true,
            earnings: true,
          },
        },
      },
    };
    const settlementCampaignsPromise = prisma.campaign.findMany(settlementCampaignsQuery);

    // 3. Queue 3: Top Ups
    const topUpsSubmittedCountQuery = {
      where: {
        status: PaymentStatus.SUBMITTED,
        recordStatus: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            brand: { status: Status.ACTIVE },
          },
        },
      },
    };
    const topUpsSubmittedCountPromise = prisma.topUpRequest.count(topUpsSubmittedCountQuery);

    const topUpsSubmittedSumQuery: Prisma.TopUpRequestAggregateArgs = {
      where: {
        status: PaymentStatus.SUBMITTED,
        recordStatus: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            brand: { status: Status.ACTIVE },
          },
        },
      },
      _sum: {
        totalPayable: true,
      },
    };
    const topUpsSubmittedSumPromise = prisma.topUpRequest.aggregate(topUpsSubmittedSumQuery);

    const topUpsPendingCountQuery = {
      where: {
        status: PaymentStatus.PENDING,
        recordStatus: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            brand: { status: Status.ACTIVE },
          },
        },
      },
    };
    const topUpsPendingCountPromise = prisma.topUpRequest.count(topUpsPendingCountQuery);

    // 4. Queue 4: Withdrawals
    const withdrawalsPendingCountQuery = {
      where: {
        payoutStatus: PayoutStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
    };
    const withdrawalsPendingCountPromise = prisma.payoutRequest.count(withdrawalsPendingCountQuery);

    const withdrawalsPendingSumQuery: Prisma.PayoutRequestAggregateArgs = {
      where: {
        payoutStatus: PayoutStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
      _sum: {
        amount: true,
      },
    };
    const withdrawalsPendingSumPromise = prisma.payoutRequest.aggregate(withdrawalsPendingSumQuery);

    const withdrawalsCancellationCountQuery = {
      where: {
        payoutStatus: PayoutStatus.PENDING,
        status: Status.ACTIVE,
        cancellationRequestedAt: { not: null },
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
    };
    const withdrawalsCancellationCountPromise = prisma.payoutRequest.count(withdrawalsCancellationCountQuery);

    // 5. Queue 5: KYC Verification
    const kycPendingCountQuery = {
      where: {
        verificationStatus: VerificationStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
    };
    const kycPendingCountPromise = prisma.brandPayoutAccount.count(kycPendingCountQuery);

    const kycPendingCreatorCountQuery = {
      where: {
        verificationStatus: VerificationStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            role: Role.CREATOR,
          },
        },
      },
    };
    const kycPendingCreatorCountPromise = prisma.brandPayoutAccount.count(kycPendingCreatorCountQuery);

    const kycPendingBrandCountQuery = {
      where: {
        verificationStatus: VerificationStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            role: Role.BRAND,
          },
        },
      },
    };
    const kycPendingBrandCountPromise = prisma.brandPayoutAccount.count(kycPendingBrandCountQuery);

    // 6. Financial & Ecosystem Metrics
    const activeCampaignsCountQuery = {
      where: {
        campaignStatus: CampaignStatus.ACTIVE,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
    };
    const activeCampaignsCountPromise = prisma.campaign.count(activeCampaignsCountQuery);

    const activeCampaignsBudgetQuery: Prisma.CampaignAggregateArgs = {
      where: {
        campaignStatus: CampaignStatus.ACTIVE,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
      _sum: {
        budget: true,
      },
    };
    const activeCampaignsBudgetPromise = prisma.campaign.aggregate(activeCampaignsBudgetQuery);

    const finishedCampaignsCountQuery = {
      where: {
        campaignStatus: CampaignStatus.FINISHED,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
    };
    const finishedCampaignsCountPromise = prisma.campaign.count(finishedCampaignsCountQuery);

    const userWalletsQuery = {
      where: {
        status: Status.ACTIVE,
        account: {
          status: Status.ACTIVE,
          role: {
            in: [Role.BRAND, Role.CREATOR],
          },
        },
      },
      select: {
        balance: true,
        account: {
          select: {
            role: true,
          },
        },
      },
    };
    const userWalletsPromise = prisma.wallet.findMany(userWalletsQuery);

    const totalCreatorRewardsPaidQuery: Prisma.WalletTransactionAggregateArgs = {
      where: {
        type: WalletTransactionType.CAMPAIGN_EARNING,
        status: Status.ACTIVE,
      },
      _sum: {
        amount: true,
      },
    };
    const totalCreatorRewardsPaidPromise = prisma.walletTransaction.aggregate(totalCreatorRewardsPaidQuery);

    const totalApprovedWithdrawalsAmountQuery: Prisma.PayoutRequestAggregateArgs = {
      where: {
        payoutStatus: PayoutStatus.APPROVED,
        status: Status.ACTIVE,
      },
      _sum: {
        amount: true,
      },
    };
    const totalApprovedWithdrawalsAmountPromise = prisma.payoutRequest.aggregate(totalApprovedWithdrawalsAmountQuery);

    const totalApprovedTopUpsAmountQuery: Prisma.TopUpRequestAggregateArgs = {
      where: {
        status: PaymentStatus.APPROVED,
        recordStatus: Status.ACTIVE,
      },
      _sum: {
        totalPayable: true,
      },
    };
    const totalApprovedTopUpsAmountPromise = prisma.topUpRequest.aggregate(totalApprovedTopUpsAmountQuery);

    const totalVerifiedViewsQuery: Prisma.SubmissionAggregateArgs = {
      where: {
        status: Status.ACTIVE,
        submissionStatus: {
          in: [SubmissionStatus.APPROVED, SubmissionStatus.VERIFIED],
        },
        campaign: {
          status: Status.ACTIVE,
        },
      },
      _sum: {
        verifiedViews: true,
      },
    };
    const totalVerifiedViewsPromise = prisma.submission.aggregate(totalVerifiedViewsQuery);

    const totalCreatorsCountQuery = {
      where: {
        status: Status.ACTIVE,
        account: { status: Status.ACTIVE },
      },
    };
    const totalCreatorsCountPromise = prisma.creator.count(totalCreatorsCountQuery);

    const totalBrandsCountQuery = {
      where: {
        status: Status.ACTIVE,
        account: { status: Status.ACTIVE },
      },
    };
    const totalBrandsCountPromise = prisma.brand.count(totalBrandsCountQuery);

    const verifiedTikTokCreatorsCountQuery = {
      where: {
        platform: Platform.TIKTOK,
        isVerified: true,
        status: Status.ACTIVE,
        creator: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
    };
    const verifiedTikTokCreatorsCountPromise = prisma.creatorSocialAccount.count(verifiedTikTokCreatorsCountQuery);

    // 7. Triage Preview Items
    const pendingWithdrawalsQuery = {
      where: {
        payoutStatus: PayoutStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
      select: ADMIN_WITHDRAWAL_SELECT,
      orderBy: [
        { createdAt: 'asc' as const },
      ],
      take: 20,
    };
    const pendingWithdrawalsPromise = prisma.payoutRequest.findMany(pendingWithdrawalsQuery);

    const previewTopUpsQuery = {
      where: {
        status: PaymentStatus.SUBMITTED,
        recordStatus: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: {
            status: Status.ACTIVE,
            brand: { status: Status.ACTIVE },
          },
        },
      },
      select: ADMIN_TOPUP_SELECT,
      orderBy: {
        createdAt: 'asc' as const,
      },
      take: DASHBOARD_PREVIEW_LIMIT,
    };
    const previewTopUpsPromise = prisma.topUpRequest.findMany(previewTopUpsQuery);

    const previewKycQuery = {
      where: {
        verificationStatus: VerificationStatus.PENDING,
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
      select: ADMIN_KYC_SELECT,
      orderBy: {
        createdAt: 'asc' as const,
      },
      take: DASHBOARD_PREVIEW_LIMIT,
    };
    const previewKycPromise = prisma.brandPayoutAccount.findMany(previewKycQuery);

    const moderationCampaignsPreviewQuery = {
      where: {
        campaignStatus: CampaignStatus.IN_REVIEW,
        status: Status.ACTIVE,
        brand: { status: Status.ACTIVE },
      },
      select: {
        id: true,
        title: true,
        budget: true,
        campaignStatus: true,
        payments: {
          where: { status: Status.ACTIVE },
          orderBy: { createdAt: 'desc' as const },
          take: 1,
          select: {
            paymentStatus: true,
          },
        },
        createdAt: true,
        brand: {
          select: {
            companyName: true,
            logoUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc' as const,
      },
      take: DASHBOARD_PREVIEW_LIMIT,
    };
    const moderationCampaignsPreviewPromise = prisma.campaign.findMany(moderationCampaignsPreviewQuery);

    const recentTransactionsQuery = {
      where: {
        status: Status.ACTIVE,
        wallet: {
          status: Status.ACTIVE,
          account: { status: Status.ACTIVE },
        },
      },
      select: {
        id: true,
        referenceCode: true,
        type: true,
        amount: true,
        createdAt: true,
        transactionDate: true,
        wallet: {
          select: {
            account: {
              select: {
                role: true,
                brand: { select: { companyName: true } },
                creator: { select: { fullName: true } },
              },
            },
          },
        },
      },
      orderBy: {
        transactionDate: 'desc' as const,
      },
      take: DASHBOARD_PREVIEW_LIMIT,
    };
    const recentTransactionsPromise = prisma.walletTransaction.findMany(recentTransactionsQuery);

    const [
      [
        campaignInReviewCount,
        campaignManualPaymentCount,
        campaignRevisionCount,
        settlementCampaigns,
        topUpsSubmittedCount,
        topUpsSubmittedSum,
        topUpsPendingCount,
        withdrawalsPendingCount,
        withdrawalsPendingSum,
        withdrawalsCancellationCount,
        kycPendingCount,
        kycPendingCreatorCount,
        kycPendingBrandCount,
        activeCampaignsBudget,
        activeCampaignsCount,
        finishedCampaignsCount,
        userWallets,
        totalCreatorRewardsPaid,
        totalApprovedWithdrawalsAmount,
        totalApprovedTopUpsAmount,
        totalVerifiedViews,
        totalCreatorsCount,
        totalBrandsCount,
        verifiedTikTokCreatorsCount,
      ],
      [
        rawPendingWithdrawals,
        rawSubmittedTopUps,
        rawPendingKyc,
        rawModerationCampaigns,
        rawRecentTransactions,
      ],
    ] = await Promise.all([
      Promise.all([
        campaignInReviewCountPromise,
        campaignManualPaymentCountPromise,
        campaignRevisionCountPromise,
        settlementCampaignsPromise,
        topUpsSubmittedCountPromise,
        topUpsSubmittedSumPromise,
        topUpsPendingCountPromise,
        withdrawalsPendingCountPromise,
        withdrawalsPendingSumPromise,
        withdrawalsCancellationCountPromise,
        kycPendingCountPromise,
        kycPendingCreatorCountPromise,
        kycPendingBrandCountPromise,
        activeCampaignsBudgetPromise,
        activeCampaignsCountPromise,
        finishedCampaignsCountPromise,
        userWalletsPromise,
        totalCreatorRewardsPaidPromise,
        totalApprovedWithdrawalsAmountPromise,
        totalApprovedTopUpsAmountPromise,
        totalVerifiedViewsPromise,
        totalCreatorsCountPromise,
        totalBrandsCountPromise,
        verifiedTikTokCreatorsCountPromise,
      ] as const),
      Promise.all([
        pendingWithdrawalsPromise,
        previewTopUpsPromise,
        previewKycPromise,
        moderationCampaignsPreviewPromise,
        recentTransactionsPromise,
      ] as const),
    ]);

    // Compute Settlement queue counts and candidate campaigns
    const now = new Date();
    let settlementNeedSettlementCount = 0;
    let settlementBudgetFullCount = 0;
    let settlementExpiredCount = 0;
    let unsettledBudgetTotal = 0;

    const actionableSettlementCampaigns: AdminDashboardCampaignActionItemDto[] = [];

    for (const campaign of settlementCampaigns) {
      const budget = Number(campaign.budget ?? 0);

      const approvedSubs = campaign.submissions.filter(
        (sub) => sub.submissionStatus === SubmissionStatus.APPROVED,
      );
      const verifiedSubs = campaign.submissions.filter(
        (sub) => sub.submissionStatus === SubmissionStatus.VERIFIED,
      );

      const fifoInputs: FifoSubmissionAllocationInput[] = approvedSubs.map((sub) => ({
        id: sub.id,
        creatorId: sub.creatorId,
        verifiedViews: sub.verifiedViews,
        currentEarnings: Number(sub.earnings ?? 0),
      }));

      const fifoSummary = ComputeCampaignRewardAllocations(campaign, fifoInputs);

      const verifiedEarnings = verifiedSubs.reduce(
        (sum, sub) => sum + Math.floor(Number(sub.earnings ?? 0)),
        0,
      );

      const allocatedEarnings =
        campaign.campaignStatus === CampaignStatus.FINISHED
          ? verifiedEarnings
          : fifoSummary.totalAllocated;

      const freezeReason = DetermineCampaignFreezeReason(
        campaign.campaignStatus,
        budget,
        allocatedEarnings,
        campaign.endDate,
        now,
      );

      const isBudgetFull = freezeReason === FREEZE_REASON.BUDGET_FULL;
      const isExpired = freezeReason === FREEZE_REASON.EXPIRED;
      const needsSettlement = isBudgetFull || isExpired;

      if (isBudgetFull) {
        settlementBudgetFullCount += 1;
      }
      if (isExpired) {
        settlementExpiredCount += 1;
      }
      if (needsSettlement) {
        settlementNeedSettlementCount += 1;
        unsettledBudgetTotal += budget;
      }

      if (needsSettlement) {
        const tagLabel = isBudgetFull
          ? 'Kuota Penuh · Siap Settlement'
          : isExpired
            ? 'Periode Berakhir · Siap Settlement'
            : 'Submisi Disetujui · Siap Audit';

        const latestPayment = campaign.payments?.[0];
        actionableSettlementCampaigns.push({
          id: campaign.id,
          title: campaign.title ?? 'Kampanye Tanpa Judul',
          brandName: campaign.brand.companyName ?? 'Brand',
          brandLogoUrl: campaign.brand.logoUrl,
          budget,
          campaignStatus: campaign.campaignStatus,
          freezeReason,
          paymentStatus: latestPayment?.paymentStatus ?? PaymentStatus.APPROVED,
          actionType: 'SETTLEMENT',
          tagLabel,
          createdAt: campaign.createdAt,
        });
      }
    }

    // Moderation campaign preview items
    const moderationActionItems: AdminDashboardCampaignActionItemDto[] = rawModerationCampaigns.map(
      (c) => {
        const latestPayment = c.payments?.[0];
        const isManualTransfer = latestPayment?.paymentStatus === PaymentStatus.SUBMITTED;
        const tagLabel = isManualTransfer
          ? 'Perlu Moderasi (Transfer Manual)'
          : 'Perlu Moderasi (Saldo Dompet)';

        return {
          id: c.id,
          title: c.title ?? 'Kampanye Tanpa Judul',
          brandName: c.brand.companyName ?? 'Brand',
          brandLogoUrl: c.brand.logoUrl,
          budget: Number(c.budget ?? 0),
          campaignStatus: c.campaignStatus,
          freezeReason: FREEZE_REASON.ACTIVE_RUNNING,
          paymentStatus: latestPayment?.paymentStatus ?? PaymentStatus.PENDING,
          actionType: 'MODERATION',
          tagLabel,
          createdAt: c.createdAt,
        };
      },
    );

    // Combine actionable campaigns: settlement campaigns + moderation campaigns, sorted oldest first (FIFO) and capped at DASHBOARD_PREVIEW_LIMIT
    const combinedActionableCampaigns = [
      ...actionableSettlementCampaigns,
      ...moderationActionItems,
    ]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(0, DASHBOARD_PREVIEW_LIMIT);

    // Sort pending withdrawals: cancellationRequestedAt != null first, then oldest createdAt
    const sortedPendingWithdrawals: AdminDashboardWithdrawalActionItemDto[] = [
      ...rawPendingWithdrawals,
    ]
      .sort((a, b) => {
        const aHasCancel = a.cancellationRequestedAt != null ? 1 : 0;
        const bHasCancel = b.cancellationRequestedAt != null ? 1 : 0;
        if (aHasCancel !== bHasCancel) {
          return bHasCancel - aHasCancel;
        }
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      })
      .slice(0, DASHBOARD_PREVIEW_LIMIT)
      .map((w) => {
        const account = w.wallet.account;
        const isBrand = account.role === Role.BRAND;
        const userName = isBrand
          ? (account.brand?.companyName || 'Brand')
          : (account.creator?.fullName || 'Kreator');
        const userAvatarUrl = isBrand
          ? (account.brand?.logoUrl ?? null)
          : (account.creator?.avatarUrl ?? null);

        return {
          id: w.id,
          referenceCode: w.referenceCode,
          userName,
          userRole: account.role,
          userAvatarUrl,
          bankName: w.accountProvider,
          accountNumber: w.accountNumber,
          amount: Number(w.amount),
          cancellationRequestedAt: w.cancellationRequestedAt,
          createdAt: w.createdAt,
        };
      });

    // Top-up action items
    const topUpActionItems: AdminDashboardTopUpActionItemDto[] = rawSubmittedTopUps.map((t) => ({
      id: t.id,
      referenceCode: t.referenceCode,
      brandName: t.wallet.account.brand?.companyName ?? 'Brand',
      brandLogoUrl: t.wallet.account.brand?.logoUrl ?? null,
      senderBank: t.senderBank,
      senderAccountName: t.senderAccountName,
      totalPayable: Number(t.totalPayable),
      amount: Number(t.amount),
      createdAt: t.createdAt,
    }));

    // KYC action items
    const kycActionItems: AdminDashboardKycActionItemDto[] = rawPendingKyc.map((k) => {
      const account = k.wallet.account;
      const isBrand = account.role === Role.BRAND;
      const userName = isBrand
        ? (account.brand?.companyName || 'Brand')
        : (account.creator?.fullName || 'Kreator');
      const userAvatarUrl = isBrand
        ? (account.brand?.logoUrl ?? null)
        : (account.creator?.avatarUrl ?? null);

      const isHolderNameMismatch = CheckHolderNameMismatch(k.accountHolderName, userName);

      return {
        id: k.id,
        userName,
        userRole: account.role,
        userAvatarUrl,
        accountType: k.accountType,
        provider: k.provider,
        accountNumber: k.accountNumber,
        accountHolderName: k.accountHolderName,
        isHolderNameMismatch,
        createdAt: k.createdAt,
      };
    });

    // Recent transactions
    const transactionActionItems: AdminDashboardTransactionActionItemDto[] = rawRecentTransactions.map(
      (tx) => {
        const account = tx.wallet.account;
        const isBrand = account.role === Role.BRAND;
        const userName = isBrand
          ? (account.brand?.companyName || 'Brand')
          : (account.creator?.fullName || 'Kreator');

        return {
          id: tx.id,
          referenceCode: tx.referenceCode,
          type: tx.type,
          amount: Number(tx.amount),
          userName,
          userRole: account.role,
          createdAt: tx.createdAt,
          transactionDate: tx.transactionDate,
        };
      },
    );

    // Calculate wallet balances (Brand vs Creator)
    let brandWalletBalance = 0;
    let creatorWalletBalance = 0;
    for (const w of userWallets) {
      const bal = Number(w.balance);
      if (w.account.role === Role.BRAND) {
        brandWalletBalance += bal;
      } else if (w.account.role === Role.CREATOR) {
        creatorWalletBalance += bal;
      }
    }
    const totalUserWalletBalance = brandWalletBalance + creatorWalletBalance;

    // Total actionable tasks count across all 5 queues
    const totalActionableCount =
      campaignInReviewCount +
      settlementNeedSettlementCount +
      topUpsSubmittedCount +
      withdrawalsPendingCount +
      kycPendingCount;

    const summary: AdminDashboardSummaryDto = {
      admin: {
        id: admin.id,
        accountId: admin.accountId,
        name: admin.fullName,
        email: admin.account.email,
      },
      queues: {
        totalActionableCount,
        campaigns: {
          inReviewCount: campaignInReviewCount,
          manualPaymentSubmittedCount: campaignManualPaymentCount,
          revisionCount: campaignRevisionCount,
        },
        settlements: {
          needSettlementCount: settlementNeedSettlementCount,
          budgetFullCount: settlementBudgetFullCount,
          expiredCount: settlementExpiredCount,
          unsettledBudgetTotal,
        },
        topUps: {
          submittedCount: topUpsSubmittedCount,
          submittedTotalPayable: Number(topUpsSubmittedSum._sum?.totalPayable ?? 0),
          pendingUploadCount: topUpsPendingCount,
        },
        withdrawals: {
          pendingCount: withdrawalsPendingCount,
          pendingTotalAmount: Number(withdrawalsPendingSum._sum?.amount ?? 0),
          cancellationRequestedCount: withdrawalsCancellationCount,
        },
        kyc: {
          pendingCount: kycPendingCount,
          pendingCreatorCount: kycPendingCreatorCount,
          pendingBrandCount: kycPendingBrandCount,
        },
      },
      metrics: {
        lockedCampaignBudget: Number(activeCampaignsBudget._sum?.budget ?? 0),
        activeCampaignsCount,
        finishedCampaignsCount,
        totalUserWalletBalance,
        brandWalletBalance,
        creatorWalletBalance,
        totalCreatorRewardsPaid: Number(totalCreatorRewardsPaid._sum?.amount ?? 0),
        totalApprovedWithdrawalsAmount: Number(totalApprovedWithdrawalsAmount._sum?.amount ?? 0),
        totalApprovedTopUpsAmount: Number(totalApprovedTopUpsAmount._sum?.totalPayable ?? 0),
        totalVerifiedViews: totalVerifiedViews._sum?.verifiedViews ?? 0,
        totalCreatorsCount,
        totalBrandsCount,
        verifiedTikTokCreatorsCount,
      },
      actionItems: {
        pendingWithdrawals: sortedPendingWithdrawals,
        submittedTopUps: topUpActionItems,
        pendingKycRequests: kycActionItems,
        actionableCampaigns: combinedActionableCampaigns,
        recentTransactions: transactionActionItems,
      },
    };

    SendSuccess(res, summary, ADMIN_MESSAGES.GET_ADMIN_DASHBOARD_SUCCESS);
  } catch (err) {
    next(err);
  }
}

const ADMIN_PROFILE_SELECT = {
  id: true,
  accountId: true,
  fullName: true,
  createdAt: true,
  updatedAt: true,
  account: {
    select: {
      email: true,
      role: true,
      isEmailVerified: true,
    },
  },
} satisfies Prisma.AdminSelect;

/**
 * Validates that the incoming request is authenticated with the ADMIN role from JWT claims.
 * Writes a 401 or 403 fast-fail error response directly when validation fails.
 *
 * @param req - Express request carrying optional decoded JWT account claims.
 * @param res - Express response object.
 * @returns Authenticated JWT account payload, or null after sending an error response.
 */
function ExtractAdminAccountClaims(req: Request, res: Response): NonNullable<Request['account']> | null {
  const account = req.account;
  if (!account) {
    SendError(res, ADMIN_MESSAGES.AUTH_REQUIRED, 401);
    return null;
  }

  if (account.role !== Role.ADMIN) {
    SendError(res, ADMIN_MESSAGES.ADMIN_ONLY, 403);
    return null;
  }

  return account;
}

/**
 * Builds the soft-delete-safe Prisma filter matching an active admin linked to an active account.
 *
 * @param accountId - Authenticated account UUID from JWT claims.
 * @returns Prisma Admin where condition filtering both Admin and Account to ACTIVE status.
 */
function BuildActiveAdminWhere(accountId: string): Prisma.AdminWhereInput {
  const whereClause: Prisma.AdminWhereInput = {
    accountId,
    status: Status.ACTIVE,
    account: {
      status: Status.ACTIVE,
    },
  };
  return whereClause;
}

/**
 * Maps an active Prisma Admin record with joined account identity into an AdminProfileDto.
 *
 * @param adminRecord - Active Admin record selected with `ADMIN_PROFILE_SELECT`.
 * @returns Serializable administrator profile DTO.
 */
function MapAdminProfileToDto(adminRecord: {
  id: string;
  accountId: string;
  fullName: string;
  createdAt: Date;
  updatedAt: Date;
  account: {
    email: string;
    role: Role;
    isEmailVerified: boolean;
  };
}): AdminProfileDto {
  const profileDto: AdminProfileDto = {
    id: adminRecord.id,
    accountId: adminRecord.accountId,
    fullName: adminRecord.fullName,
    email: adminRecord.account.email,
    role: adminRecord.account.role,
    isEmailVerified: adminRecord.account.isEmailVerified,
    createdAt: adminRecord.createdAt.toISOString(),
    updatedAt: adminRecord.updatedAt.toISOString(),
  };
  return profileDto;
}

/**
 * Retrieves the currently authenticated administrator's profile (`GET /admin/profile`).
 *
 * @param req - Express request carrying authenticated JWT claims.
 * @param res - Express response returning `{ status, data: AdminProfileDto, message }`.
 * @param next - Express error middleware continuation callback.
 * @returns Promise resolving after sending the HTTP response.
 */
export async function GetAdminProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const account = ExtractAdminAccountClaims(req, res);
    if (!account) {
      return;
    }

    const activeWhere = BuildActiveAdminWhere(account.sub);
    const adminProfileQuery = {
      where: activeWhere,
      select: ADMIN_PROFILE_SELECT,
    } satisfies Prisma.AdminFindFirstArgs;

    const adminRecord = await prisma.admin.findFirst(adminProfileQuery);
    if (!adminRecord) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 404);
      return;
    }

    const profileDto = MapAdminProfileToDto(adminRecord);
    SendSuccess(res, profileDto, ADMIN_MESSAGES.PROFILE_FETCHED);
  } catch (err) {
    next(err);
  }
}

/**
 * Updates the currently authenticated administrator's full name (`PATCH /admin/profile`).
 *
 * @param req - Express request carrying `{ fullName }` in the body.
 * @param res - Express response returning the updated `AdminProfileDto`.
 * @param next - Express error middleware continuation callback.
 * @returns Promise resolving after updating the database record and sending the response.
 */
export async function UpdateAdminProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const account = ExtractAdminAccountClaims(req, res);
    if (!account) {
      return;
    }

    const activeWhere = BuildActiveAdminWhere(account.sub);
    const existingQuery = {
      where: activeWhere,
      select: { id: true },
    } satisfies Prisma.AdminFindFirstArgs;

    const existingAdmin = await prisma.admin.findFirst(existingQuery);
    if (!existingAdmin) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 404);
      return;
    }

    const parsedBody = UpdateAdminProfileSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      const firstIssue = parsedBody.error.issues[0];
      const message = firstIssue ? firstIssue.message : ADMIN_MESSAGES.INVALID_PAYLOAD;
      SendError(res, message, 400);
      return;
    }

    const updateData: Prisma.AdminUpdateInput = {
      fullName: parsedBody.data.fullName,
    };
    const updateQuery = {
      where: { id: existingAdmin.id },
      data: updateData,
      select: ADMIN_PROFILE_SELECT,
    } satisfies Prisma.AdminUpdateArgs;

    const updatedAdmin = await prisma.admin.update(updateQuery);
    const profileDto = MapAdminProfileToDto(updatedAdmin);
    SendSuccess(res, profileDto, ADMIN_MESSAGES.PROFILE_UPDATED);
  } catch (err) {
    next(err);
  }
}

/**
 * Changes the password of the currently authenticated administrator (`PATCH /admin/profile/password`).
 * Verifies the current password with bcrypt before hashing and saving the new password.
 *
 * @param req - Express request carrying `{ currentPassword, newPassword, confirmPassword }`.
 * @param res - Express response returning `{ updated: true }` upon completion.
 * @param next - Express error middleware continuation callback.
 * @returns Promise resolving after updating `Account.passwordHash` and sending the response.
 */
export async function ChangeAdminPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const account = ExtractAdminAccountClaims(req, res);
    if (!account) {
      return;
    }

    const activeWhere = BuildActiveAdminWhere(account.sub);
    const adminLookupQuery = {
      where: activeWhere,
      select: {
        id: true,
        accountId: true,
        account: {
          select: {
            id: true,
            passwordHash: true,
          },
        },
      },
    } satisfies Prisma.AdminFindFirstArgs;

    const adminRecord = await prisma.admin.findFirst(adminLookupQuery);
    if (!adminRecord) {
      SendError(res, ADMIN_MESSAGES.ADMIN_ACCOUNT_NOT_FOUND, 404);
      return;
    }

    const parsedBody = ChangeAdminPasswordSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      const firstIssue = parsedBody.error.issues[0];
      const message = firstIssue ? firstIssue.message : ADMIN_MESSAGES.INVALID_PAYLOAD;
      SendError(res, message, 400);
      return;
    }

    const { currentPassword, newPassword } = parsedBody.data;
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, adminRecord.account.passwordHash);
    if (!isCurrentPasswordValid) {
      SendError(res, ADMIN_MESSAGES.CURRENT_PASSWORD_INCORRECT, 400);
      return;
    }

    const nextPasswordHash = await bcrypt.hash(newPassword, ADMIN_PASSWORD_SALT_ROUNDS);
    // Bumping the session version revokes every session issued before the change, including a stolen one.
    const accountUpdateData: Prisma.AccountUpdateInput = {
      passwordHash: nextPasswordHash,
      sessionVersion: { increment: 1 },
    };

    const updatedAccount = await prisma.account.update({
      where: { id: adminRecord.account.id },
      data: accountUpdateData,
      select: { id: true, role: true, sessionVersion: true },
    });

    // Re-issue this session at the new version so the admin stays signed in while older sessions end.
    const jwtSecret = process.env.JWT_SECRET;
    if (jwtSecret) {
      const refreshedToken = SignSessionToken(updatedAccount, jwtSecret);
      const cookieOptions = GetAuthCookieOptions();
      res.cookie(AUTH_COOKIE_NAME, refreshedToken, cookieOptions);
    }

    const responsePayload = { updated: true };
    SendSuccess(res, responsePayload, ADMIN_MESSAGES.PASSWORD_CHANGED);
  } catch (err) {
    next(err);
  }
}




