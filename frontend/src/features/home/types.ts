import type { RefObject } from 'react';
import type { MotionValue } from 'framer-motion';

export type AudienceType = 'creator' | 'brand';

export interface NavLinkItem {
  readonly label: string;
  readonly href: string;
  readonly isExternal?: boolean;
}

export interface FooterLinkColumn {
  readonly title: string;
  readonly links: readonly NavLinkItem[];
}

export interface AudienceOption {
  readonly value: AudienceType;
  readonly label: string;
}

export interface HeroAudienceContent {
  readonly headlineLines: readonly [string, string];
  readonly subcopy: string;
  readonly navbarCtaLabel: string;
  readonly primaryCtaLabel: string;
  readonly primaryCtaHref: string;
  readonly secondaryCtaLabel: string;
  readonly secondaryCtaHref: string;
}

export type TrustStripVisualKey =
  | 'creator-followers'
  | 'creator-materials'
  | 'creator-pooled'
  | 'creator-withdraw'
  | 'brand-cpm'
  | 'brand-curation'
  | 'brand-reach'
  | 'brand-refund';

/** One verifiable platform highlight shown in the four-column strip directly beneath the hero. */
export interface TrustStripItem {
  readonly id: string;
  readonly title: string;
  readonly visual: TrustStripVisualKey;
}

/** A vertical short-form clip shown on the landing page, cropped from a local photo. */
export interface LandingClipItem {
  readonly id: string;
  readonly handle: string;
  readonly caption: string;
  readonly views: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly imagePosition: string;
  readonly imageScale: number;
}

/** The single fictional campaign every hero and story illustration is computed from. */
export interface LandingExampleCampaign {
  readonly brandName: string;
  readonly brandInitials: string;
  readonly title: string;
  readonly cpm: number;
  readonly budget: number;
  readonly campaignVerifiedViews: number;
  readonly creatorVerifiedViews: number;
  readonly pendingReviewCount: number;
}

export interface CutStoryAudienceContent {
  readonly title: string;
  readonly description: string;
  readonly footnote: string;
}

/** A cut on the editor timeline: where it starts and how wide it is, as percentages of the track. */
export interface CutSegmentItem {
  readonly clipId: string;
  readonly startPercent: number;
  readonly widthPercent: number;
  readonly timecode: string;
}

/** One frame on the footage strip: which shot and how it is framed. */
export interface CutStoryFrameItem {
  readonly imageSrc: string;
  readonly position: string;
}

export type HowItWorksVisualKey =
  | 'creator-campaign'
  | 'creator-clips'
  | 'creator-payout'
  | 'brand-create'
  | 'brand-review'
  | 'brand-escrow';

export interface HowItWorksStepItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly visual: HowItWorksVisualKey;
}

export interface HowItWorksAudienceContent {
  readonly title: string;
  readonly steps: readonly HowItWorksStepItem[];
}

/** A campaign card in the "Pilih campaign" stage, with enough data to derive its remaining budget. */
export interface HowItWorksCampaignRowItem {
  readonly id: string;
  readonly brandName: string;
  readonly brandInitials: string;
  readonly title: string;
  readonly category: string;
  readonly cpm: number;
  readonly budget: number;
  readonly verifiedViews: number;
  readonly imageSrc: string;
  readonly imagePosition: string;
}

/** A field in the brand setup demo that starts as a placeholder and is then filled in. */
export interface HowItWorksSetupValueProps {
  readonly value: string;
  readonly placeholder: string;
  readonly isFilled: boolean;
  readonly className?: string;
}

/** The two decisions the review demo makes; rejecting exists in the product but is not acted out. */
export type HowItWorksReviewDecision = 'approve' | 'revision';

/** A clip waiting in the brand's review queue, and the decision the demo makes on it. */
export interface HowItWorksReviewItem {
  readonly id: string;
  readonly clip: LandingClipItem;
  readonly submittedLabel: string;
  readonly decision: HowItWorksReviewDecision;
  readonly note: string | null;
}

