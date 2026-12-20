import type { RewardModelOption } from '../campaign/schemas';
import type { Campaign } from '../campaign/types';

export type SubmissionStatus = 'JOINED' | 'PENDING_REVIEW' | 'REVISION_REQUESTED' | 'REJECTED' | 'APPROVED' | 'POSTED' | 'VERIFIED';

export type SocialPlatform = 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE';

export interface CreatorSocialAccount {
  id: string;
  creatorId: string;
  platform: SocialPlatform;
  username: string;
  platformUserId?: string | null;
  avatarUrl?: string | null;
  followersCount: number;
  isVerified: boolean;
  verificationCode?: string | null;
  verificationExpiresAt?: string | null;
  verifiedAt?: string | null;
  canSwitchAccount?: boolean;
  nextSwitchAvailableAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  campaignId: string;
  creatorId: string;
  platform?: SocialPlatform;
  externalVideoId?: string | null;
  draftVideoUrl?: string | null;
  liveVideoUrl?: string | null;
  thumbnailUrl?: string | null;
  videoCaption?: string | null;
  submissionStatus: SubmissionStatus;
  reviewNote?: string | null;
  verifiedViews: number;
  earnings: string;
  submittedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  socialAccountId?: string | null;
  socialAccount?: CreatorSocialAccount | null;
}

export interface SubmissionQuota {
  submittedCount: number;
  maxSubmissions: number | null;
  remainingSlots: number | null;
  canSubmit: boolean;
}

export interface PlatformSubmissionQuota {
  platform: SocialPlatform;
  submittedCount: number;
  canSubmit: boolean;
}

export interface CreatorRewardPool {
  rewardModel?: RewardModelOption;
  ratePerVideo?: string | null;
  approvedVideos?: number;
  pooledViews: number;
  minViews: number;
  maxViews: number | null;
  earnings: string;
}

export interface CampaignSlotAvailability {
  videoSlots: number;
  remainingSlots: number;
}

export interface CreatorRewardPoolSummaryProps {
  rewardPool: CreatorRewardPool;
  className?: string;
}

export interface MySubmissionData {
  submission: Submission | null;
  submissions?: Submission[];
  socialAccount: CreatorSocialAccount | null;
  socialAccounts?: CreatorSocialAccount[];
  isJoined?: boolean;
  canSubmitMore?: boolean;
  submissionQuota?: SubmissionQuota;
  platformQuotas?: PlatformSubmissionQuota[];
  rewardPool?: CreatorRewardPool;
  campaignSlots?: CampaignSlotAvailability | null;
}

export interface SocialVideoItem {
  id: string;
  url: string;
  authorUsername: string;
  title?: string;
  caption?: string;
  thumbnailUrl?: string;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
  publishedAt?: string;
}

export interface RequestVerificationCodeInput {
  username: string;
  platform?: SocialPlatform;
}

export interface RequestVerificationCodeResponse {
  code?: string;
  expiresAt?: string;
  username: string;
  alreadyVerified?: boolean;
  account?: CreatorSocialAccount;
}

export interface VerifyBioInput {
  username: string;
  platform?: SocialPlatform;
}

export interface ValidateVideoUrlInput {
  videoUrl: string;
  platform?: SocialPlatform;
}

export interface SaveDraftSubmissionInput {
  submissionId?: string;
  liveVideoUrl?: string;
  thumbnailUrl?: string;
  videoCaption?: string;
  socialAccountId?: string;
}

export interface FinalSubmitVideoInput {
  submissionId?: string;
  liveVideoUrl?: string;
  thumbnailUrl?: string;
  videoCaption?: string;
  socialAccountId?: string;
}

export interface SubmissionVideoCardProps {
  video: SocialVideoItem;
  isSelected?: boolean;
  onSelect: (video: SocialVideoItem | null) => void;
  className?: string;
}

export interface SubmissionDialogProps {
  campaign: Campaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
}

export interface SubmissionDialogCampaignSidebarProps {
  campaign: Campaign;
  className?: string;
}

export interface SubmissionDialogStepperProps {
  currentStep: number;
  totalSteps?: number;
  highestAccessibleStep?: number;
  onStepSelect?: (step: number) => void;
  className?: string;
}

export type SubmissionBriefSection = 'tentang' | 'wajib' | 'narasi' | 'caption' | 'aturan' | 'materi';

export type BriefTabFilter = SubmissionBriefSection;

export interface SubmissionStep1BriefDialogProps {
  campaign: Campaign;
  hasAgreed: boolean;
  onToggleAgreed: () => void;
  className?: string;
}

