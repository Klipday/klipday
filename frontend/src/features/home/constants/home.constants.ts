import type { Transition } from 'framer-motion';
import type {
  AudienceOption,
  AudienceType,
  BenefitReachExample,
  BenefitAudienceContent,
  ClosingCtaAudienceContent,
  CutSegmentItem,
  CutStoryFrameItem,
  CutStoryAudienceContent,
  FaqHeaderContent,
  FaqItem,
  FooterLinkColumn,
  HeroAudienceContent,
  HowItWorksAudienceContent,
  HowItWorksCampaignRowItem,
  HowItWorksRecentVideoItem,
  HowItWorksReviewDecision,
  HowItWorksReviewItem,
  LandingClipItem,
  LandingExampleCampaign,
  NavLinkItem,
  StatementAudienceContent,
} from '../types';

/** Example rate (Rupiah per 1.000 views) shared by every landing page illustration. */
export const CAMPAIGN_EXAMPLE_CPM = 12000;

/** How long each "Cara Kerja" step stays active before the next one takes over. */
export const HOW_IT_WORKS_STEP_DURATION_SECONDS = 6.5;

const LANDING_FOCUS_RING_CLASS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]';

/** The one crimson action on the page. A tinted shadow and inner highlight make it feel pressable without a neon glow. */
export const LANDING_PRIMARY_BUTTON_CLASS = `inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#E11D48] px-6 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_32px_-12px_rgba(225,29,72,0.7)] transition-[background-color,transform] duration-200 hover:bg-[#F43F5E] active:scale-[0.98] ${LANDING_FOCUS_RING_CLASS}`;

export const LANDING_SECONDARY_BUTTON_CLASS = `inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/[0.12] bg-white/[0.03] px-6 text-[15px] font-medium text-zinc-200 transition-[background-color,border-color,color,transform] duration-200 hover:border-white/25 hover:bg-white/[0.06] hover:text-white active:scale-[0.98] ${LANDING_FOCUS_RING_CLASS}`;

/** Section headline: medium weight with tight tracking, never bold. */
export const LANDING_SECTION_TITLE_CLASS =
  'font-display text-[clamp(2rem,3.7vw,3.1rem)] font-medium leading-[1.06] tracking-[-0.04em] text-white';

export const LANDING_SECTION_BODY_CLASS = 'text-base leading-relaxed text-zinc-400 sm:text-[17px]';

/** Glass surface shared by the floating product cards in the hero. */
export const LANDING_FLOATING_CARD_CLASS =
  'rounded-2xl border border-white/10 bg-zinc-900/75 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_60px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl';

/** Product panel shown on the Cara Kerja stage, the same glass as the hero cards but larger. */
export const LANDING_STAGE_CARD_CLASS =
  'w-full rounded-2xl border border-white/10 bg-zinc-900/80 p-5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl';

export const DEFAULT_DISCORD_INVITE_URL = 'https://discord.gg/zzMgga7eZ';
export const DEFAULT_WHATSAPP_SUPPORT_URL = 'https://wa.me/628998732627';

/** Local landing photos, generated with Nano Banana 3 for this page. Everyone in them is fictional. */
export const LANDING_IMAGES = {
  lightLeak: '/assets/images/landing/light-leak.webp',
  podcastWide: '/assets/images/landing/podcast-wide.webp',
  podcastHost: '/assets/images/landing/podcast-host.webp',
  skincare: '/assets/images/landing/skincare-review.webp',
  gadget: '/assets/images/landing/gadget-review.webp',
  creatorSetup: '/assets/images/landing/creator-setup.webp',
  wallStreetFood: '/assets/images/landing/wall-street-food.webp',
  wallRainCommute: '/assets/images/landing/wall-rain-commute.webp',
  wallWarungKopi: '/assets/images/landing/wall-warung-kopi.webp',
  wallNightMarket: '/assets/images/landing/wall-night-market.webp',
  wallUnboxing: '/assets/images/landing/wall-unboxing.webp',
} as const;

export const HOME_NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Cara Kerja', href: '#cara-kerja' },
  { label: 'Benefit', href: '#benefit' },
  { label: 'FAQ', href: '#faq' },
] as const;

export const AUDIENCE_OPTIONS: readonly AudienceOption[] = [
  { value: 'creator', label: 'Creator' },
  { value: 'brand', label: 'Brand' },
] as const;