/** Where the review demo is: which clip is in focus, which one has a button pressed, how many are decided. */
export interface ReviewQueueState {
  readonly focusIndex: number;
  readonly pressingIndex: number;
  readonly decidedCount: number;
}

export interface HowItWorksReviewDecisionPanelProps {
  readonly item: HowItWorksReviewItem;
  readonly isPressing: boolean;
  readonly isDecided: boolean;
}

/** The status a queued clip shows, and the text colour that goes with it. */
export interface ReviewRowStatus {
  readonly label: string;
  readonly toneClass: string;
}

export interface HowItWorksReviewQueueRowProps {
  readonly item: HowItWorksReviewItem;
  readonly isFocused: boolean;
  readonly isDecided: boolean;
}

/** One slice of spent budget: a named clip with its views, or every other clip summed. */
export interface BudgetSegmentItem {
  readonly id: string;
  readonly label: string;
  readonly cost: number;
  /** Share of the whole campaign budget, 0 to 100, unrounded so the slices add up. */
  readonly budgetShare: number;
  readonly clip: LandingClipItem | null;
}

export interface HowItWorksBudgetBarProps {
  readonly segments: readonly BudgetSegmentItem[];
  readonly isDrawn: boolean;
  readonly isFinished: boolean;
  readonly spentPercent: number;
  readonly remainingPercent: number;
  readonly className?: string;
}

export interface HowItWorksBudgetRowProps {
  readonly segment: BudgetSegmentItem;
  readonly index: number;
  readonly isDrawn: boolean;
}

/** A small still of a clip, cropped and zoomed the same way as the clip's own frame. */
export interface ClipThumbnailProps {
  readonly clip: LandingClipItem;
  readonly className?: string;
}

/** A staged product demo: the element to watch for visibility, and the stage it has reached. */
export interface StagedSequence<TElement extends Element> {
  readonly targetRef: RefObject<TElement | null>;
  readonly stage: number;
}

/** Where a card rests in the browsing deck: in front, or peeking out behind it. */
export interface DeckCardMotion {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotate: number;
  readonly brightness: number;
  readonly zIndex: number;
}

/**
 * Framer Motion target for a card resting in the deck. A type alias rather than an interface,
 * because Motion's target type has an index signature that only alias types satisfy implicitly.
 */
export type DeckCardTarget = {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotate: number;
  readonly filter: string;
  readonly zIndex: number;
};

/** Framer Motion keyframes for the card just passed: out to the left, then back in behind the deck. */
export type DeckCycleKeyframes = {
  readonly x: number[];
  readonly y: number[];
  readonly scale: number[];
  readonly rotate: number[];
  readonly filter: string[];
  readonly zIndex: number;
};

export interface HowItWorksCampaignCardProps {
  readonly campaign: HowItWorksCampaignRowItem;
  readonly isPressing: boolean;
  readonly isJoined: boolean;
}

/** A video on the clipper's own account, shown in the submission video picker. */
export interface HowItWorksRecentVideoItem {
  readonly id: string;
  readonly imageSrc: string;
  readonly imagePosition: string;
  readonly postedLabel: string;
  readonly isCampaignClip: boolean;
}

export interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

/** SVG paths and point positions for a single-series line chart. */
export interface ChartGeometry {
  readonly points: readonly ChartPoint[];
  readonly linePath: string;
  readonly areaPath: string;
  readonly baselineY: number;
}

export interface HowItWorksStepSelection {
  readonly audience: AudienceType;
  readonly index: number;
}

export interface BenefitCalculatorContent {
  readonly title: string;
  readonly description: string;
  readonly resultLabel: string;
  readonly sliderLabel: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly defaultValue: number;
  readonly minLabel: string;
  readonly maxLabel: string;
  readonly rateNote: string;
}

export interface BenefitCardContent {
  readonly title: string;
  readonly description: string;
}