export interface SubmissionStep2AccountDialogProps {
  campaignId: string;
  campaign?: Campaign;
  allowedPlatforms: SocialPlatform[];
  selectedPlatform: SocialPlatform;
  onSelectPlatform: (platform: SocialPlatform) => void;
  connectedAccounts: CreatorSocialAccount[];
  platformQuotas?: PlatformSubmissionQuota[];
  submissionQuota?: SubmissionQuota;
  onAccountVerified?: (account: CreatorSocialAccount) => void;
  className?: string;
}

export interface SocialAccountConnectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platform?: SocialPlatform | string;
  connectedAccount?: CreatorSocialAccount | null;
  onAccountVerified?: (account: CreatorSocialAccount) => void;
  className?: string;
}

export interface SocialPlatformOption {
  id: SocialPlatform;
  name: string;
  description?: string;
}

export interface SocialPlatformRowProps {
  platformId: SocialPlatform;
  platformName: string;
  isSupported: boolean;
  isSelected: boolean;
  quota?: PlatformSubmissionQuota;
  submissionQuota?: SubmissionQuota;
  connectedAccount?: CreatorSocialAccount | null;
  onSelect: () => void;
  onConnect: () => void;
  onSwitchAccount: () => void;
  className?: string;
}

export interface ConnectGuideStepItemProps {
  stepNumber: number;
  title: string;
  description: string;
  isLast?: boolean;
}

export interface SocialPlatformIconProps {
  className?: string;
}

export interface SubmissionStep3VideoPickerDialogProps {
  campaignId: string;
  connectedAccount?: CreatorSocialAccount | null;
  selectedVideo: SocialVideoItem | null;
  onSelectVideo: (video: SocialVideoItem | null) => void;
  onSwitchAccount?: () => void;
  className?: string;
}

export interface SubmissionStep4OverviewDialogProps {
  campaign: Campaign;
  selectedVideo: SocialVideoItem | null;
  connectedAccount?: CreatorSocialAccount | null;
  className?: string;
}

export interface SubmissionDialogFooterProps {
  currentStep: number;
  totalSteps?: number;
  canProceed: boolean;
  isSubmitting?: boolean;
  onBack: () => void;
  onNext: () => void;
  className?: string;
}

export interface SubmissionExitConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
}

export type SubmissionSortOption = 'latest' | 'oldest' | 'views_desc' | 'views_asc';

export interface CampaignSubmissionsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SubmissionStatus | 'ALL';
  sort?: SubmissionSortOption;
}

export interface CampaignSubmissionReviewItem {
  id: string;
  campaignId: string;
  creatorId: string;
  platform?: SocialPlatform;
  draftVideoUrl: string | null;
  liveVideoUrl: string | null;
  thumbnailUrl: string | null;
  videoCaption: string | null;
  submissionStatus: SubmissionStatus;
  reviewNote: string | null;
  verifiedViews: number;
  earnings: string;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  socialAccount: {
    id: string;
    platform?: SocialPlatform;
    username: string;
    avatarUrl: string | null;
    followersCount: number;
  } | null;
}

export interface SubmissionPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CampaignSubmissionsPaginatedResponse {
  items: CampaignSubmissionReviewItem[];
  pagination: SubmissionPaginationMeta;
}

export type SubmissionReviewDecision = 'ACCEPT' | 'REVISION' | 'REJECT';

export interface RejectSubmissionInput {
  submissionId: string;
  reviewNote?: string;
}

export interface RequestRevisionInput {
  submissionId: string;
  reviewNote: string;
}

export interface SubmissionReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submission: CampaignSubmissionReviewItem;
}

export interface SubmissionReviewDialogInnerProps {
  onOpenChange: (open: boolean) => void;
  submission: CampaignSubmissionReviewItem;
}

export interface BrandSubmissionCardProps {
  submission: CampaignSubmissionReviewItem;
  onReview?: (submission: CampaignSubmissionReviewItem) => void;
  className?: string;
}

export interface BrandSubmissionsToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  status: SubmissionStatus | 'ALL';
  onStatusChange: (status: SubmissionStatus | 'ALL') => void;
  sort: SubmissionSortOption;
  onSortChange: (sort: SubmissionSortOption) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  className?: string;
}

export interface BrandSubmissionsPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export interface BrandSubmissionsEmptyProps {
  hasFilters: boolean;
  onResetFilters?: () => void;
  className?: string;
}

export interface BrandSubmissionsViewProps {
  campaignId?: string;
  className?: string;
}

export interface CreatorSubmissionItemCardProps {
  submission: Submission;
  onOpenSubmitDialog?: () => void;
}

