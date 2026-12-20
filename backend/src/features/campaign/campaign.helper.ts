import type { Request } from 'express';
import { Prisma } from '../../generated/prisma/client.js';
import { CampaignStatus, PaymentStatus, RewardModel, Role, Status, WalletTransactionType } from '../../generated/prisma/enums.js';
import {
  ESCROW_ALLOCATED_SUBMISSION_STATUSES,
  SLOT_RESERVING_SUBMISSION_STATUSES,
} from '../submission/submission.constants.js';
import type { AuthPayload } from '../../middleware/auth.middleware.js';
import {
  BuildPrivateObjectKey,
  BuildPublicObjectKey,
  DeleteObject,
  IsObjectStorageConfigured,
} from '../../services/object-storage.js';
import {
  BuildPrivateFileUrl,
  BuildPublicFileUrl,
  ExtractPublicFilePath,
  StreamImageUploadToStorage,
} from '../storage/storage.helper.js';
import {
  CAMPAIGN_MESSAGES,
  SCALAR_FIELDS,
  WALLET_PAYMENT_DESTINATION_ACCOUNT,
  WALLET_PAYMENT_DESTINATION_BANK,
} from './campaign.constants.js';
import type {
  CampaignBriefInput,
  CampaignEditInput,
  CampaignEscrowSubmissionRow,
  CampaignImageUploadOptions,
  CampaignImageUploadResult,
  CampaignMaterialsInput,
  CampaignQueryInput,
  CampaignSortOption,
  EnrichCampaignEscrowOptions,
  ExecuteBankTransferConfirmParams,
  ExecuteCampaignSubmissionParams,
  ExecuteVerifyCampaignPaymentParams,
  ExecuteWalletPaymentParams,
  PerVideoCapacity,
  PerVideoCapacitySource,
} from './campaign.types.js';

/**
 * Expected HTTP error thrown inside Prisma interactive transactions so PostgreSQL rolls back
 * partial writes cleanly before translating to a standardized API error response.
 */
export class CampaignTransactionError extends Error {
  public readonly statusCode: number;

