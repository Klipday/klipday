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
  FaqAudienceContent,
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
  TrustStripItem,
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
      'Dapatkan penghasilan modal potong video brand, lalu posting di akun sosial mediamu. Mulai 0 followers tetap bisa ikut dan dibayar per 1.000 views yang kamu hasilkan.',
    navbarCtaLabel: 'Mulai Ngeklip',
    primaryCtaLabel: 'Mulai Ngeklip Gratis',
    primaryCtaHref: '/signup?role=creator',
    secondaryCtaLabel: 'Lihat Cara Kerja',
    secondaryCtaHref: '#cara-kerja',
  },
  brand: {
    headlineLines: ['Viral Everyday', 'Cuan Everyday'],
    subcopy:
      'Stop bakar budget di iklan yang dilewatin dalam 2 detik atau KOL mahal tanpa jaminan hasil. Upload satu video dan brief, clipper yang potong dan sebar ke FYP. Kamu hanya bayar per 1.000 views dari klip yang kamu setujui.',
    navbarCtaLabel: 'Buat Campaign',
    primaryCtaLabel: 'Buat Campaign Sekarang',
    primaryCtaHref: '/signup?role=brand',
    secondaryCtaLabel: 'Simulasi Budget dan Views',
    secondaryCtaHref: '#benefit',
  },
} as const;

export const HOME_TRUST_STRIP_CONTENT: Record<AudienceType, readonly TrustStripItem[]> = {
  creator: [
    {
      id: 'creator-trust-followers',
      title: 'Mulai dari 0 followers',
      visual: 'creator-followers',
    },
    {
      id: 'creator-trust-materials',
      title: 'Bahan video siap dari brand',
      visual: 'creator-materials',
    },
    {
      id: 'creator-trust-pooled',
      title: 'Views semua klip digabung',
      visual: 'creator-pooled',
    },
    {
      id: 'creator-trust-withdraw',
      title: 'Tarik saldo mulai Rp50.000',
      visual: 'creator-withdraw',
    },
  ],
  brand: [
    {
      id: 'brand-trust-cpm',
      title: 'Mulai Rp1.000 per 1.000 views',
      visual: 'brand-cpm',
    },
    {
      id: 'brand-trust-curation',
      title: 'Kurasi klip sebelum dihitung',
      visual: 'brand-curation',
    },
    {
      id: 'brand-trust-reach',
      title: 'Tersebar organik di banyak akun',
      visual: 'brand-reach',
    },
    {
      id: 'brand-trust-refund',
      title: 'Sisa budget balik ke dompet',
      visual: 'brand-refund',
    },
  ],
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
    caption: 'Modal 2 juta, ini cara mulai jualan tanpa nekat resign',
    views: 352_481,
    imageSrc: LANDING_IMAGES.podcastHost,
    imageAlt: 'Klip podcast bisnis vertikal, host sedang menjelaskan di depan mikrofon',
    imagePosition: '50% 42%',
    imageScale: 1,
  },
  {
    id: 'hero-skincare',
    handle: '@nadaclips',
    caption: 'Stop beli serum mahal sebelum cek 1 kandungan ini',
    views: 84_210,
    imageSrc: LANDING_IMAGES.skincare,
    imageAlt: 'Klip ulasan serum lokal, kreator memegang botol serum ke arah kamera',
    imagePosition: '50% 45%',
    imageScale: 1,
  },
  {
    id: 'hero-gadget',
    handle: '@bayu.edit',
    caption: 'Headphone 1 jutaan yang bikin brand mahal ketar-ketir',
    views: 61_330,
    imageSrc: LANDING_IMAGES.gadget,
    imageAlt: 'Klip ulasan headphone, kreator menunjukkan headphone ke kamera',
    imagePosition: '50% 42%',
    imageScale: 1,
  },
] as const;