export interface CreatorSubmissionsViewProps {
  campaignId?: string;
  onOpenSubmitDialog?: () => void;
  className?: string;
}

export interface AdminSubmissionsViewProps {
  campaignId?: string;
  className?: string;
}

export interface CampaignSubmissionsTabProps {
  userRole?: 'BRAND' | 'CREATOR' | 'ADMIN' | null;
  activeTab: string;
  campaignId?: string;
  onOpenSubmitDialog?: () => void;
  className?: string;
}

// Aliases for backwards compatibility
export type CampaignDetailBrandSubmissionCardProps = BrandSubmissionCardProps;
export type CampaignDetailBrandSubmissionsToolbarProps = BrandSubmissionsToolbarProps;
export type CampaignDetailBrandSubmissionsPaginationProps = BrandSubmissionsPaginationProps;
export type CampaignDetailBrandSubmissionsEmptyProps = BrandSubmissionsEmptyProps;
export type CampaignDetailBrandSubmissionsProps = BrandSubmissionsViewProps;
export type CampaignDetailCreatorSubmissionsProps = CreatorSubmissionsViewProps;
export type CampaignDetailAdminSubmissionsProps = AdminSubmissionsViewProps;
export type CampaignDetailSubmissionsPlaceholderProps = CampaignSubmissionsTabProps;

export interface BrandSubmissionsSkeletonProps {
  className?: string;
}

export interface CreatorSubmissionsSkeletonProps {
  className?: string;
}

export interface StatusFilterOption {
  value: SubmissionStatus | 'ALL';
  label: string;
}

export interface SortFilterOption {
  value: SubmissionSortOption;
  label: string;
}

export interface ConnectGuideInfographicProps {
  platformDisplayName: string;
}

export interface SocialVerificationCodeCardProps {
  activeCode: string;
  platformDisplayName: string;
  isCodeExpired: boolean;
  expirySeconds: number;
  cooldownSeconds: number;
  isChecking: boolean;
  hasCopiedCode: boolean;
  onCopyCode: () => void;
  onCheckVerification: () => void;
  className?: string;
}

export interface SubmissionManualVideoFormProps {
  selectedVideo?: SocialVideoItem | null;
  connectedAccount?: CreatorSocialAccount | null;
  isPending: boolean;
  onValidateUrl: (url: string) => Promise<void>;
  onClearSelectedVideo: () => void;
  className?: string;
}

export interface SubmissionVideoGalleryProps {
  recentVideos?: SocialVideoItem[];
  selectedVideo?: SocialVideoItem | null;
  connectedAccount?: CreatorSocialAccount | null;
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isFetching: boolean;
  onSelectVideo: (video: SocialVideoItem | null) => void;
  onRefetch: () => void;
  onSwitchToManual: () => void;
  className?: string;
}

export type VideoPickerTab = 'GALLERY' | 'MANUAL';

export interface CreatorSubmissionListItem {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignDescription: string | null;
  campaignThumbnailUrl: string | null;
  brandName: string;
  brandLogoUrl: string | null;
  cpm: number;
  rewardModel?: RewardModelOption;
  ratePerVideo?: number | null;
  platform: string;
  liveVideoUrl: string | null;
  thumbnailUrl: string | null;
  videoCaption: string | null;
  submissionStatus: SubmissionStatus;
  reviewNote: string | null;
  verifiedViews: number;
  earnings: number;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  socialAccount: {
    id: string;
    username: string;
    avatarUrl: string | null;
  } | null;
}

export interface CreatorSubmissionCounts {
  all: number;
  pendingReview: number;
  approved: number;
  revisionRequested: number;
  rejected: number;
  joined: number;
}

export interface CreatorSubmissionsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SubmissionStatus | 'ALL';
  sort?: 'latest' | 'oldest' | 'views_desc' | 'views_asc' | 'earnings_desc';
}

export interface CreatorSubmissionsPaginatedResponse {
  items: CreatorSubmissionListItem[];
  counts: CreatorSubmissionCounts;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreatorSubmissionRowCardProps {
  submission: CreatorSubmissionListItem;
  className?: string;
}

export interface CreatorSubmissionsToolbarProps {
  searchTerm: string;
  status: SubmissionStatus | 'ALL';
  counts?: CreatorSubmissionCounts;
  onSearchChange: (value: string) => void;
  onResetSearch: () => void;
  onStatusChange: (status: SubmissionStatus | 'ALL') => void;
  className?: string;
}

export interface CreatorSubmissionsEmptyStateProps {
  hasFilters: boolean;
  onResetFilters: () => void;
  className?: string;
}

export interface CreatorSubmissionsPageProps {
  className?: string;
}

