import type {
  AudienceType,
  AutomatedPayoutCampaignRow,
  BenefitAudienceContent,
  BottomBannerAudienceContent,
  BrandEscrowClipRowItem,
  BrandMultiplierClipItem,
  FaqHeaderContent,
  FaqItem,
  FooterLinkColumn,
  HeroAudienceContent,
  HeroPayoutShareCardItem,
  HeroVideoClipStageItem,
  HowItWorksAudienceContent,
  ManifestoAudienceContent,
  NavLinkItem,
  VerticalClipCardItem,
} from '../types';

/** Example rate (Rupiah per 1.000 views) shared by every landing page illustration. */
export const CAMPAIGN_EXAMPLE_CPM = 12000;

export const HOME_NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Cara Kerja', href: '#cara-kerja' },
  { label: 'Benefit', href: '#benefit' },
  { label: 'FAQ', href: '#faq' },
] as const;

export const HOME_HERO_CONTENT: Record<AudienceType, HeroAudienceContent> = {
  creator: {
    headlineLead: 'Klip Everyday.',
    headlineHighlight: 'Cuan Everyday.',
    subcopy:
      'Ambil bahan video dari brand, potong bagian paling seru, terus post ke TikTok. Tiap 1.000 views ada bayarannya, walau akunmu masih 0 followers.',
    ctaLabel: 'Mulai Ngeklip',
    ctaHref: '/signup',
    trustPill: 'Budget brand dikunci aman, cair mulai Rp50.000, tanpa minimal followers',
  },
  brand: {
    headlineLead: 'Viral Everyday.',
    headlineHighlight: 'Cuan Everyday.',
    subcopy:
      'Ratusan clipper bantu ramein produkmu di TikTok dengan berbagai gaya konten. Kamu cuma bayar tiap 1.000 views asli.',
    ctaLabel: 'Buat Campaign',
    ctaHref: '/signup',
    trustPill: 'Budget tersimpan aman di Rekber Klipday, bayar hanya penayangan asli, sisa saldo otomatis kembali',
  },
} as const;

export const HERO_LEFT_VIDEO_CLIPS: readonly HeroVideoClipStageItem[] = [
  {
    id: 'clip-outer',
    handle: '@podcast_bisnis',
    sizeClassName:
      'hidden md:flex md:w-[130px] md:h-[190px] lg:w-[132px] lg:h-[194px] xl:w-[168px] xl:h-[244px]',
    imageSrc:
      'https://images.unsplash.com/photo-1581368135153-a506cf13b1e1?auto=format&fit=crop&crop=faces&w=360&h=520&q=75',
    caption: 'Jualan online itu soal konsisten',
    progress: '38%',
    delay: 0,
  },
  {
    id: 'clip-middle',
    handle: '@adit_clip',
    sizeClassName:
      'flex w-[98px] h-[144px] sm:w-[136px] sm:h-[198px] md:w-[114px] md:h-[166px] lg:w-[114px] lg:h-[168px] xl:w-[142px] xl:h-[206px]',
    imageSrc:
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&crop=faces&w=320&h=460&q=75',
    caption: 'Kerja remote itu capek juga',
    progress: '62%',
    delay: 0.25,
  },
  {
    id: 'clip-inner',
    handle: '@maya_cut',
    sizeClassName:
      'hidden lg:flex lg:w-[98px] lg:h-[144px] xl:w-[116px] xl:h-[168px]',
    imageSrc:
      'https://images.unsplash.com/photo-1590650046871-92c887180603?auto=format&fit=crop&crop=faces&w=280&h=400&q=75',
    caption: 'Ngopi tiap hari bikin boros',
    progress: '24%',
    delay: 0.5,
  },
] as const;