export interface BenefitAudienceContent {
  readonly title: string;
  readonly subtitle: string;
  readonly calculator: BenefitCalculatorContent;
  readonly reach: BenefitCardContent;
  readonly payout: BenefitCardContent;
}

export interface BenefitReachExample {
  readonly handle: string;
  readonly views: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface StatementAudienceContent {
  readonly text: string;
}

export interface ClosingCtaAudienceContent {
  readonly title: string;
  readonly description: string;
  readonly primaryLabel: string;
  readonly primaryHref: string;
  readonly secondaryLabel: string;
  readonly secondaryHref: string;
}

export interface FaqItem {
  readonly id: number;
  readonly question: string;
  readonly answer: string;
}

export interface FaqHeaderContent {
  readonly title: string;
  readonly subtitle: string;
  readonly fullFaqLabel: string;
}

export interface FaqAudienceContent {
  readonly header: FaqHeaderContent;
  readonly items: readonly FaqItem[];
}

export interface HomeNavbarProps {
  readonly activeAudience: AudienceType;
  readonly onAudienceChange: (audience: AudienceType) => void;
  readonly className?: string;
}

export interface AudienceSwitchProps {
  readonly activeAudience: AudienceType;
  readonly onAudienceChange: (audience: AudienceType) => void;
  readonly className?: string;
}

export interface HomeHeroProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface HomeTrustStripProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface HomeTrustStripIllustrationProps {
  readonly visual: TrustStripVisualKey;
  readonly delaySeconds: number;
  readonly isVisible: boolean;
  readonly isReducedMotion: boolean;
  readonly className?: string;
}

export interface HeroClipStackProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface HeroAudienceChipsProps {
  readonly className?: string;
}

export interface ClipFrameProps {
  readonly clip: LandingClipItem;
  readonly isPlaying?: boolean;
  readonly isPriority?: boolean;
  /** How far into its 9s loop the clip starts, so neighbouring clips never play in sync. */
  readonly playbackOffsetSeconds?: number;
  readonly className?: string;
}

/** One burned-in caption word and when it pops in after the loop starts. */
export interface CaptionWordItem {
  readonly word: string;
  readonly delaySeconds: number;
}

export interface LightLeakProps {
  readonly className?: string;
}

export interface HomeClipCutStoryProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface CutStoryTimelineProps {
  readonly className?: string;
}

export interface HomeHowItWorksProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface HowItWorksStageProps {
  readonly visual: HowItWorksVisualKey;
  readonly className?: string;
}

/** Shared by the six Cara Kerja stage panels, which take no data from outside. */
export interface HowItWorksVisualProps {
  readonly className?: string;
}

export interface HowItWorksStepButtonProps {
  readonly step: HowItWorksStepItem;
  readonly stepNumber: number;
  readonly isActive: boolean;
  readonly isAutoPlaying: boolean;
  readonly isReducedMotion: boolean;
  readonly onSelect: (index: number) => void;
  readonly onProgressComplete: () => void;
}

export interface HomeBenefitsProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface BenefitCalculatorCardProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface BenefitReachCardProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface BenefitPayoutCardProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

/** Shared by the audience-specific visuals inside the Benefit cards. */
export interface BenefitVisualProps {
  readonly className?: string;
}

export interface HomeStatementProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface StatementWordProps {
  readonly word: string;
  readonly progress: MotionValue<number>;
  readonly range: readonly [number, number];
}

export interface StatementWallColumnProps {
  readonly images: readonly string[];
  readonly progress: MotionValue<number>;
  readonly direction: 1 | -1;
}

export interface HomeFaqProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface HomeClosingCtaProps {
  readonly activeAudience: AudienceType;
  readonly className?: string;
}

export interface HomeFooterProps {
  readonly className?: string;
}

export interface UseMagneticHoverOptions {
  readonly maxPull?: number;
  readonly strength?: number;
}