export const HOME_HERO_CONTENT: Record<AudienceType, HeroAudienceContent> = {
  creator: {
    headlineLines: ['Klip Everyday', 'Cuan Everyday'],
    subcopy:
      'Dari podcast dua jam, yang bikin orang berhenti scroll paling cuma semenit. Tugasmu nemuin semenit itu. Brand bayar tiap 1.000 views yang masuk, walau akunmu baru dibikin kemarin.',
    primaryCtaLabel: 'Mulai Ngeklip',
    primaryCtaHref: '/signup',
    secondaryCtaLabel: 'Lihat cara kerja',
    secondaryCtaHref: '#cara-kerja',
    ctaNote: 'Gratis daftar. Nggak ada minimal followers.',
  },
  brand: {
    headlineLines: ['Viral Everyday', 'Cuan Everyday'],
    subcopy:
      'Podcast atau video produk yang udah kamu upload masih nyimpen banyak momen buat FYP. Clipper yang motong dan posting di akun mereka. Kamu bayar per 1.000 views yang beneran masuk.',
    primaryCtaLabel: 'Buat Campaign',
    primaryCtaHref: '/signup',
    secondaryCtaLabel: 'Lihat cara kerja',
    secondaryCtaHref: '#cara-kerja',
    ctaNote: 'Rate mulai Rp1.000 per 1.000 views. Sisa budget balik ke dompet.',
  },
} as const;

/** Fictional campaign. Every Rupiah figure on the page is derived from it with floor(views / 1000) * cpm. */
export const LANDING_EXAMPLE_CAMPAIGN: LandingExampleCampaign = {
  brandName: 'Ruang Usaha Podcast',
  brandInitials: 'RU',
  title: 'Clipping Ruang Usaha Eps. 42',
  cpm: CAMPAIGN_EXAMPLE_CPM,
  budget: 25_000_000,
  campaignVerifiedViews: 1_284_930,
  creatorVerifiedViews: 352_481,
  pendingReviewCount: 5,
} as const;

export const HERO_CLIPS: readonly LandingClipItem[] = [
  {
    id: 'hero-podcast',
    handle: '@dimas.cuts',
    caption: 'Modal dua juta juga bisa mulai jualan',
    views: 352_481,
    imageSrc: LANDING_IMAGES.podcastHost,
    imageAlt: 'Klip podcast bisnis vertikal, host sedang menjelaskan di depan mikrofon',
    imagePosition: '50% 42%',
    imageScale: 1,
  },
  {
    id: 'hero-skincare',
    handle: '@nadaclips',
    caption: 'Serum lokal yang lagi rame dibahas',
    views: 84_210,
    imageSrc: LANDING_IMAGES.skincare,
    imageAlt: 'Klip ulasan serum lokal, kreator memegang botol serum ke arah kamera',
    imagePosition: '50% 45%',
    imageScale: 1,
  },
  {
    id: 'hero-gadget',
    handle: '@bayu.edit',
    caption: 'Headphone sejutaan, worth it nggak?',
    views: 61_330,
    imageSrc: LANDING_IMAGES.gadget,
    imageAlt: 'Klip ulasan headphone, kreator menunjukkan headphone ke kamera',
    imagePosition: '50% 42%',
    imageScale: 1,
  },
] as const;

export const CUT_STORY_CONTENT: Record<AudienceType, CutStoryAudienceContent> = {
  creator: {
    title: 'Nggak ada dua clipper yang motong di detik yang sama.',
    description:
      'Dari podcast 42 menit ini, ada yang ambil bagian modal dua juta, ada yang ambil soal resign. Selera kamu yang nentuin klip mana yang jalan.',
    footnote: 'Contoh ilustrasi. Satu podcast 42 menit, empat klip dari empat clipper.',
  },
  brand: {
    title: 'Kamu lihat satu video. Clipper lihat empat klip di dalamnya.',
    description:
      'Tiap clipper posting di akunnya sendiri pakai hook versinya. Produkmu muncul di depan penonton yang belum tentu follow akun brand kamu.',
    footnote: 'Contoh ilustrasi. Satu podcast 42 menit, empat klip dari empat clipper.',
  },
} as const;

/** Total length of the example footage on the editor timeline. */
export const CUT_STORY_FOOTAGE_DURATION_SECONDS = 2538;