export const HERO_RIGHT_PAYOUT_CARDS: readonly HeroPayoutShareCardItem[] = [
  {
    id: 'payout-inner',
    handle: '@fajar_edit',
    creatorAmount: '+Rp2.316.000',
    views: '193,6 rb views',
    payoutChannel: 'Mandiri',
    sizeClassName:
      'hidden lg:flex lg:w-[108px] lg:h-[144px] xl:w-[128px] xl:h-[168px]',
    amountClassName: 'text-[11px] xl:text-[13px]',
    delay: 0.45,
  },
  {
    id: 'payout-middle',
    handle: '@maya_cut',
    creatorAmount: '+Rp4.224.000',
    views: '352,5 rb views',
    payoutChannel: 'DANA',
    sizeClassName:
      'flex w-[106px] h-[144px] sm:w-[146px] sm:h-[198px] md:w-[122px] md:h-[166px] lg:w-[124px] lg:h-[168px] xl:w-[152px] xl:h-[206px]',
    amountClassName: 'text-[11px] sm:text-sm md:text-xs xl:text-[15px]',
    delay: 0.2,
  },
  {
    id: 'payout-outer',
    handle: '@adit_clip',
    creatorAmount: '+Rp3.048.000',
    views: '254,1 rb views',
    payoutChannel: 'BCA',
    sizeClassName:
      'hidden md:flex md:w-[138px] md:h-[190px] lg:w-[142px] lg:h-[194px] xl:w-[178px] xl:h-[244px]',
    amountClassName: 'text-[13px] lg:text-sm xl:text-[17px]',
    delay: 0,
  },
] as const;

export const HOME_HOW_IT_WORKS_CONTENT: Record<AudienceType, HowItWorksAudienceContent> = {
  creator: {
    sectionPill: 'Cara Kerja',
    title: 'Cuma 3 Langkah Buat Mulai Cuan',
    steps: [
      {
        stepNumber: '01',
        badgeText: 'LANGKAH 01',
        title: 'Pilih Campaign yang Kamu Suka',
        description:
          'Cari brand yang pas sama gaya kontenmu. Bahan video dan brief udah disiapin, jadi nggak perlu bikin konten dari nol.',
      },
      {
        stepNumber: '02',
        badgeText: 'LANGKAH 02',
        title: 'Potong Video lalu Upload ke TikTok',
        description:
          'Ambil momen paling menarik, upload ke akun TikTok kamu, lalu tempel link videonya di Klipday.',
      },
      {
        stepNumber: '03',
        badgeText: 'LANGKAH 03',
        title: 'Views Jalan, Saldo Ikut Nambah',
        description:
          'Setelah klipmu disetujui, views asli dihitung jadi saldo. Saldo bisa ditarik mulai Rp50.000.',
      },
    ],
  },
  brand: {
    sectionPill: 'Cara Kerja',
    title: 'Cara Simpel Bikin Produkmu Rame di FYP',
    steps: [
      {
        stepNumber: '01',
        badgeText: 'LANGKAH 01',
        title: 'Siapin Bahan Video dan Atur Budget',
        description:
          'Upload footage produk atau podcast, tulis brief singkat, lalu tentukan bayaran per 1.000 views.',
      },
      {
        stepNumber: '02',
        badgeText: 'LANGKAH 02',
        title: 'Cek dan Pilih Klip yang Masuk',
        description:
          'Clipper mulai setor potongan video. Kamu yang pilih mana yang tayang, atau minta revisi kalau belum pas.',
      },
      {
        stepNumber: '03',
        badgeText: 'LANGKAH 03',
        title: 'Bayar Cuma Buat Video yang Ditonton',
        description:
          'Budget cuma kepotong dari klip yang kamu setujui dan beneran ditonton. Sisanya di akhir campaign balik ke dompetmu.',
      },
    ],
  },
} as const;

export const BRAND_MULTIPLIER_PHONE_CLIPS: readonly BrandMultiplierClipItem[] = [
  {
    id: 'brand-clip-left',
    handle: '@maya_cut',
    views: '84 rb',
    thumbnailSrc: '/assets/images/clip-maya.webp',
    thumbnailAlt: 'Cuplikan video produk gaya ulasan cepat oleh @maya_cut',
    rotate: -7,
    yRange: [4, -4, 4],
    duration: 4.4,
  },
  {
    id: 'brand-clip-center',
    handle: '@adit_clipper',
    views: '142 rb',
    thumbnailSrc: '/assets/images/clip-adit.webp',
    thumbnailAlt: 'Cuplikan video produk utama di FYP oleh @adit_clipper',
    rotate: 0,
    yRange: [-5, 5, -5],
    duration: 3.8,
    isFocal: true,
  },
  {
    id: 'brand-clip-right',
    handle: '@fajar_edit',
    views: '61 rb',
    thumbnailSrc: '/assets/images/clip-fajar.webp',
    thumbnailAlt: 'Cuplikan video highlight fitur produk oleh @fajar_edit',
    rotate: 7,
    yRange: [3, -5, 3],
    duration: 4.8,
  },
] as const;

