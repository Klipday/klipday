import type { Prisma } from '../../generated/prisma/client.js';
import type {
  CampaignStatus,
  CampaignType,
  Category,
  ContentFormat,
  Industry,
  MaterialType,
  PaymentStatus,
  Platform,
  RewardModel,
  Status,
  SubmissionStatus,
} from '../../generated/prisma/enums.js';
import type {
  AdminVerifyPaymentInput,
  BankTransferPaymentInput,
  CampaignBriefInput,
  CampaignEditInput,
  CampaignMaterialItemInput,
  CampaignMaterialsInput,
  CampaignQueryInput,
  CampaignSortOption,
  WalletPaymentInput,
} from './campaign.schemas.js';

export type {
  AdminVerifyPaymentInput,
  BankTransferPaymentInput,
  CampaignBriefInput,
  CampaignEditInput,
  CampaignMaterialItemInput,
  CampaignMaterialsInput,
  CampaignQueryInput,
  CampaignSortOption,
  WalletPaymentInput,
};

export interface EnrichCampaignEscrowOptions {
  hideBudgetAmounts?: boolean;
}

export interface CampaignEscrowSubmissionRow {
  earnings: Prisma.Decimal | number;
  submissionStatus: SubmissionStatus;
}

export interface PerVideoCapacitySource {
  rewardModel?: RewardModel | null;
  budget?: Prisma.Decimal | number | null;
  ratePerVideo?: Prisma.Decimal | number | null;
}

export interface PerVideoCapacity {
  ratePerVideo: number;
  videoSlots: number;
}

export interface CampaignPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface CampaignCardBrand {
  id: string;
  companyName: string;
  industry: Industry | null;
}

export interface CampaignCardCount {
  submissions: number;
}

export interface CampaignCardItem {
  id: string;
  title: string | null;
  description: string | null;
  campaignType: CampaignType;
  campaignCategory: Category;
  contentFormat: ContentFormat;
  rewardModel: RewardModel;
  ratePerVideo: Prisma.Decimal | number | null;
  thumbnailUrl: string | null;
  platforms: Platform[];
  maxSubmissions?: number | null;
  mainMediaUrl: string | null;
  cpm: Prisma.Decimal | number | null;
  minViews: number | null;
  maxViews: number | null;
  budget?: Prisma.Decimal | number | null;
  allocatedBudget?: number;
  remainingBudget?: number;
  remainingBudgetPercent?: number;
  videoSlots?: number;
  remainingSlots?: number;
  lastMetricsSyncedAt?: Date | null;
  finalSnapshotSyncedAt?: Date | null;
  startDate: Date | null;
  endDate: Date | null;
  status: Status;
  campaignStatus: CampaignStatus;
  isFeatured?: boolean;
  featuredBannerUrl?: string | null;
  featuredOrder?: number | null;
  featuredUntil?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  brandId: string;
  brand: CampaignCardBrand;
  _count?: CampaignCardCount;
}

export interface CampaignCardMaterialItem {
  id: string;
  name: string;
  type: MaterialType;
  url: string;
  status: Status;
}

export interface CampaignCardBriefItem {
  id: string;
  purpose: string | null;
  keyMessage: string | null;
  narration?: string | null;
  impression?: string | null;
  callToAction: string | null;
  requiredCaption?: string | null;
  hashtags?: string[];
  mentionTags?: string[];
  dos?: string[];
  donts?: string[];
  guidelines?: string | null;
  status: Status;
}

export interface CampaignPaymentItem {
  id: string;
  campaignId: string;
  amount: Prisma.Decimal | number;
  uniqueCode: number;
  totalPayable: Prisma.Decimal | number;
  destinationBank: string;
  destinationAccount: string;
  senderProviderName: string | null;
  senderAccountName: string | null;
  transferProofUrl: string | null;
  paymentStatus: PaymentStatus;
  rejectionReason: string | null;
  verifiedByAdminId: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CampaignBankDetails {
  bankName: string;
  accountNo: string;
  accountName: string;
}

export interface CampaignPaymentDetailsResponse {
  payment: CampaignPaymentItem | null;
  walletBalance: number;
  bankDetails: CampaignBankDetails;
  budget: number;
  canPayWithWallet: boolean;
}

export interface CampaignsPaginatedData {
  items: CampaignCardItem[];
  pagination: CampaignPaginationMeta;
}

export type CampaignStatusCounts = Record<CampaignStatus, number>;

export interface CampaignExistingFields {
  contentFormat?: ContentFormat;
  rewardModel?: RewardModel;
  ratePerVideo?: Prisma.Decimal | number | null;
  maxSubmissions?: number | null;
  minViews?: number | null;
  maxViews?: number | null;
  budget?: Prisma.Decimal | number | null;
  cpm?: Prisma.Decimal | number | null;
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  campaignStatus?: CampaignStatus | string | null;
  isPaymentApproved?: boolean;
}

export interface CampaignImageUploadOptions {
  campaignId: string;
  folderPrefix: 'thumbnail' | 'payment-proof';
  allowedMimeTypes: Readonly<Record<string, string>>;
  maxSizeBytes: number;
  successMessage: string;
}

export type CampaignImageUploadResult =
  | { ok: true; fileUrl: string }
  | { ok: false; statusCode: number; message: string };

export interface CampaignSubmitCheckRecord {
  title?: string | null;
  description?: string | null;
  thumbnailUrl?: string | null;
  mainMediaUrl?: string | null;
  campaignType?: CampaignType | string | null;
  campaignCategory?: Category | string | null;
  contentFormat?: ContentFormat | null;
  rewardModel?: RewardModel | null;
  ratePerVideo?: Prisma.Decimal | number | string | null;
  maxSubmissions?: number | null;
  platforms?: Platform[] | string[] | null;
  cpm?: Prisma.Decimal | number | string | null;
  budget?: Prisma.Decimal | number | string | null;
  minViews?: number | null;
  maxViews?: number | null;
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  materials?: Array<{ id: string; name: string; type: string; url: string; status: string }>;
  brief?: {
    purpose?: string | null;
    keyMessage?: string | null;
    callToAction?: string | null;
  } | null;
}

export interface ExecuteCampaignSubmissionParams {
  campaignId: string;
  currentStatus: CampaignStatus;
  budgetAmount: number;
  destinationBank: string;
  destinationAccount: string;
}

export interface ExecuteWalletPaymentParams {
  campaignId: string;
  campaignTitle: string | null;
  accountId: string;
  budget: number;
  latestPayment: {
    id: string;
    paymentStatus: PaymentStatus;
  } | null;
}

export interface ExecuteBankTransferConfirmParams {
  campaignId: string;
  budgetAmount: number;
  uniqueCode: number;
  totalPayable: number;
  destinationBank: string;
  destinationAccount: string;
  senderProviderName: string;
  senderAccountName: string;
  transferProofUrl: string;
  latestPaymentId: string | null;
}

export interface ExecuteVerifyCampaignPaymentParams {
  campaignId: string;
  campaignTitle: string | null;
  adminId: string;
  action: 'APPROVE' | 'REJECT';
  rejectionReason?: string;
  latestPayment: {
    id: string;
    amount?: Prisma.Decimal | number | null;
    uniqueCode?: number | null;
    totalPayable: Prisma.Decimal | number;
  };
  brandWallet?: {
    id: string;
    balance: Prisma.Decimal | number;
  } | null;
}