/** Gap between caption words popping in, close to the pace of speech. */
export const CLIP_CAPTION_WORD_STEP_SECONDS = 0.2;

/** Latest a caption word may pop in; the CSS loop hides words for its last ~1s (see index.css). */
export const CLIP_CAPTION_BUILD_MAX_SECONDS = 1;

/** Start points in the 9s clip loop for the hero phones, so the three never move in sync. */
export const HERO_CLIP_PLAYBACK_OFFSETS = { front: 0, left: 3, right: 6 } as const;

/** Largest tilt of the hero stack toward the pointer, in degrees. */
export const HERO_TILT_MAX_DEGREES = 5;

/** How far each hero layer shifts with the pointer; cards shift more, so they read as closer. */
export const HERO_PHONE_DEPTH_PX = 6;
export const HERO_CARD_DEPTH_PX = 18;

/** Frames on the footage strip: mostly the wide two camera shot, with cuts to the host close up like a real multicam podcast. */
export const CUT_STORY_FRAMES: readonly CutStoryFrameItem[] = [
  { imageSrc: LANDING_IMAGES.podcastWide, position: '20% 45%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '60% 45%' },
  { imageSrc: LANDING_IMAGES.podcastHost, position: '50% 40%' },
  { imageSrc: LANDING_IMAGES.podcastHost, position: '50% 48%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '40% 50%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '85% 45%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '50% 45%' },
  { imageSrc: LANDING_IMAGES.podcastHost, position: '50% 44%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '70% 50%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '30% 45%' },
  { imageSrc: LANDING_IMAGES.podcastHost, position: '50% 40%' },
  { imageSrc: LANDING_IMAGES.podcastWide, position: '55% 48%' },
] as const;

export const CUT_STORY_CLIPS: readonly LandingClipItem[] = [
  {
    id: 'cut-1',
    handle: '@dimas.cuts',
    caption: 'Modal dua juta juga bisa mulai jualan',
    views: 352_481,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip pertama dari podcast, host berbicara di depan mikrofon',
    imagePosition: '98% 36%',
    imageScale: 1.35,
  },
  {
    id: 'cut-2',
    handle: '@rara.klip',
    caption: 'Kesalahan jualan online paling sering',
    views: 142_904,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip kedua dari podcast, tamu mendengarkan dengan serius',
    imagePosition: '44% 38%',
    imageScale: 1.5,
  },
  {
    id: 'cut-3',
    handle: '@nadaclips',
    caption: 'Jangan resign dulu sebelum dengar ini',
    views: 98_115,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip ketiga dari podcast, host menjelaskan sambil menggerakkan tangan',
    imagePosition: '91% 52%',
    imageScale: 1.25,
  },
  {
    id: 'cut-4',
    handle: '@bayu.edit',
    caption: 'Cara dapet pembeli pertama tanpa iklan',
    views: 61_330,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip keempat dari podcast, close up wajah host',
    imagePosition: '97% 33%',
    imageScale: 2,
  },
] as const;

/** Gap between the cut clips' start points in the 9s clip loop, so the four play out of sync. */
export const CUT_STORY_PLAYBACK_STEP_SECONDS = 2.25;

/** Share of the scroll timeline a clip takes to rise out of its cut. */
export const CUT_STORY_REVEAL_DURATION = 0.14;

/** Where each revealed clip settles on desktop: turned toward the centre like a curved wall of screens. */
export const CUT_STORY_ARC_DEGREES: readonly number[] = [14, 5, -5, -14] as const;

export const CUT_STORY_SEGMENTS: readonly CutSegmentItem[] = [
  { clipId: 'cut-1', startPercent: 8, widthPercent: 7, timecode: '03:23' },
  { clipId: 'cut-2', startPercent: 31, widthPercent: 6, timecode: '13:07' },
  { clipId: 'cut-3', startPercent: 55, widthPercent: 8, timecode: '23:16' },
  { clipId: 'cut-4', startPercent: 78, widthPercent: 6, timecode: '33:00' },
] as const;

export const CUT_STORY_SOURCE_LABEL = 'Video dari brand, Ruang Usaha Eps. 42';

/** Where the playhead rests when motion is reduced: past every cut, so all four clips are shown. */
export const CUT_STORY_RESTING_PROGRESS = 0.84;

export const CUT_STORY_RULER_LABELS: readonly string[] = [
  '00:00',
  '08:00',
  '16:00',
  '24:00',
  '32:00',
  '42:18',
] as const;

export const HOME_HOW_IT_WORKS_CONTENT: Record<AudienceType, HowItWorksAudienceContent> = {
  creator: {
    title: 'Dari nemu campaign sampai saldo masuk, jalannya kayak gini.',
    steps: [
      {
        id: 'creator-pick',
        title: 'Pilih campaign',
        description:
          'Tiap campaign nulis bayarannya di depan, lengkap sama sisa budget dan briefnya. Bahan videonya udah disiapin brand.',
        visual: 'creator-campaign',
      },
      {
        id: 'creator-post',
        title: 'Posting di akunmu, kirim linknya',
        description:
          'Klipnya tayang di akun kamu sendiri. Habis posting, tempel linknya di Klipday biar brand bisa review.',
        visual: 'creator-clips',
      },
      {
        id: 'creator-earn',
        title: 'Views dicek tiap tengah malam',
        description:
          'Jam 00.00 WIB views klip yang disetujui diperbarui. Begitu campaign selesai dicek admin, rewardnya masuk saldo.',
        visual: 'creator-payout',
      },
    ],
  },
  brand: {
    title: 'Kamu atur briefnya sekali, terus tinggal milih klip yang masuk.',
    steps: [
      {
        id: 'brand-setup',
        title: 'Upload video, tulis brief',
        description:
          'Cukup satu video panjang dan brief pendek. Bayaran per 1.000 views kamu atur sendiri, mulai Rp1.000.',
        visual: 'brand-create',
      },
      {
        id: 'brand-review',
        title: 'Pilih klip yang tayang',
        description:
          'Nggak ada klip yang dihitung sebelum kamu setujui. Yang kurang pas bisa diminta revisi, yang melenceng dari brief tinggal ditolak.',
        visual: 'brand-review',
      },
      {
        id: 'brand-pay',
        title: 'Bayar per 1.000 views',
        description:
          'Budget kepakai sedikit demi sedikit, sesuai views klip yang kamu setujui. Sisanya balik ke dompet Klipday pas campaign selesai.',
        visual: 'brand-escrow',
      },
    ],
  },
} as const;

export const HOW_IT_WORKS_EYEBROW = 'Cara kerja';

/**
 * Example campaigns in the "Pilih campaign" deck, in browsing order: the clipper flips past two
 * and lands on the example campaign. Brands are fictional; remaining budget is derived from views.
 */
export const HOW_IT_WORKS_CAMPAIGN_ROWS: readonly HowItWorksCampaignRowItem[] = [
  {
    id: 'campaign-sonara',
    brandName: 'Sonara Audio',
    brandInitials: 'SA',
    title: 'Unboxing Headphone ANC',
    category: 'Teknologi',
    cpm: 15000,
    budget: 40_000_000,
    verifiedViews: 1_220_000,
    imageSrc: LANDING_IMAGES.gadget,
    imagePosition: '50% 34%',
  },
  {
    id: 'campaign-glowria',
    brandName: 'Glowria Skincare',
    brandInitials: 'GS',
    title: 'Review Serum Niacinamide',
    category: 'Kecantikan',
    cpm: 9000,
    budget: 15_000_000,
    verifiedViews: 466_000,
    imageSrc: LANDING_IMAGES.skincare,
    imagePosition: '50% 38%',
  },
  {
    id: 'campaign-ruang-usaha',
    brandName: LANDING_EXAMPLE_CAMPAIGN.brandName,
    brandInitials: LANDING_EXAMPLE_CAMPAIGN.brandInitials,
    title: LANDING_EXAMPLE_CAMPAIGN.title,
    category: 'Hiburan',
    cpm: LANDING_EXAMPLE_CAMPAIGN.cpm,
    budget: LANDING_EXAMPLE_CAMPAIGN.budget,
    verifiedViews: LANDING_EXAMPLE_CAMPAIGN.campaignVerifiedViews,
    imageSrc: LANDING_IMAGES.podcastWide,
    imagePosition: '62% 45%',
  },
] as const;

/** When the deck moves on, in ms after the panel appears: next card, last card, press join, joined. */
export const HOW_IT_WORKS_CAMPAIGN_STAGE_TIMES_MS: readonly number[] = [1500, 3000, 4100, 4400] as const;

/** How far each card behind the front one peeks out above it. */
export const HOW_IT_WORKS_DECK_PEEK_PX = 22;

/** Cards further back than this sit at the same spot as the last visible one. */
export const HOW_IT_WORKS_DECK_MAX_DEPTH = 2;

/** The furthest point a passed card swings out to before it tucks in behind the deck. */
export const HOW_IT_WORKS_DECK_SWING = { x: -330, y: 24, scale: 0.96, rotate: -14, brightness: 0.8 } as const;

/** Seconds a passed card takes to swing out and tuck back in; it drops behind the others halfway. */
export const HOW_IT_WORKS_DECK_CYCLE_SECONDS = 0.95;

/** How deck cards settle into a new resting place. */
export const HOW_IT_WORKS_DECK_SETTLE_TRANSITION: Transition = { type: 'spring', stiffness: 210, damping: 28 };

/** The passed card must drop behind the others at the far end of its swing, not while it slides back over them. */
export const HOW_IT_WORKS_DECK_CYCLE_TRANSITION: Transition = {
  default: { duration: HOW_IT_WORKS_DECK_CYCLE_SECONDS, times: [0, 0.45, 1], ease: [0.32, 0.72, 0, 1] },
  zIndex: { duration: 0, delay: HOW_IT_WORKS_DECK_CYCLE_SECONDS * 0.42 },
};

/** Steps of the real submission dialog, shown as the stepper in the "Kirim link" stage. */
export const HOW_IT_WORKS_SUBMIT_STEPS: readonly string[] = ['Brief', 'Akun', 'Video', 'Kirim'] as const;

/** Stepper positions in the "Kirim link" stage: picking a video, then sending it. */
export const HOW_IT_WORKS_SUBMIT_PICK_STEP_INDEX = 2;
export const HOW_IT_WORKS_SUBMIT_SEND_STEP_INDEX = 3;

/** When the submission moves on, in ms after the panel appears: video picked, send pressed, sent. */
export const HOW_IT_WORKS_SUBMIT_STAGE_TIMES_MS: readonly number[] = [1300, 2700, 3100] as const;

/** Latest videos on the clipper's own account; the campaign clip is the one picked. */
export const HOW_IT_WORKS_RECENT_VIDEOS: readonly HowItWorksRecentVideoItem[] = [
  {
    id: 'recent-campaign-clip',
    imageSrc: LANDING_IMAGES.podcastHost,
    imagePosition: '50% 40%',
    postedLabel: 'Hari ini',
    isCampaignClip: true,
  },
  {
    id: 'recent-night-market',
    imageSrc: LANDING_IMAGES.wallNightMarket,
    imagePosition: '50% 45%',
    postedLabel: '2 hari lalu',
    isCampaignClip: false,
  },
  {
    id: 'recent-street-food',
    imageSrc: LANDING_IMAGES.wallStreetFood,
    imagePosition: '50% 50%',
    postedLabel: '4 hari lalu',
    isCampaignClip: false,
  },
] as const;

export const HOW_IT_WORKS_SUBMIT_DETAILS = {
  accountLabel: 'Akun terverifikasi',
  statusLabel: 'Menunggu review brand',
} as const;

/**
 * Illustrative cumulative verified views of the example clip over its first seven daily syncs.
 * It ends exactly at the example campaign's creator views, so the reward below it adds up.
 */
export const HOW_IT_WORKS_REWARD_DAILY_VIEWS: readonly number[] = [
  21_408,
  73_915,
  148_260,
  219_734,
  284_102,
  329_557,
  LANDING_EXAMPLE_CAMPAIGN.creatorVerifiedViews,
] as const;

/** Drawing box of the views chart in the reward stage, in SVG units. */
export const HOW_IT_WORKS_CHART_BOX = { width: 340, height: 112, inset: 6, headroom: 1.12 } as const;

/** Recessive horizontal guides of the views chart, as shares of the plot height from the top. */
export const HOW_IT_WORKS_CHART_GRID_FRACTIONS: readonly number[] = [0, 0.5, 1] as const;

/** Seconds the views line takes to draw; the reward appears once it is done. */
export const HOW_IT_WORKS_CHART_DRAW_SECONDS = 1.4;

export const HOW_IT_WORKS_BRAND_SETUP_DETAILS = {
  footageLabel: 'Ruang Usaha Eps. 42',
  brief: 'Ambil momen paling seru, taruh hook di 3 detik pertama.',
  reviewNote: 'Dicek admin dulu sebelum tayang',
} as const;

/**
 * When the setup demo moves on, in ms after it comes into view: upload starts, upload done,
 * brief written, rate set, budget set, submit pressed, submitted.
 */
export const HOW_IT_WORKS_SETUP_STAGE_TIMES_MS: readonly number[] = [150, 1300, 1600, 2600, 3400, 4300, 4600] as const;

/** Setup stages, named, so the panel reads as the form it imitates. */
export const HOW_IT_WORKS_SETUP_STAGES = {
  uploading: 1,
  uploaded: 2,
  brief: 3,
  rate: 4,
  budget: 5,
  pressing: 6,
  submitted: 7,
} as const;

/** Seconds the footage upload bar takes to fill, ending just before the upload is marked done. */
export const HOW_IT_WORKS_SETUP_UPLOAD_SECONDS = 1.05;

/** Seconds the brief's placeholder takes to fade; the first word waits for it, so the two never overlap. */
export const HOW_IT_WORKS_SETUP_PLACEHOLDER_FADE_SECONDS = 0.2;

/** Where the example rate rests on the illustrative rate slider, as a share of its track. */
export const HOW_IT_WORKS_SETUP_RATE_POSITION = 0.58;

/** Clips arriving in the brand's review queue, in order, with the decision the demo makes on each. */
export const HOW_IT_WORKS_REVIEW_QUEUE: readonly HowItWorksReviewItem[] = [
  {
    id: 'review-dimas',
    clip: CUT_STORY_CLIPS[0],
    submittedLabel: 'Dikirim 2 jam lalu',
    decision: 'approve',
    note: null,
  },
  {
    id: 'review-bayu',
    clip: CUT_STORY_CLIPS[3],
    submittedLabel: 'Dikirim 3 jam lalu',
    decision: 'revision',
    note: 'Mulai dari kalimat kedua, biar hook lebih kena.',
  },
  {
    id: 'review-rara',
    clip: CUT_STORY_CLIPS[1],
    submittedLabel: 'Dikirim 5 jam lalu',
    decision: 'approve',
    note: null,
  },
] as const;

/** Stages each queued clip goes through: decision pressed, decision shown, next clip in focus. */
export const HOW_IT_WORKS_REVIEW_STAGES_PER_CLIP = 3;

/** When the review demo moves on, in ms after it comes into view, three stages per clip. */
export const HOW_IT_WORKS_REVIEW_STAGE_TIMES_MS: readonly number[] = [
  1100, 1400, 2000, 2700, 3000, 3900, 4500, 4800,
] as const;

export const HOW_IT_WORKS_REVIEW_STATUS_LABELS: Record<HowItWorksReviewDecision, string> = {
  approve: 'Disetujui',
  revision: 'Perlu revisi',
} as const;

/** How many clips the budget stage lists by name; every other approved clip is summed in one row. */
export const HOW_IT_WORKS_BUDGET_CLIP_COUNT = 3;

/** When the budget demo moves on, in ms after it comes into view: spending drawn, campaign finished. */
export const HOW_IT_WORKS_BUDGET_STAGE_TIMES_MS: readonly number[] = [200, 3000] as const;

/** Seconds between the spent budget slices drawing in, one per clip. */
export const HOW_IT_WORKS_BUDGET_SEGMENT_STAGGER_SECONDS = 0.45;

export const HOME_BENEFITS_CONTENT: Record<AudienceType, BenefitAudienceContent> = {
  creator: {
    title: 'Bayarannya bisa kamu hitung sebelum mulai ngedit.',
    subtitle: 'Rate per 1.000 views dan sisa budget kelihatan di tiap campaign, jadi kamu tahu worth it atau nggak.',
    calculator: {
      title: 'Kalau klipmu tembus segini',
      description: 'Geser ke views yang kamu targetin, angkanya langsung kelihatan.',
      resultLabel: 'Estimasi reward',
      sliderLabel: 'Total views klipmu',
      min: 10_000,
      max: 500_000,
      step: 10_000,
      defaultValue: 120_000,
    },
    reach: {
      title: 'Followers masih 0? Tetap dibayar.',
      description: 'Syaratnya umur 18 tahun dan akun publik yang udah diverifikasi. Jumlah followers nggak masuk hitungan.',
    },
    payout: {
      title: 'Tarik saldo mulai Rp50.000',
      description: 'Cairin ke rekening bank atau dompet digital atas nama kamu sendiri.',
    },
  },
  brand: {
    title: 'Tiap rupiah ada views yang bisa kamu cek.',
    subtitle: 'Budget dan rate kamu tentuin sendiri. Views tiap klip dicatat tiap malam, jadi kelihatan uangnya ke mana.',
    calculator: {
      title: 'Budget segini, perkiraan views segini',
      description: 'Geser budgetnya. Views asli tiap campaign bisa lebih atau kurang dari ini.',
      resultLabel: 'Perkiraan views',
      sliderLabel: 'Budget campaign',
      min: 1_000_000,
      max: 50_000_000,
      step: 1_000_000,
      defaultValue: 10_000_000,
    },
    reach: {
      title: 'Satu video, banyak gaya motong',
      description: 'Ada clipper yang bikin lucu, ada yang langsung bahas harga. Tiap gaya narik penonton yang beda.',
    },
    payout: {
      title: 'Sisa budget balik ke dompet',
      description:
        'Budget dikunci selama campaign jalan, jadi clipper yakin bakal dibayar. Yang nggak kepakai masuk lagi ke dompet Klipday pas campaign selesai.',
    },
  },
} as const;

/** The new account shown on the creator reach card. Fictional handle; views are an illustration. */
export const BENEFIT_REACH_EXAMPLE: BenefitReachExample = {
  handle: '@sekar.klip',
  views: 84_210,
  imageSrc: LANDING_IMAGES.creatorSetup,
  imageAlt: 'Kreator pemula menyiapkan HP di tripod buat rekam video pertamanya di kamar',
} as const;

/** Shown under the calculator so nobody reads the example rate as a promise. */
export const BENEFIT_CALCULATOR_RATE_NOTE = 'Tiap campaign punya rate sendiri.';

export const BENEFIT_PAYOUT_DESTINATIONS: readonly string[] = ['Rekening bank', 'Dompet digital'] as const;

export const HOME_STATEMENT_CONTENT: Record<AudienceType, StatementAudienceContent> = {
  creator: {
    text: 'Jam satu pagi kamu masih scroll FYP, dan kamu tahu persis detik mana yang bikin orang berhenti. Selama ini insting itu kamu kasih gratis. Di Klipday, insting itu dibayar per 1.000 views.',
  },
  brand: {
    text: 'Kamu pernah bayar iklan yang dilewatin dalam dua detik. Kamu pernah bayar KOL di depan, terus videonya sepi. Di Klipday, budget baru kepakai pas views beneran masuk.',
  },
} as const;

/** Columns of the dimmed clip wall behind the statement, each drifting at its own pace. */
export const STATEMENT_WALL_COLUMNS: readonly (readonly string[])[] = [
  [LANDING_IMAGES.wallStreetFood, LANDING_IMAGES.skincare, LANDING_IMAGES.wallRainCommute],
  [LANDING_IMAGES.wallWarungKopi, LANDING_IMAGES.podcastHost, LANDING_IMAGES.wallUnboxing],
  [LANDING_IMAGES.wallNightMarket, LANDING_IMAGES.gadget, LANDING_IMAGES.wallStreetFood],
  [LANDING_IMAGES.wallRainCommute, LANDING_IMAGES.wallWarungKopi, LANDING_IMAGES.skincare],
  [LANDING_IMAGES.wallUnboxing, LANDING_IMAGES.wallNightMarket, LANDING_IMAGES.podcastHost],
] as const;

/** How far (px) each clip wall column drifts over the statement's scroll. */
export const STATEMENT_WALL_DRIFT_PX = 120;

/** Share of the statement's scroll used to light the words; the rest holds the finished sentence. */
export const STATEMENT_REVEAL_END = 0.8;

export const HOME_FAQ_HEADER: FaqHeaderContent = {
  title: 'Yang sering ditanyain',
  subtitle: 'Jawaban singkatnya di sini. Versi lengkapnya ada di halaman FAQ.',
  fullFaqLabel: 'Baca FAQ lengkap',
} as const;

export const HOME_FAQS: readonly FaqItem[] = [
  {
    id: 1,
    question: 'Sebenarnya Klipday itu platform apa?',
    answer:
      'Tempat brand nyari clipper, dan clipper nyari bayaran. Brand pasang campaign lengkap sama brief, materi video, rate per 1.000 views, dan budget. Clipper bikin video pendek di TikTok, Instagram Reels, atau YouTube Shorts, terus dibayar dari views yang masuk.',
  },
  {
    id: 2,
    question: 'Akun sosial masih 0 followers apa beneran bisa ikutan?',
    answer:
      'Bisa banget. Nggak ada minimal followers. Yang penting umur kamu minimal 18 tahun, akunnya publik, dan udah terverifikasi lewat kode di bio.',
  },
  {
    id: 3,
    question: 'Gimana cara mulai cari cuan dari ngeklip?',
    answer:
      'Daftar gratis, terus hubungkan akun sosialmu pakai kode yang ditempel di bio. Setelah itu gabung ke campaign yang kamu suka. Bikin video sesuai brief, upload dulu ke akunmu, baru kirim linknya ke Klipday. Brand yang review, videomu bisa langsung disetujui atau diminta revisi.',
  },
  {
    id: 4,
    question: 'Kapan views dihitung dan kapan duitnya masuk?',
    answer:
      'Views video yang udah disetujui diperbarui tiap hari jam 00.00 WIB. Views semua videomu di satu campaign digabung jadi satu total, jadi minimal dan maksimal views berlaku buat total itu. Begitu campaign selesai dan dicek admin, rewardmu masuk ke saldo dompet.',
  },
  {
    id: 5,
    question: 'Berapa minimal tarik saldo dan ada potongannya nggak?',
    answer:
      'Minimal tarik saldo Rp50.000 ke rekening bank atau dompet digital yang udah diverifikasi admin. Nantinya Klipday bakal motong komisi platform 20% dari tiap penarikan clipper. Selama potongan itu belum berlaku, saldo kamu masih ditransfer utuh.',
  },
  {
    id: 6,
    question: 'Buat brand, budgetnya aman nggak?',
    answer:
      'Budget kamu disimpan di Klipday dan cuma dipakai buat bayar video yang kamu setujui. Campaign dicek admin dulu sebelum tayang, dan kalau ditolak budgetnya balik ke saldo dompet kamu. Sisa budget yang nggak kepakai juga balik ke dompet pas campaign selesai.',
  },
] as const;

export const HOME_CLOSING_CTA_CONTENT: Record<AudienceType, ClosingCtaAudienceContent> = {
  creator: {
    title: 'Mulai dari satu klip dulu.',
    description:
      'Klip pertama nggak harus sempurna, yang penting tayang dulu. Kalau mentok di hook, bahas aja bareng clipper lain di Discord.',
    primaryLabel: 'Mulai Ngeklip',
    primaryHref: '/signup',
    secondaryLabel: 'Gabung Discord',
    secondaryHref: DEFAULT_DISCORD_INVITE_URL,
  },
  brand: {
    title: 'Kasih video lamamu kesempatan kedua.',
    description:
      'Pasang campaign pakai video yang udah kamu punya. Clipper yang motong, kamu tinggal milih klip mana yang tayang.',
    primaryLabel: 'Buat Campaign',
    primaryHref: '/signup',
    secondaryLabel: 'Tanya Tim Klipday',
    secondaryHref: DEFAULT_WHATSAPP_SUPPORT_URL,
  },
} as const;

/** One line under the footer logo saying who Klipday is for and what it does between them. */
export const HOME_FOOTER_TAGLINE =
  'Brand bawa videonya, clipper bawa instingnya. Klipday yang catat views tiap klip dan ngurus bayarannya.';

export const HOME_FOOTER_COLUMNS: readonly FooterLinkColumn[] = [
  {
    title: 'Platform',
    links: [
      { label: 'Cara Kerja', href: '#cara-kerja' },
      { label: 'Benefit', href: '#benefit' },
      { label: 'Masuk', href: '/signin' },
      { label: 'Daftar Akun', href: '/signup' },
    ],
  },
  {
    title: 'Bantuan',
    links: [
      { label: 'FAQ', href: '/faq' },
      { label: 'Peraturan Platform', href: '/peraturan' },
      { label: 'Komunitas Discord', href: DEFAULT_DISCORD_INVITE_URL, isExternal: true },
      { label: 'Kontak Support', href: DEFAULT_WHATSAPP_SUPPORT_URL, isExternal: true },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Syarat dan Ketentuan', href: '/syarat-ketentuan' },
      { label: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
    ],
  },
] as const;