export const BRAND_ESCROW_CLIP_ROWS: readonly BrandEscrowClipRowItem[] = [
  {
    id: 'escrow-clip-1',
    handle: '@maya_cut',
    views: '142 rb views',
    cost: '-Rp1.704.000',
    thumbnailSrc: '/assets/images/clip-maya.webp',
    thumbnailAlt: 'Thumbnail klip @maya_cut',
  },
  {
    id: 'escrow-clip-2',
    handle: '@fajar_edit',
    views: '98 rb views',
    cost: '-Rp1.176.000',
    thumbnailSrc: '/assets/images/clip-fajar.webp',
    thumbnailAlt: 'Thumbnail klip @fajar_edit',
  },
] as const;

export const HOME_BENEFITS_CONTENT: Record<AudienceType, BenefitAudienceContent> = {
  creator: {
    sectionPill: 'Benefit',
    title: 'Kenapa Ngeklip di Klipday',
    cpmCard: {
      title: 'Tahu Bayarannya Sebelum Mulai Edit',
      description:
        'Rate per 1.000 views udah tertulis di tiap campaign, jadi kamu tahu hitungannya sebelum mulai edit.',
      metricLabel: 'Rata rata bayaran campaign',
      metricValue: 'Rp 12.000 per 1.000 views',
      rawTargetValue: 12000,
      metricPrefix: 'Rp ',
      metricSuffix: ' per 1.000 views',
      badgeText: 'Populer',
    },
    followersCard: {
      title: 'Akun Baru Tetap Dibayar',
      description:
        'Nggak ada syarat minimal followers. Yang dihitung views dari klipmu, bukan besar kecilnya akunmu.',
      metricLabel: 'Syarat minimal followers',
      metricValue: '0 Followers',
      rawTargetValue: 0,
      metricSuffix: ' Followers',
    },
    payoutCard: {
      title: 'Tarik Saldo Mulai Rp50.000',
      description:
        'Begitu saldo sampai Rp50.000, kamu bisa cairin ke rekening bank atau e-wallet atas namamu.',
      statusLabel: 'Saldo Tersedia',
      statusValue: 'Siap Ditarik',
      amountOrProtection: 'Rp 500.000',
      rawTargetValue: 500000,
      metricPrefix: 'Rp ',
      buttonLabel: 'Tarik Saldo',
      buttonHref: '/signup',
    },
  },
  brand: {
    sectionPill: 'Benefit',
    title: 'Promosi yang Dibayar per Views',
    cpmCard: {
      title: 'Nggak Ada Views, Nggak Keluar Biaya',
      description:
        'Budget cuma kepakai kalau klip yang kamu setujui beneran ditonton orang.',
      metricLabel: 'Biaya Tanpa Views',
      metricValue: 'Rp 0',
      rawTargetValue: 0,
      metricPrefix: 'Rp ',
      badgeText: '100% Penonton Nyata',
    },
    followersCard: {
      title: 'Satu Materi Jadi Ratusan Konten',
      description:
        'Satu video panjang dipotong banyak clipper dengan hook yang berbeda, jadi produkmu lebih sering muncul di FYP.',
      metricLabel: 'Variasi gaya konten',
      metricValue: 'Ratusan klip',
      rawTargetValue: 100,
      metricSuffix: ' klip',
    },
    payoutCard: {
      title: 'Sisa Budget Balik ke Dompet',
      description:
        'Budget dikunci di saldo campaign selama campaign jalan. Yang nggak terpakai sampai campaign selesai dikembalikan ke dompet Klipday kamu.',
      statusLabel: 'Jaminan Saldo Aman',
      statusValue: 'Aktif 100%',
      amountOrProtection: '100% Terlindungi',
      rawTargetValue: 100,
      metricSuffix: '% Terlindungi',
      buttonLabel: 'Buat Campaign',
      buttonHref: '/signup',
    },
  },
} as const;