  /**
   * Creates a typed transaction-abort error with an HTTP status code and localized message.
   *
   * @param statusCode - HTTP response status code (e.g. 400, 404, 409).
   * @param message - Localized API error message.
   */
  public constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Copies `value` into `target[key]` when it is defined, so only the fields
 * the request actually sent end up in the update payload.
 *
 * @param target - The target object being populated.
 * @param key - The property key on the target object.
 * @param value - The value to assign if not undefined.
 */
function SetField<Target, Key extends keyof Target>(
  target: Target,
  key: Key,
  value: Target[Key] | undefined,
): void {
  if (value !== undefined) {
    target[key] = value;
  }
}

/**
 * Builds the nested Prisma upsert object for the campaign brief relation.
 * When a campaign has no brief yet, all sent fields are created. When a brief
 * already exists, only the sent fields are updated.
 *
 * @param brief - The validated campaign brief input.
 * @returns The Prisma nested upsert input for the campaign brief relation.
 */
function BuildCampaignBriefUpsert(
  brief: CampaignBriefInput,
): Prisma.CampaignBriefUpsertWithoutCampaignInput {
  const createData: Prisma.CampaignBriefCreateWithoutCampaignInput = {
    purpose: brief.purpose,
    keyMessage: brief.keyMessage,
    narration: brief.narration,
    impression: brief.impression,
    callToAction: brief.callToAction,
    requiredCaption: brief.requiredCaption,
    hashtags: brief.hashtags,
    mentionTags: brief.mentionTags,
    dos: brief.dos,
    donts: brief.donts,
    guidelines: brief.guidelines,
    status: Status.ACTIVE,
  };

  const updateData: Prisma.CampaignBriefUpdateWithoutCampaignInput = {
    status: Status.ACTIVE,
  };

  for (const [key, value] of Object.entries(createData)) {
    SetField(
      updateData,
      key as keyof Prisma.CampaignBriefUpdateWithoutCampaignInput,
      value,
    );
  }

  const upsert: Prisma.CampaignBriefUpsertWithoutCampaignInput = {
    create: createData,
    update: updateData,
  };

  return upsert;
}

/**
 * Builds the nested Prisma update object for campaign materials.
 * Soft-deletes all existing active materials by marking them DELETED, then
 * creates the new replacement materials in the same atomic operation.
 *
 * @param materials - The list of campaign materials to set.
 * @returns The Prisma nested update input for the campaign materials relation.
 */
function BuildCampaignMaterialsUpdate(
  materials: CampaignMaterialsInput,
): Prisma.CampaignMaterialUpdateManyWithoutCampaignNestedInput {
  const materialsQuery: Prisma.CampaignMaterialUpdateManyWithoutCampaignNestedInput =
    {
      updateMany: {
        where: { status: Status.ACTIVE },
        data: { status: Status.DELETED },
      },
      create: materials.map((material) => ({
        type: material.type,
        name: material.name,
        url: material.url,
      })),
    };

  return materialsQuery;
}

/**
 * Builds the Prisma update object for the edit endpoint. Fields the body did
 * not send stay absent, so only the sent fields are written. Scalar attributes
 * (such as basic campaign info, CPM, views, budget, and campaign dates) are copied
 * directly. When materials is sent, the current active materials are soft deleted
 * (status DELETED) and the new list is created, all inside the same campaign
 * update so the replacement is atomic. When brief is sent, it is upserted into the
 * campaign brief relation.
 *
 * @param input - The validated edit body.
 * @returns The fields to update on the campaign.
 */
export function BuildCampaignEditFields(
  input: CampaignEditInput,
): Prisma.CampaignUpdateInput {
  const campaignQuery: Prisma.CampaignUpdateInput = {};

  for (const key of SCALAR_FIELDS) {
    SetField(campaignQuery, key, input[key]);
  }

  // An empty list is a valid way for UGC campaigns to clear every optional material
  if (input.materials !== undefined) {
    const materialsUpdate = BuildCampaignMaterialsUpdate(input.materials);
    campaignQuery.materials = materialsUpdate;
  }

  if (input.brief) {
    const briefUpsert = BuildCampaignBriefUpsert(input.brief);
    campaignQuery.brief = {
      upsert: briefUpsert,
    };
  }

  return campaignQuery;
}

/**
 * Resolves how many paid video slots a per-video campaign has.
 * Slots are budget / ratePerVideo and only exist when the budget is an exact multiple of the rate,
 * so every slot pays the full price and the escrow is never left with a partial slot.
 *
 * @param budget - Campaign budget in whole Rupiah.
 * @param ratePerVideo - Fixed price per approved video in whole Rupiah.
 * @returns The whole number of slots, or null when either amount is missing or they do not divide evenly.
 */
export function ResolvePerVideoSlotCount(budget: number, ratePerVideo: number): number | null {
  const safeBudget = Number.isFinite(budget) ? Math.round(budget) : 0;
  const safeRate = Number.isFinite(ratePerVideo) ? Math.round(ratePerVideo) : 0;

  if (safeBudget <= 0 || safeRate <= 0) {
    return null;
  }

  if (safeBudget % safeRate !== 0) {
    return null;
  }

  const slotCount = safeBudget / safeRate;
  return slotCount;
}

/**
 * Resolves the fixed price and paid slot count of a per-video campaign from its stored budget and rate.
 *
 * @param campaign - Campaign reward fields (reward model, escrowed budget, price per video).
 * @returns The rate and slot count, or null for CPM campaigns and per-video campaigns without a valid rate.
 */
export function ResolvePerVideoCapacity(campaign: PerVideoCapacitySource): PerVideoCapacity | null {
  if (campaign.rewardModel !== RewardModel.PER_VIDEO) {
    return null;
  }

  const rawRate = campaign.ratePerVideo !== null && campaign.ratePerVideo !== undefined ? Number(campaign.ratePerVideo) : 0;
  const rawBudget = campaign.budget !== null && campaign.budget !== undefined ? Number(campaign.budget) : 0;
  const ratePerVideo = Number.isFinite(rawRate) ? Math.max(0, Math.floor(rawRate)) : 0;
  const videoSlots = ResolvePerVideoSlotCount(rawBudget, ratePerVideo);

  if (ratePerVideo <= 0 || videoSlots === null) {
    return null;
  }

  const capacity: PerVideoCapacity = { ratePerVideo, videoSlots };
  return capacity;
}

/**
 * Builds the fields to clear when a draft switches reward model, so values that only make sense
 * for the previous model (CPM rate and view thresholds, or the per-video price) never linger
 * and Step 4 has to be filled in again for the new model.
 *
 * @param previousModel - The campaign's stored reward model.
 * @param nextModel - The reward model after this edit.
 * @returns The Prisma fields to reset, empty when the model is unchanged.
 */
export function BuildRewardModelResetFields(
  previousModel: RewardModel,
  nextModel: RewardModel,
): Prisma.CampaignUpdateInput {
  const resetFields: Prisma.CampaignUpdateInput = {};

  if (previousModel === nextModel) {
    return resetFields;
  }

  if (nextModel === RewardModel.PER_VIDEO) {
    resetFields.cpm = null;
    resetFields.minViews = null;
    resetFields.maxViews = null;
    return resetFields;
  }

  resetFields.ratePerVideo = null;
  return resetFields;
}

/**
 * Reconstructs the Prisma `where` clause for querying campaigns based on user role,
 * soft-delete requirements, keyword search, and filters.
 *
 * @param account - The authenticated account extracted from the JWT session.
 * @param query - Validated campaign query parameters.
 * @returns The structured Prisma campaign `where` object.
 */
export function BuildCampaignsWhereClause(
  account: AuthPayload,
  query: CampaignQueryInput,
): Prisma.CampaignWhereInput {
  // Base soft-delete filter: both Campaign and Brand must have status ACTIVE across all roles
  const brandWhere: Prisma.BrandWhereInput = {
    status: Status.ACTIVE,
  };

  const whereClause: Prisma.CampaignWhereInput = {
    status: Status.ACTIVE,
    brand: brandWhere,
  };

  // Enforce tenant boundary and role-based lifecycle filtering:
  // - Brand: views their own campaigns (across any lifecycle status, with optional status filter)
  // - Creator: views only campaigns with active lifecycle status
  // - Admin: views all active campaigns with optional status filter
  switch (account.role) {
    case Role.BRAND: {
      brandWhere.accountId = account.sub;

      if (query.campaignStatus) {
        whereClause.campaignStatus = query.campaignStatus;
      }

      break;
    }

    case Role.CREATOR: {
      const now = new Date();
      whereClause.campaignStatus = CampaignStatus.ACTIVE;
      whereClause.AND = [
        {
          OR: [{ endDate: null }, { endDate: { gt: now } }],
        },
      ];
      break;
    }

    case Role.ADMIN: {
      if (query.campaignStatus) {
        whereClause.campaignStatus = query.campaignStatus;
      }

      break;
    }
  }

  // Keyword search in title or description (case-insensitive)
  if (query.search && query.search.length) {
    whereClause.OR = [
      {
        title: {
          contains: query.search,
          mode: 'insensitive',
        },
      },
      {
        description: {
          contains: query.search,
          mode: 'insensitive',
        },
      },
    ];
  }

  // Category filter
  if (query.category) {
    whereClause.campaignCategory = query.category;
  }

  // Campaign type filter
  if (query.campaignType) {
    whereClause.campaignType = query.campaignType;
  }

  // Content format (Clipping or UGC) and reward model (CPM or per video) filters
  if (query.contentFormat) {
    whereClause.contentFormat = query.contentFormat;
  }

  if (query.rewardModel) {
    whereClause.rewardModel = query.rewardModel;
  }

  // Platform filter
  if (query.platform) {
    whereClause.platforms = { has: query.platform };
  }

  return whereClause;
}

/**
 * Constructs the Prisma `orderBy` array according to the selected sort strategy.
 * Includes secondary ordering to guarantee deterministic pagination. A CPM rate and a per-video price
 * are different units, so each rate sort lists its own model first and the other model after it
 * (per-video campaigns store no CPM and CPM campaigns store no per-video price).
 *
 * @param sort - The validated sort option key.
 * @returns An array of Prisma order criteria.
 */
export function BuildCampaignsOrderBy(
  sort: CampaignSortOption,
): Prisma.CampaignOrderByWithRelationInput[] {
  if (sort === 'highest_cpm') {
    const orderByCpm: Prisma.CampaignOrderByWithRelationInput[] = [
      { cpm: { sort: 'desc', nulls: 'last' } },
      { createdAt: 'desc' },
    ];
    return orderByCpm;
  }

  if (sort === 'lowest_cpm') {
    const orderByLowestCpm: Prisma.CampaignOrderByWithRelationInput[] = [
      { cpm: { sort: 'asc', nulls: 'last' } },
      { createdAt: 'desc' },
    ];
    return orderByLowestCpm;
  }

  if (sort === 'highest_rate_per_video') {
    const orderByRatePerVideo: Prisma.CampaignOrderByWithRelationInput[] = [
      { ratePerVideo: { sort: 'desc', nulls: 'last' } },
      { createdAt: 'desc' },
    ];
    return orderByRatePerVideo;
  }

  if (sort === 'lowest_rate_per_video') {
    const orderByLowestRatePerVideo: Prisma.CampaignOrderByWithRelationInput[] = [
      { ratePerVideo: { sort: 'asc', nulls: 'last' } },
      { createdAt: 'desc' },
    ];
    return orderByLowestRatePerVideo;
  }

  if (sort === 'highest_total_budget') {
    const orderByBudget: Prisma.CampaignOrderByWithRelationInput[] = [
      { budget: { sort: 'desc', nulls: 'last' } },
      { createdAt: 'desc' },
    ];
    return orderByBudget;
  }

  if (sort === 'highest_maximum_views') {
    const orderByViews: Prisma.CampaignOrderByWithRelationInput[] = [
      { maxViews: { sort: 'desc', nulls: 'last' } },
      { createdAt: 'desc' },
    ];
    return orderByViews;
  }

  const orderByLatest: Prisma.CampaignOrderByWithRelationInput[] = [
    { createdAt: 'desc' },
    { id: 'desc' },
  ];
  return orderByLatest;
}

/**
 * Generates a random 3-digit verification unique code between 100 and 999.
 *
 * @returns Three-digit integer unique code.
 */
export function GeneratePaymentUniqueCode(): number {
  const code = Math.floor(100 + Math.random() * 900);
  return code;
}

/**
 * Generates a standardized transaction reference code for Klipday wallet logs.
 *
 * @returns Formatted reference code string (e.g. TXN-XXXXXX-XXXX).
 */
export function GenerateWalletTransactionReferenceCode(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const refCode = `TXN-${timestamp}-${randomSuffix}`;
  return refCode;
}

/**
 * Computes real-time `allocatedBudget`, `remainingBudget`, and `remainingBudgetPercent`
 * from approved/verified submission rewards and strips the internal `submissions` relation array
 * before returning the campaign DTO. Per-video campaigns also get `videoSlots` and `remainingSlots`,
 * where every submitted video still in play holds a slot, so creators see a slot as gone the moment
 * someone submits for it rather than only once it is approved.
 * When `options.hideBudgetAmounts` is true (e.g. for CREATOR accounts), raw nominal fields
 * (`budget`, `allocatedBudget`, `remainingBudget`) are completely omitted from the payload
 * so only `remainingBudgetPercent` (0-100%) and the slot counts are exposed over the network.
 *
 * @param campaign - Raw Prisma campaign payload from `CAMPAIGN_CARD_ESCROW_SELECT` or `CAMPAIGN_DETAIL_ESCROW_SELECT`.
 * @param options - Optional serialization flags controlling budget amount visibility.
 * @returns Enriched campaign object with escrow metrics (or percentage-only when hidden).
 */
export function EnrichCampaignEscrowMetrics<
  TCampaign extends PerVideoCapacitySource & {
    payments?: unknown;
    submissions?: CampaignEscrowSubmissionRow[];
  },
>(
  campaign: TCampaign,
  options?: EnrichCampaignEscrowOptions,
): Omit<TCampaign, 'submissions' | 'budget' | 'payments'> & {
  budget?: Prisma.Decimal | number | null;
  payments?: TCampaign['payments'];
  allocatedBudget?: number;
  remainingBudget?: number;
  remainingBudgetPercent?: number;
  videoSlots?: number;
  remainingSlots?: number;
} {
  const hideBudgetAmounts = Boolean(options?.hideBudgetAmounts);
  const { submissions, budget, payments, ...restWithoutBudget } = campaign;

  if (!Array.isArray(submissions)) {
    if (hideBudgetAmounts) {
      return restWithoutBudget;
    }
    return {
      ...restWithoutBudget,
      budget,
      ...(payments !== undefined ? { payments } : {}),
    };
  }

  const rawBudget = budget !== null && budget !== undefined
    ? Number(budget)
    : 0;
  const safeBudget = Number.isFinite(rawBudget) ? Math.max(0, Math.floor(rawBudget)) : 0;

  const allocatedRows = submissions.filter((item) =>
    ESCROW_ALLOCATED_SUBMISSION_STATUSES.includes(item.submissionStatus),
  );
  const allocatedBudget = allocatedRows.reduce((sum, item) => {
    const rawEarnings = item.earnings !== null && item.earnings !== undefined
      ? Number(item.earnings)
      : 0;
    const safeEarnings = Number.isFinite(rawEarnings)
      ? Math.max(0, Math.floor(rawEarnings))
      : 0;
    return sum + safeEarnings;
  }, 0);

  const remainingBudget = Math.max(0, safeBudget - allocatedBudget);
  const remainingBudgetPercent =
    safeBudget > 0
      ? Math.max(0, Math.min(100, Math.round((remainingBudget / safeBudget) * 100)))
      : 0;

  const perVideoCapacity = ResolvePerVideoCapacity(campaign);
  const reservedSlots = submissions.filter((item) =>
    SLOT_RESERVING_SUBMISSION_STATUSES.includes(item.submissionStatus),
  ).length;
  const slotMetrics = perVideoCapacity
    ? {
        videoSlots: perVideoCapacity.videoSlots,
        remainingSlots: Math.max(0, perVideoCapacity.videoSlots - reservedSlots),
      }
    : {};

  if (hideBudgetAmounts) {
    const sanitizedForCreator = {
      ...restWithoutBudget,
      remainingBudgetPercent,
      ...slotMetrics,
    };
    return sanitizedForCreator;
  }

  const enriched = {
    ...restWithoutBudget,
    budget,
    ...(payments !== undefined ? { payments } : {}),
    allocatedBudget,
    remainingBudget,
    remainingBudgetPercent,
    ...slotMetrics,
  };

  return enriched;
}

/**
 * Extracts the public file path of a campaign asset when the URL is one of this API's public files
 * and sits inside that campaign's folder.
 *
 * @param publicUrl - Candidate public asset URL stored on a campaign record.
 * @param campaignId - Owning campaign identifier used to scope deletions strictly to that campaign folder.
 * @returns Public file path when valid and scoped, otherwise null.
 */
export function ExtractCampaignAssetPath(publicUrl: string | null | undefined, campaignId: string): string | null {
  const filePath = ExtractPublicFilePath(publicUrl);
  const campaignPrefix = `campaigns/${campaignId}/`;

  if (!filePath || !filePath.startsWith(campaignPrefix)) {
    return null;
  }

  return filePath;
}

/**
 * Best-effort deletion of an orphaned campaign image when its thumbnail is replaced. Never throws.
 *
 * @param previousUrl - Previously stored thumbnail public URL.
 * @param campaignId - Campaign identifier scoping allowed object deletions.
 */
export async function DeleteCampaignAssetIfOwned(
  previousUrl: string | null | undefined,
  campaignId: string,
): Promise<void> {
  const filePath = ExtractCampaignAssetPath(previousUrl, campaignId);
  if (!filePath) {
    return;
  }

  const objectKey = BuildPublicObjectKey(filePath);
  await DeleteObject(objectKey);
}

/**
 * Unwraps nested stream errors thrown through Undici `fetch` (often wrapped in `TypeError.cause`).
 *
 * @param error - Unknown caught error object.
 * @returns Known stream validation error token or null.
 */
function ExtractStreamValidationCode(error: unknown): 'FILE_SIZE_EXCEEDED' | 'INVALID_IMAGE_SIGNATURE' | null {
  if (!(error instanceof Error)) {
    return null;
  }

  if (error.message === 'FILE_SIZE_EXCEEDED' || error.message === 'INVALID_IMAGE_SIGNATURE') {
    return error.message;
  }

  const errorWithCause = error as Error & { cause?: unknown };
  if (errorWithCause.cause instanceof Error) {
    const causeMsg = errorWithCause.cause.message;
    if (causeMsg === 'FILE_SIZE_EXCEEDED' || causeMsg === 'INVALID_IMAGE_SIGNATURE') {
      return causeMsg;
    }
  }

  return null;
}

/**
 * Streams a campaign image into object storage with Content-Type validation,
 * Content-Length enforcement, byte-limit DoS protection, and magic-byte header verification.
 *
 * @param req - Incoming Express request stream.
 * @param options - Upload validation and storage folder configuration.
 * @returns Discriminated result containing either the uploaded `fileUrl` (public URL for thumbnails,
 *   access-controlled private file URL for payment proofs) or HTTP error details.
 */
export async function StreamCampaignImageUpload(
  req: Request,
  options: CampaignImageUploadOptions,
): Promise<CampaignImageUploadResult> {
  const rawContentType = req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() ?? '';
  const fileExtension = options.allowedMimeTypes[rawContentType];

  if (!fileExtension) {
    return {
      ok: false,
      statusCode: 400,
      message: CAMPAIGN_MESSAGES.UNSUPPORTED_FILE_TYPE,
    };
  }

  const contentLength = Number(req.headers['content-length']);
  if (!contentLength || Number.isNaN(contentLength)) {
    return {
      ok: false,
      statusCode: 411,
      message: CAMPAIGN_MESSAGES.CONTENT_LENGTH_REQUIRED,
    };
  }

  if (contentLength > options.maxSizeBytes) {
    return {
      ok: false,
      statusCode: 400,
      message: CAMPAIGN_MESSAGES.FILE_SIZE_EXCEEDED,
    };
  }

  // Payment receipts contain bank details, so they go to the private area; thumbnails stay public.
  const isPrivateUpload = options.folderPrefix === 'payment-proof';
  const storagePath = `campaigns/${options.campaignId}/${options.folderPrefix}-${Date.now()}.${fileExtension}`;
  const fileUrl = isPrivateUpload ? BuildPrivateFileUrl(req, storagePath) : BuildPublicFileUrl(storagePath);

  if (!IsObjectStorageConfigured() || !fileUrl) {
    return {
      ok: false,
      statusCode: 500,
      message: CAMPAIGN_MESSAGES.STORAGE_CONFIG_MISSING,
    };
  }

  try {
    const objectKey = isPrivateUpload ? BuildPrivateObjectKey(storagePath) : BuildPublicObjectKey(storagePath);
    const uploadOptions = {
      objectKey,
      contentType: rawContentType,
      fileExtension,
      contentLength,
      maxSizeBytes: options.maxSizeBytes,
    };
    const isUploaded = await StreamImageUploadToStorage(req, uploadOptions);

    if (!isUploaded) {
      return {
        ok: false,
        statusCode: 502,
        message: CAMPAIGN_MESSAGES.STORAGE_UPLOAD_FAILED,
      };
    }

    return { ok: true, fileUrl };
  } catch (error) {
    const validationCode = ExtractStreamValidationCode(error);
    if (validationCode === 'FILE_SIZE_EXCEEDED') {
      return {
        ok: false,
        statusCode: 400,
        message: CAMPAIGN_MESSAGES.FILE_SIZE_EXCEEDED,
      };
    }
    if (validationCode === 'INVALID_IMAGE_SIGNATURE') {
      return {
        ok: false,
        statusCode: 400,
        message: CAMPAIGN_MESSAGES.INVALID_IMAGE_SIGNATURE,
      };
    }

    throw error;
  }
}

/**
 * Executes campaign submission transition and initial PENDING invoice provisioning
 * inside a lean transaction holding row locks strictly for state & payment writes.
 *
 * @param tx - Active Prisma transaction client.
 * @param params - Campaign submission state and invoice details.
 * @returns Object indicating whether the campaign bypassed payment via already-approved revision.
 */
export async function ExecuteCampaignSubmissionInTx(
  tx: Prisma.TransactionClient,
  params: ExecuteCampaignSubmissionParams,
): Promise<{ isPaidRevision: boolean }> {
  const existingPayment = await tx.campaignPayment.findFirst({
    where: {
      campaignId: params.campaignId,
      status: Status.ACTIVE,
    },
    orderBy: { createdAt: 'desc' as const },
  });

  const isPaidRevision =
    params.currentStatus === CampaignStatus.REVISION &&
    existingPayment?.paymentStatus === PaymentStatus.APPROVED;

  const targetStatus = isPaidRevision ? CampaignStatus.IN_REVIEW : CampaignStatus.AWAITING_PAYMENT;

  const claimed = await tx.campaign.updateMany({
    where: {
      id: params.campaignId,
      status: Status.ACTIVE,
      campaignStatus: params.currentStatus,
    },
    data: {
      campaignStatus: targetStatus,
      adminNote: null,
    },
  });

  if (claimed.count === 0) {
    throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
  }

  if (!isPaidRevision) {
    if (!existingPayment || existingPayment.paymentStatus === PaymentStatus.REJECTED) {
      const uniqueCode = GeneratePaymentUniqueCode();
      const totalPayable = params.budgetAmount + uniqueCode;

      await tx.campaignPayment.create({
        data: {
          campaignId: params.campaignId,
          amount: params.budgetAmount,
          uniqueCode,
          totalPayable,
          destinationBank: params.destinationBank,
          destinationAccount: params.destinationAccount,
          paymentStatus: PaymentStatus.PENDING,
          status: Status.ACTIVE,
        },
      });
    } else if (existingPayment.paymentStatus === PaymentStatus.PENDING) {
      const validCode =
        existingPayment.uniqueCode >= 100 && existingPayment.uniqueCode <= 999
          ? existingPayment.uniqueCode
          : GeneratePaymentUniqueCode();
      const totalPayable = params.budgetAmount + validCode;

      await tx.campaignPayment.update({
        where: { id: existingPayment.id },
        data: {
          amount: params.budgetAmount,
          uniqueCode: validCode,
          totalPayable,
          destinationBank: params.destinationBank,
          destinationAccount: params.destinationAccount,
        },
      });
    }
  }

  return { isPaidRevision };
}

/**
 * Executes wallet-based campaign payment in 4 pure write operations inside a lean transaction:
 * 1) conditional campaign status + budget lock claim (`updateMany`),
 * 2) conditional wallet debit returning post-debit balance (`updateManyAndReturn`),
 * 3) wallet ledger transaction insert, and
 * 4) campaign payment approval update or insert.
 *
 * @param tx - Active Prisma transaction client.
 * @param params - Pre-validated campaign, account, budget, and latest payment metadata.
 */
export async function ExecuteWalletPaymentInTx(
  tx: Prisma.TransactionClient,
  params: ExecuteWalletPaymentParams,
): Promise<void> {
  const budgetDecimal = new Prisma.Decimal(params.budget);

  const claimedCampaign = await tx.campaign.updateMany({
    where: {
      id: params.campaignId,
      status: Status.ACTIVE,
      campaignStatus: CampaignStatus.AWAITING_PAYMENT,
      budget: budgetDecimal,
    },
    data: {
      campaignStatus: CampaignStatus.IN_REVIEW,
      adminNote: null,
    },
  });

  if (claimedCampaign.count === 0) {
    throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
  }

  const debitedWallets = await tx.wallet.updateManyAndReturn({
    select: { id: true, balance: true },
    where: {
      accountId: params.accountId,
      status: Status.ACTIVE,
      balance: { gte: budgetDecimal },
    },
    data: {
      balance: { decrement: budgetDecimal },
    },
  });

  const debitedWallet = debitedWallets[0];
  if (!debitedWallet) {
    throw new CampaignTransactionError(400, CAMPAIGN_MESSAGES.INSUFFICIENT_WALLET_BALANCE);
  }

  const balanceAfter = Number(debitedWallet.balance);
  const balanceBefore = balanceAfter + params.budget;
  const refCode = GenerateWalletTransactionReferenceCode();

  await tx.walletTransaction.create({
    data: {
      referenceCode: refCode,
      walletId: debitedWallet.id,
      type: WalletTransactionType.CAMPAIGN_PAYMENT,
      amount: params.budget,
      balanceBefore,
      balanceAfter,
      description: `Pembayaran kampanye "${params.campaignTitle ?? 'Klipday'}" via saldo dompet`,
      campaignId: params.campaignId,
      status: Status.ACTIVE,
    },
  });

  const approvedPaymentPayload = {
    paymentStatus: PaymentStatus.APPROVED,
    amount: params.budget,
    uniqueCode: 0,
    totalPayable: params.budget,
    destinationBank: WALLET_PAYMENT_DESTINATION_BANK,
    destinationAccount: WALLET_PAYMENT_DESTINATION_ACCOUNT,
    verifiedByAdminId: null,
    verifiedAt: new Date(),
    rejectionReason: null,
  };

  if (params.latestPayment) {
    const updatedPayment = await tx.campaignPayment.updateMany({
      where: {
        id: params.latestPayment.id,
        status: Status.ACTIVE,
        paymentStatus: params.latestPayment.paymentStatus,
      },
      data: approvedPaymentPayload,
    });

    if (updatedPayment.count === 0) {
      throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
    }
  } else {
    await tx.campaignPayment.create({
      data: {
        campaignId: params.campaignId,
        ...approvedPaymentPayload,
        status: Status.ACTIVE,
      },
    });
  }
}

/**
 * Atomically transitions an AWAITING_PAYMENT campaign to IN_REVIEW and persists bank transfer
 * proof inside a lean 2-write transaction without holding locks during detail joins.
 *
 * @param tx - Active Prisma transaction client.
 * @param params - Pre-validated bank transfer confirmation parameters.
 */
export async function ExecuteBankTransferConfirmInTx(
  tx: Prisma.TransactionClient,
  params: ExecuteBankTransferConfirmParams,
): Promise<void> {
  const claimedCampaign = await tx.campaign.updateMany({
    where: {
      id: params.campaignId,
      status: Status.ACTIVE,
      campaignStatus: CampaignStatus.AWAITING_PAYMENT,
      budget: new Prisma.Decimal(params.budgetAmount),
    },
    data: {
      campaignStatus: CampaignStatus.IN_REVIEW,
      adminNote: null,
    },
  });

  if (claimedCampaign.count === 0) {
    throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
  }

  const submittedPaymentPayload = {
    amount: params.budgetAmount,
    uniqueCode: params.uniqueCode,
    totalPayable: params.totalPayable,
    destinationBank: params.destinationBank,
    destinationAccount: params.destinationAccount,
    senderProviderName: params.senderProviderName,
    senderAccountName: params.senderAccountName,
    transferProofUrl: params.transferProofUrl,
    paymentStatus: PaymentStatus.SUBMITTED,
    verifiedByAdminId: null,
    verifiedAt: null,
    rejectionReason: null,
  };

  if (params.latestPaymentId) {
    const updatedPayment = await tx.campaignPayment.updateMany({
      where: {
        id: params.latestPaymentId,
        status: Status.ACTIVE,
        paymentStatus: { in: [PaymentStatus.PENDING, PaymentStatus.REJECTED] },
      },
      data: submittedPaymentPayload,
    });

    if (updatedPayment.count === 0) {
      throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
    }
  } else {
    await tx.campaignPayment.create({
      data: {
        campaignId: params.campaignId,
        ...submittedPaymentPayload,
        status: Status.ACTIVE,
      },
    });
  }
}

/**
 * Executes administrative verification of a submitted manual bank transfer inside a lean transaction
 * (2–3 writes only, keeping detail queries outside the lock window).
 *
 * @param tx - Active Prisma transaction client.
 * @param params - Verification action, admin ID, payment, and optional wallet info.
 */
export async function ExecuteVerifyCampaignPaymentInTx(
  tx: Prisma.TransactionClient,
  params: ExecuteVerifyCampaignPaymentParams,
): Promise<void> {
  const isApprove = params.action === 'APPROVE';
  const targetStatus = isApprove ? CampaignStatus.ACTIVE : CampaignStatus.AWAITING_PAYMENT;
  const targetPaymentStatus = isApprove ? PaymentStatus.APPROVED : PaymentStatus.REJECTED;

  const claimedCampaign = await tx.campaign.updateMany({
    where: {
      id: params.campaignId,
      status: Status.ACTIVE,
      campaignStatus: CampaignStatus.IN_REVIEW,
    },
    data: {
      campaignStatus: targetStatus,
      adminNote: isApprove ? null : params.rejectionReason,
    },
  });

  if (claimedCampaign.count === 0) {
    throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
  }

  const claimedPayment = await tx.campaignPayment.updateMany({
    where: {
      id: params.latestPayment.id,
      status: Status.ACTIVE,
      paymentStatus: PaymentStatus.SUBMITTED,
    },
    data: {
      paymentStatus: targetPaymentStatus,
      rejectionReason: isApprove ? null : params.rejectionReason,
      verifiedByAdminId: params.adminId,
      verifiedAt: new Date(),
    },
  });

  if (claimedPayment.count === 0) {
    throw new CampaignTransactionError(409, CAMPAIGN_MESSAGES.PAYMENT_RACE_CONFLICT);
  }

  if (isApprove && params.brandWallet) {
    const totalPayable = Number(params.latestPayment.totalPayable);
    const rawAmount =
      params.latestPayment.amount !== undefined && params.latestPayment.amount !== null
        ? Number(params.latestPayment.amount)
        : totalPayable - Number(params.latestPayment.uniqueCode ?? 0);
    const campaignAmount = rawAmount > 0 ? rawAmount : totalPayable;
    const uniqueCodeCredit = Math.max(0, totalPayable - campaignAmount);

    const preTxBalance = Number(params.brandWallet.balance);
    let balanceBefore = preTxBalance;
    let balanceAfter = preTxBalance;

    const paymentRefCode = GenerateWalletTransactionReferenceCode();
    await tx.walletTransaction.create({
      data: {
        referenceCode: paymentRefCode,
        walletId: params.brandWallet.id,
        type: WalletTransactionType.CAMPAIGN_PAYMENT,
        amount: new Prisma.Decimal(campaignAmount),
        balanceBefore: new Prisma.Decimal(preTxBalance),
        balanceAfter: new Prisma.Decimal(preTxBalance),
        description: `Pembayaran kampanye "${params.campaignTitle ?? 'Klipday'}" via transfer manual terverifikasi admin`,
        campaignId: params.campaignId,
        status: Status.ACTIVE,
      },
    });

    if (uniqueCodeCredit > 0) {
      const updatedWallet = await tx.wallet.update({
        where: { id: params.brandWallet.id },
        data: { balance: { increment: new Prisma.Decimal(uniqueCodeCredit) } },
        select: { balance: true },
      });
      balanceAfter = Number(updatedWallet?.balance ?? preTxBalance + uniqueCodeCredit);
      balanceBefore = balanceAfter - uniqueCodeCredit;

      const surplusRefCode = GenerateWalletTransactionReferenceCode();
      await tx.walletTransaction.create({
        data: {
          referenceCode: surplusRefCode,
          walletId: params.brandWallet.id,
          type: WalletTransactionType.BRAND_DEPOSIT,
          amount: new Prisma.Decimal(uniqueCodeCredit),
          balanceBefore: new Prisma.Decimal(balanceBefore),
          balanceAfter: new Prisma.Decimal(balanceAfter),
          description: `Kredit kode unik transfer manual kampanye "${params.campaignTitle ?? 'Klipday'}" ke saldo dompet`,
          campaignId: params.campaignId,
          status: Status.ACTIVE,
        },
      });
    }
  }
}