export const CUT_STORY_CONTENT: Record<AudienceType, CutStoryAudienceContent> = {
  creator: {
    title: 'Satu video panjang. Puluhan angle yang bisa kamu jual.',
    description:
      'Kamu nggak perlu bikin konten dari nol atau tampil di depan kamera. Ambil bahan dari brand, cari 30 detik paling memancing rasa penasaran, lalu ubah jadi klip FYP versimu. Selera hook kamu yang menentukan besarnya views.',
    footnote: 'Contoh ilustrasi. Satu episode 42 menit dipecah jadi empat klip berbeda oleh empat clipper.',
  },
  brand: {
    title: 'Satu video kamu. Banyak angle baru yang menembus FYP.',
    description:
      'Tim internal biasanya cuma sempat potong satu atau dua versi di akun brand. Di Klipday, tiap clipper membedah video yang sama dengan hook berbeda dan mempostingnya di akun mereka sendiri, menjangkau audiens baru yang belum follow akunmu.',
    footnote: 'Contoh ilustrasi. Satu rekaman 42 menit menghasilkan empat sudut pandang berbeda untuk empat segmen penonton.',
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
    caption: 'Modal 2 juta, ini cara mulai jualan tanpa nekat resign',
    views: 352_481,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip pertama dari podcast, host berbicara di depan mikrofon',
    imagePosition: '98% 36%',
    imageScale: 1.35,
  },
  {
    id: 'cut-2',
    handle: '@rara.klip',
    caption: '3 kesalahan jualan online yang bikin stok numpuk',
    views: 142_904,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip kedua dari podcast, tamu mendengarkan dengan serius',
    imagePosition: '44% 38%',
    imageScale: 1.5,
  },
  {
    id: 'cut-3',
    handle: '@nadaclips',
    caption: 'Jangan resign dulu sebelum kamu hitung angka ini',
    views: 98_115,
    imageSrc: LANDING_IMAGES.podcastWide,
    imageAlt: 'Potongan klip ketiga dari podcast, host menjelaskan sambil menggerakkan tangan',
    imagePosition: '91% 52%',
    imageScale: 1.25,
  },
  {
    id: 'cut-4',
    handle: '@bayu.edit',
    caption: 'Cara dapet pembeli pertama tanpa bakar duit di ads',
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
    title: 'Pilih bahan, potong, cair. Tiga langkah tanpa ribet.',
    steps: [
      {
        id: 'creator-pick',
        title: 'Pilih campaign yang bayarannya masuk akal',
        description:
          'Tarif per 1.000 views, sisa budget, brief, dan bahan video sudah terbuka di depan. Nggak perlu cari klien, nggak perlu tawar-menawar, dan nggak perlu tampil di kamera.',
        visual: 'creator-campaign',
      },
      {
        id: 'creator-post',
        title: 'Edit hook, posting, lalu kirim link',
        description:
          'Unggah klip ke akun TikTok, Reels, atau YouTube Shorts milikmu tanpa minimal followers, lalu pilih videonya di Klipday. Brand akan review dan menyetujui klip yang sesuai brief.',
        visual: 'creator-clips',
      },
      {
        id: 'creator-earn',
        title: 'Views dicatat otomatis, reward masuk saldo',
        description:
          'Setiap 00.00 WIB, sistem memperbarui views klip yang disetujui dan selalu mengunci angka tertinggi. Begitu campaign selesai dicek admin, reward masuk ke saldo dompet.',
        visual: 'creator-payout',
      },
    ],
  },
  brand: {
    title: 'Set brief sekali. Biarkan clipper yang sebar ke FYP.',
    steps: [
      {
        id: 'brand-setup',
        title: 'Upload materi, atur brief dan tarif CPM',
        description:
          'Cukup siapkan satu video panjang atau aset produk dan panduan singkat. Kamu sendiri yang menentukan tarif per 1.000 views mulai Rp1.000, batas views, serta total budget.',
        visual: 'brand-create',
      },
      {
        id: 'brand-review',
        title: 'Kurasi setiap klip sebelum mulai dihitung',
        description:
          'Kontrol brand tetap di tanganmu. Setujui klip yang tajam, minta revisi hingga 2 kali jika hook kurang pas, atau tolak yang melenceng dari brief tanpa keluar biaya sepeser pun.',
        visual: 'brand-review',
      },
      {
        id: 'brand-pay',
        title: 'Bayar murni untuk views yang terverifikasi',
        description:
          'Budget hanya terpotong sesuai views nyata klip yang kamu setujui dan tercatat setiap malam. Campaign selesai dan budget masih tersisa? Sisanya balik ke dompet Klipday kamu.',
        visual: 'brand-escrow',
      },
    ],
  },
} as const;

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
    title: 'Tahu persis berapa yang kamu dapat sebelum buka editor.',
    subtitle:
      'Semua angka terbuka dari awal. Tarif per 1.000 views, sisa budget terkunci, sampai total views gabungan semua klipmu.',
    calculator: {
      title: 'Simulasi reward dari klipmu',
      description:
        'Geser target views dan lihat estimasi penghasilanmu. Di satu campaign, views semua videomu yang disetujui digabung jadi satu total.',
      resultLabel: 'Estimasi reward',
      sliderLabel: 'Target total views',
      min: 10_000,
      max: 500_000,
      step: 10_000,
      defaultValue: 120_000,
      minLabel: '10 rb views',
      maxLabel: '500 rb views',
      rateNote: 'Tiap campaign menetapkan tarif per 1.000 views yang berbeda.',
    },
    reach: {
      title: 'Akun 0 followers? Tetap dibayar penuh.',
      description:
        'Algoritma FYP nggak peduli jumlah followers, begitu juga Klipday. Cukup berusia 18 tahun ke atas, pakai akun publik terverifikasi, dan fokus bikin hook yang menghentikan scroll.',
    },
    payout: {
      title: 'Tarik saldo mulai Rp50.000',
      description:
        'Cairkan penghasilan langsung ke rekening bank lokal atau dompet digital seperti DANA, GoPay, dan OVO atas namamu sendiri dengan riwayat transaksi yang transparan.',
    },
  },
  brand: {
    title: 'Setiap rupiah terikat ke views yang bisa kamu cek.',
    subtitle:
      'Berhenti menebak ROI seperti di endorse KOL. Kamu tentukan tarif per 1.000 views, kurasi kualitasnya, dan pantau realisasi budget tiap malam.',
    calculator: {
      title: 'Lihat jangkauan yang dibeli budgetmu',
      description:
        'Geser anggaran campaign untuk melihat estimasi views organik yang bisa kamu kunci di tarif contoh ini.',
      resultLabel: 'Estimasi views terverifikasi',
      sliderLabel: 'Budget campaign',
      min: 1_000_000,
      max: 50_000_000,
      step: 1_000_000,
      defaultValue: 10_000_000,
      minLabel: 'Rp1 jt',
      maxLabel: 'Rp50 jt',
      rateNote: 'Tarif di Klipday bisa kamu atur sendiri mulai Rp1.000 per 1.000 views.',
    },
    reach: {
      title: 'Satu video, banyak gaya hook',
      description:
        'Ada clipper yang main angle edukasi, perbandingan harga, sampai komedi. Kamu dapat banyak variasi konten tanpa biaya produksi tambahan.',
    },
    payout: {
      title: 'Budget aman di escrow, sisa dana balik ke dompet',
      description:
        'Dana terkunci selama campaign aktif agar clipper yakin berkarya. Setiap rupiah yang tidak terpakai oleh views valid kembali ke dompet brand saat campaign selesai.',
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

export const BENEFIT_PAYOUT_DESTINATIONS: readonly string[] = ['Rekening bank', 'Dompet digital'] as const;

export const HOME_STATEMENT_CONTENT: Record<AudienceType, StatementAudienceContent> = {
  creator: {
    text: 'Jam satu pagi kamu masih scroll FYP, dan kamu tahu persis detik mana yang bikin orang berhenti. Selama ini insting itu kamu buang gratis. Di Klipday, insting itu jadi penghasilan per 1.000 views.',
  },
  brand: {
    text: 'Iklan berbayar dilewatin dalam dua detik. Endorse KOL dibayar di muka, tapi viewsnya sering zonk. Di Klipday, budgetmu cuma keluar saat views organik benar-benar masuk.',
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

export const HOME_FAQ_CONTENT: Record<AudienceType, FaqAudienceContent> = {
  creator: {
    header: {
      title: 'Masih ragu sebelum mulai ngeklip?',
      subtitle: 'Jawaban jujur untuk pertanyaan yang paling sering ditanyakan creator baru.',
      fullFaqLabel: 'Baca FAQ lengkap',
    },
    items: [
      {
        id: 1,
        question: 'Apakah akun 0 followers benar-benar bisa ikut dan dibayar?',
        answer:
          'Ya, tidak ada minimal followers sama sekali. Syaratnya berusia minimal 18 tahun, akun media sosial bersifat publik, dan kepemilikan akun diverifikasi sekali saja lewat kode KD-XXXX di bio. Setelah terverifikasi, kode boleh langsung dihapus.',
      },
      {
        id: 2,
        question: 'Gimana kalau satu videoku belum tembus minimal views?',
        answer:
          'Di Klipday, views semua videomu yang disetujui dalam satu campaign digabung jadi satu total. Misalnya syarat minimal 10.000 views, tiga video dengan 4.000, 3.500, dan 2.500 views tetap dihitung lolos dan dibayar. Campaign bayar per video malah nggak pakai minimal views sama sekali.',
      },
      {
        id: 3,
        question: 'Apakah bahan videonya disediakan, atau saya harus syuting sendiri?',
        answer:
          'Tergantung campaignnya. Di campaign Clipping, bahan video dan brief sudah disiapkan brand, jadi kamu tinggal unduh materinya dan edit hook versimu sendiri. Di campaign UGC, kamu bikin konten sendiri soal produknya. Videonya tetap kamu posting di akun TikTok, Reels, atau YouTube Shorts milikmu.',
      },
      {
        id: 4,
        question: 'Apakah brand bisa kabur dan nggak bayar setelah klipku viral?',
        answer:
          'Tidak bisa. Brand wajib menyetor dan mengunci 100% budget campaign di Klipday sebelum campaign tayang. Campaign bayar per views otomatis ditutup untuk pendaftar baru saat sisa budget tinggal 10%. Di campaign bayar per video, begitu videomu terkirim slotnya langsung jadi milikmu, jadi nggak bisa diserobot creator lain selama nunggu review.',
      },
      {
        id: 5,
        question: 'Kapan views dihitung dan kapan saldo bisa ditarik?',
        answer:
          'Views klip yang disetujui diperbarui otomatis setiap hari pukul 00.00 WIB dan selalu memakai angka tertinggi yang pernah tercatat. Kalau campaignnya bayar per video, bayaranmu langsung tercatat begitu videomu disetujui. Setelah campaign selesai dan diaudit, reward masuk ke saldo dompet Klipday kamu.',
      },
      {
        id: 6,
        question: 'Berapa minimal tarik saldo dan bagaimana ketentuan komisi platform?',
        answer:
          'Minimal tarik saldo Rp50.000 ke rekening bank lokal atau dompet digital yang sudah diverifikasi atas namamu. Nantinya Klipday akan memberlakukan komisi platform 20% dari setiap penarikan saldo clipper. Sampai komisi itu mulai berlaku, saldo yang kamu tarik masih dibayarkan penuh.',
      },
    ],
  },
  brand: {
    header: {
      title: 'Pertanyaan penting sebelum pasang campaign',
      subtitle: 'Jawaban singkat soal biaya, kontrol kualitas, dan keamanan budget brand.',
      fullFaqLabel: 'Baca FAQ lengkap',
    },
    items: [
      {
        id: 1,
        question: 'Apa bedanya Klipday dengan TikTok Ads, Meta Ads, atau endorse KOL?',
        answer:
          'Iklan berbayar berhenti saat budget habis dan mudah dilewatin sebagai konten sponsor, sedangkan endorse KOL menuntut bayaran penuh di muka tanpa jaminan views. Di Klipday, video disebar secara organik oleh banyak creator, dan kamu hanya membayar video yang kamu setujui, entah per views nyata atau dengan harga tetap per video.',
      },
      {
        id: 2,
        question: 'Berapa tarif dan budget yang dibutuhkan?',
        answer:
          'Kalau bayar per views, tarif CPM mulai Rp1.000 per 1.000 views dan kamu sendiri yang atur batas views per clipper serta total budgetnya. Periodenya minimal 3 bulan. Kalau bayar per video untuk campaign UGC, tentukan harga per video mulai Rp50.000 dan jumlah video yang kamu butuhkan, lalu budgetnya tinggal dikali. Campaign ini cukup berjalan minimal 14 hari. Saldo bisa diisi mulai Rp50.000.',
      },
      {
        id: 3,
        question: 'Bagaimana jika ada klip yang melenceng dari citra brand saya?',
        answer:
          'Tidak ada klip yang mulai dihitung viewsnya sebelum kamu setujui. Di antrean kurasi, kamu bisa langsung menyetujui klip yang cocok, meminta revisi hingga 2 kali dengan catatan spesifik, atau menolak tanpa memotong budget sepeser pun.',
      },
      {
        id: 4,
        question: 'Bagaimana keamanan budget jika campaign sepi atau dana tidak habis?',
        answer:
          'Budget campaign disimpan aman di Klipday dan hanya terpotong untuk klip yang kamu setujui, sesuai views terverifikasinya atau harga per videonya. Jika campaign ditolak saat moderasi atau masih ada sisa dana saat campaign selesai, termasuk slot video yang tidak terisi, seluruh sisa budget kembali ke saldo dompet brand kamu.',
      },
      {
        id: 5,
        question: 'Video seperti apa yang paling cocok dijadikan materi campaign?',
        answer:
          'Podcast, rekaman live, demo produk, video ulasan, iklan brand, hingga dokumentasi di balik layar. Cukup unggah satu atau beberapa video sumber beserta brief singkat, lalu biarkan clipper memecahnya menjadi banyak sudut pandang pendek. Belum punya materi video sama sekali? Pilih campaign UGC dan biarkan creator membuat konten sendiri soal produkmu.',
      },
      {
        id: 6,
        question: 'Bagaimana Klipday memastikan views yang dibayar bukan palsu?',
        answer:
          'Semua klip wajib tayang di akun publik terverifikasi dan dipantau setiap hari pukul 00.00 WIB. Sebelum penyelesaian campaign, tim admin memeriksa video secara manual dan mendiskualifikasi video yang melanggar aturan atau memanipulasi views.',
      },
    ],
  },
} as const;

export const HOME_CLOSING_CTA_CONTENT: Record<AudienceType, ClosingCtaAudienceContent> = {
  creator: {
    title: 'Budget campaign lagi jalan. Ambil bagianmu sekarang.',
    description:
      'Daftar gratis dalam semenit, pilih campaign pertamamu, dan ubah insting FYP jadi penghasilan. Butuh masukan soal hook atau bingung mulai? Bahas bareng clipper lain di Discord Klipday.',
    primaryLabel: 'Mulai Ngeklip Gratis',
    primaryHref: '/signup?role=creator',
    secondaryLabel: 'Gabung Discord',
    secondaryHref: DEFAULT_DISCORD_INVITE_URL,
  },
  brand: {
    title: 'Ubah satu video jadi mesin views organik.',
    description:
      'Pasang campaign pertamamu dalam beberapa menit, atur tarif mulai Rp1.000 per 1.000 views, dan bayar hanya untuk views nyata. Ingin diskusi strategi brief dulu? Chat langsung tim Klipday.',
    primaryLabel: 'Buat Campaign Sekarang',
    primaryHref: '/signup?role=brand',
    secondaryLabel: 'Konsultasi via WhatsApp',
    secondaryHref: DEFAULT_WHATSAPP_SUPPORT_URL,
  },
} as const;

/** One line under the footer logo saying who Klipday is for and what it does between them. */
export const HOME_FOOTER_TAGLINE =
  'Brand bawa videonya, clipper bawa hooknya. Klipday catat setiap views dan amankan setiap bayarannya.';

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