export const HOME_MANIFESTO_CONTENT: Record<AudienceType, ManifestoAudienceContent> = {
  creator: {
    line1: '“Berhenti Doom Scrolling.',
    line2: 'Mulai Ngeklip dan Dapatkan',
    line3: 'Hingga Jutaan Rupiah.”',
    subtitle: 'Pilih campaign, potong videonya, post ke TikTok. Bayaran dihitung dari views asli.',
  },
  brand: {
    line1: '“Berhenti Bakar Duit Iklan.',
    line2: 'Biar Ratusan Clipper',
    line3: 'yang Bikin Produkmu FYP.”',
    subtitle: 'Bayarnya cuma per views asli. Sisa budget balik lagi ke saldo kamu.',
  },
} as const;

export const DEFAULT_DISCORD_INVITE_URL = 'https://discord.gg/zzMgga7eZ';
export const DEFAULT_WHATSAPP_SUPPORT_URL = 'https://wa.me/628998732627';

export const HOME_BOTTOM_BANNER_CONTENT: Record<AudienceType, BottomBannerAudienceContent> = {
  creator: {
    sectionPill: 'Komunitas',
    heading: 'Ngumpul Bareng Anak Clipper Lainnya',
    description:
      'Dapet info campaign baru, bahas hook bareng, dan tanya langsung ke tim Klipday di Discord.',
    ctaLabel: 'Gabung Discord',
    ctaHref: DEFAULT_DISCORD_INVITE_URL,
    isExternalCta: true,
    widgetHeader: 'KLIPDAY CREATOR HUB',
    widgetStatus: '1.2k Online',
    channelsOrHighlights: [
      { name: 'campaign baru', badgeText: 'Baru', isHighlight: true },
      { name: 'bahas hook', badgeText: 'Ramai', isHighlight: false },
      { name: 'bukti cair', badgeText: 'Aktif', isHighlight: false },
    ],
  },
  brand: {
    sectionPill: 'Mulai Sekarang',
    heading: 'Siap Bikin Produkmu Rame di TikTok?',
    description:
      'Bikin campaign cuma butuh beberapa menit. Siapin bahan video, atur budget, terus biar clipper yang bantu nyebarin produkmu.',
    ctaLabel: 'Buat Campaign',
    ctaHref: '/signup',
    isExternalCta: false,
    widgetHeader: 'ESTIMASI JANGKAUAN CAMPAIGN',
    widgetStatus: 'Saldo Terlindungi',
    channelsOrHighlights: [
      { name: '100% Views Terverifikasi', badgeText: 'Rp 0 Risiko', isHighlight: true },
      { name: 'Pilih Klip Sendiri', badgeText: 'Bisa Revisi', isHighlight: false },
      { name: 'Sisa Saldo Kembali Otomatis', badgeText: '100% Aman', isHighlight: false },
    ],
  },
} as const;

export const HOME_FAQ_HEADER: FaqHeaderContent = {
  sectionPill: 'FAQ',
  title: 'Yang Sering Ditanyain',
  subtitle:
    'Jawaban singkat soal cara mulai ngeklip, syarat akun, keamanan budget brand, sampai urusan tarik saldo.',
} as const;

export const HOME_FAQS: readonly FaqItem[] = [
  {
    id: 1,
    question: 'Sebenarnya Klipday itu platform apa?',
    answer:
      'Klipday adalah agensi dan platform layanan clipping terkelola yang menghubungkan brand dengan jaringan clipper terkurasi untuk distribusi konten pendek di TikTok, Instagram Reels, dan YouTube Shorts. Klipday menyusun brief, menyeleksi clipper, melakukan quality assurance (QA), memantau tayangan, hingga mengelola pembayaran.',
  },
  {
    id: 2,
    question: 'Akun sosial masih 0 followers apa beneran bisa ikutan?',
    answer:
      'Bisa banget. Algoritma konten pendek menilai kualitas hook awal dan retensi penonton, bukan jumlah followers semata. Selama akun kamu lolos verifikasi kepemilikan (maksimal 2 hari kerja), bersifat publik, dan memenuhi brief, semua tayangan organik yang sah tetap dihitung.',
  },
  {
    id: 3,
    question: 'Gimana cara mulai cari cuan dari ngeklip?',
    answer:
      'Daftar akun gratis (satu akun per orang), verifikasi akun sosial lewat kode bio, lalu pilih kampanye aktif dan ikuti brief-nya. Edit materi menjadi klip orisinal tanpa logo kompetitor, unggah dulu ke akunmu, lalu setorkan link ke Klipday untuk dicek tim QA (kelengkapan maks. 1 hari kerja, review substantif maks. 2 hari kerja).',
  },
  {
    id: 4,
    question: 'Kapan views dihitung dan bagaimana jadwal payout-nya?',
    answer:
      'Setelah klip disetujui, tayangan organik dilacak hingga tanggal cut-off atau penutupan kampanye. Statement pendapatan dikirim maksimal H+2 hari kerja, disusul masa sanggah 2 hari kerja dan audit anti-bot maksimal 3 hari kerja, lalu payout disalurkan H+3 hingga H+5 hari kerja setelah dana brand diterima.',
  },
  {
    id: 5,
    question: 'Berapa minimal saldo penarikan dan apa syarat rekeningnya?',
    answer:
      'Batas minimal penarikan saldo dompet di dashboard adalah Rp 50.000 melalui transfer bank maupun e-wallet. Nama pemilik rekening harus sama dengan identitas akun terverifikasi (perubahan data rekening diproses maks. 2 hari kerja), serta mengikuti pemotongan pajak PPh Pasal 21 sesuai ketentuan yang berlaku.',
  },
  {
    id: 6,
    question: 'Untuk pemilik brand, berapa minimum budget dan apa jaminannya?',
    answer:
      'Minimum budget dimulai dari Rp 1.000.000 dengan biaya agensi 30% dan tarif CPM per 1.000 tayangan yang disepakati (plus rush fee 10–15% jika tenggat di bawah 30 hari). Semua klip diaudit bebas bot maupun boosting berbayar, dilindungi hak takedown lewat Account Manager, dan sisa deposit kembali utuh saat settlement.',
  },
] as const;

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
      { label: 'Syarat & Ketentuan', href: '/syarat-ketentuan' },
      { label: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
    ],
  },
] as const;

export const AUTOMATED_PAYOUT_CAMPAIGN_ROWS: readonly AutomatedPayoutCampaignRow[] = [
  {
    id: 'row-1',
    title: 'Podcast Bisnis Ep. 42',
    progress: 46,
    payout: 'Rp276.000',
    gradient: 'from-rose-500 to-rose-400',
    delay: 0.1,
  },
  {
    id: 'row-2',
    title: 'Review Skincare Glow',
    progress: 66,
    payout: 'Rp396.000',
    gradient: 'from-emerald-500 to-emerald-400',
    delay: 0.25,
  },
  {
    id: 'row-3',
    title: 'E-Commerce Promo FYP',
    progress: 54,
    payout: 'Rp324.000',
    gradient: 'from-rose-500 via-amber-400 to-emerald-400',
    delay: 0.4,
  },
] as const;


export const VERTICAL_CLIPS_MOCKUP_ITEMS: readonly VerticalClipCardItem[] = [
  {
    id: 'clip-1',
    handle: '@maya_cut',
    views: '86 rb',
    thumbnailSrc: '/assets/images/clip-maya.webp',
    thumbnailAlt: 'Thumbnail klip video ulasan produk oleh @maya_cut',
    yRange: [-6, 6, -6],
    duration: 4.6,
  },
  {
    id: 'clip-2',
    handle: '@adit_clipper',
    views: '124 rb',
    thumbnailSrc: '/assets/images/clip-adit.webp',
    thumbnailAlt: 'Thumbnail klip video podcast oleh @adit_clipper',
    isFocal: true,
    yRange: [6, -8, 6],
    duration: 3.8,
  },
  {
    id: 'clip-3',
    handle: '@fajar_edit',
    views: '54 rb',
    thumbnailSrc: '/assets/images/clip-fajar.webp',
    thumbnailAlt: 'Thumbnail klip video ulasan teknologi oleh @fajar_edit',
    yRange: [-8, 4, -8],
    duration: 5.2,
    delay: 0.4,
  },
] as const;
