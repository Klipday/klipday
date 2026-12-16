/* Klipday Platform Redesign Mockup (Studio Slate Direction).
   Dark-first with full Light mode parity, anchored on Klipday signature Crimson (#E11D48),
   calibrated cool-charcoal dark surfaces, crisp light surfaces, quiet sidebar chrome,
   purposeful top bar, and anti-glow live product hero. */
window.MOCKUP = (() => {
  /* ---------- helpers ---------- */
  const iso = (daysAgo) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString();
  };

  const rp = (n) => {
    const val = Math.round(Number(n) || 0);
    const abs = Math.abs(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return val < 0 ? `-Rp${abs}` : `Rp${abs}`;
  };

  const num = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  const compactViews = (n) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(".", ",")} jt`;
    if (n >= 1000) return `${Math.round(n / 1000)} rb`;
    return String(n);
  };

  const initials = (name) =>
    String(name || "KD")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const selectedCampaign = (ctx) =>
    ctx.store.campaigns.find((c) => c.id === ctx.store.selectedCampaignId) || ctx.store.campaigns[0];

  const selectedReview = (ctx) =>
    ctx.store.pendingReviews.find((r) => r.id === ctx.store.selectedReviewId) || ctx.store.pendingReviews[0];

  const skel = (w, h, mod = "") => `<span class="kd-skel ${mod}" style="width:${w};height:${h}px"></span>`;

  /* ---------- brand mark (Klipday K-Blade) ---------- */
  const brandLogo = (compact = false) => `<span class="kd-brand">
    <span class="kd-logo-box" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none" class="kd-logo-svg">
        <path d="M6 6.5C6 5.67 6.67 5 7.5 5H10.5C11.33 5 12 5.67 12 6.5V25.5C12 26.33 11.33 27 10.5 27H7.5C6.67 27 6 26.33 6 25.5V6.5Z" fill="currentColor" />
        <path d="M20.2 5H25.5C26.4 5 26.9 6.05 26.3 6.75L18.4 15.5H13.2L20.2 5Z" fill="currentColor" />
        <path d="M15.8 15.5H20.8L26.4 25.25C26.9 26.05 26.35 27 25.4 27H20.1L14.3 17.2C13.9 16.5 14.4 15.5 15.2 15.5H15.8Z" fill="var(--color-primary)" />
      </svg>
    </span>
    ${compact ? "" : `<span class="kd-wordmark">Klipday<span class="kd-wordmark-dot">.</span></span>`}
  </span>`;

  /* ---------- pure typographic status (zero pill boxes per Klipday standard) ---------- */
  const STATUS_META = {
    approved: { label: "Disetujui", icon: "check-circle", cls: "is-success" },
    pending: { label: "Menunggu Review", icon: "clock", cls: "is-warning" },
    revision: { label: "Perlu Revisi", icon: "warning-circle", cls: "is-warning" },
    rejected: { label: "Ditolak", icon: "x-circle", cls: "is-danger" },
    settled: { label: "Selesai", icon: "check-circle", cls: "is-muted" },
    processing: { label: "Diproses Admin", icon: "clock", cls: "is-warning" },
    active: { label: "Aktif", icon: "check-circle", cls: "is-success" },
    closing: { label: "Hampir Tutup", icon: "warning-circle", cls: "is-warning" },
  };

  const statusText = (ctx, key) => {
    const s = STATUS_META[key] || { label: key, icon: "circle", cls: "is-muted" };
    return `<span class="kd-status ${s.cls}">${ctx.icon(s.icon, "fill")}<span>${ctx.esc(s.label)}</span></span>`;
  };

  /* ---------- workspace shell (quiet sidebar + purposeful top bar) ---------- */
  const CREATOR_NAV = [
    ["creator-dashboard", "squares-four", "Dashboard"],
    ["marketplace", "compass", "Jelajah Kampanye"],
    ["campaign-detail", "film-strip", "Brief & Submisi"],
    ["wallet", "wallet", "Dompet"],
  ];

  const BRAND_NAV = [
    ["brand-dashboard", "squares-four", "Dashboard Brand"],
    ["campaign-detail", "megaphone", "Detail Kampanye"],
    ["wallet", "wallet", "Dompet Escrow"],
  ];

  const workspaceShell = (ctx, { role, active, pageTitle, subtitle, primaryAction, content, overlay = "" }) => {
    const isBrand = role === "brand";
    const navItems = isBrand ? BRAND_NAV : CREATOR_NAV;
    const switchTarget = isBrand ? "creator-dashboard" : "brand-dashboard";
    const switchLabel = isBrand ? "Beralih ke Kreator" : "Beralih ke Brand";
    const userName = isBrand ? "Kopi Kenangan Studio" : "Rafi Pratama";
    const userMeta = isBrand ? "Brand Terverifikasi" : "@rafi.clips";

    return `<div class="kd-app">
      <aside class="kd-sidebar" aria-label="Navigasi utama">
        <div class="kd-side-top">
          <button type="button" class="kd-brand-btn" data-go="landing" aria-label="Kembali ke beranda Klipday">${brandLogo()}</button>
        </div>
        <nav class="kd-nav">
          ${navItems
            .map(([id, ic, label]) =>
              id === active
                ? `<span class="kd-nav-item is-active" aria-current="page">${ctx.icon(ic, "fill")}<span>${label}</span></span>`
                : `<button type="button" class="kd-nav-item" data-go="${id}">${ctx.icon(ic)}<span>${label}</span></button>`
            )
            .join("")}
        </nav>
        <div class="kd-side-group">
          <p class="kd-side-label">Mode Demo</p>
          <button type="button" class="kd-nav-item" data-go="${switchTarget}">${ctx.icon("arrows-left-right")}<span>${switchLabel}</span></button>
          <button type="button" class="kd-nav-item" data-go="landing">${ctx.icon("globe")}<span>Halaman Beranda</span></button>
          <button type="button" class="kd-nav-item" data-toast="Pusat bantuan dan FAQ tersedia di klipday.com/faq">${ctx.icon("question")}<span>FAQ & Peraturan</span></button>
        </div>
        <div class="kd-side-user">
          <span class="kd-avatar" aria-hidden="true">${initials(userName)}</span>
          <span class="kd-user-info">
            <span class="kd-user-name">${ctx.esc(userName)}</span>
            <span class="kd-user-meta">${ctx.esc(userMeta)}</span>
          </span>
        </div>
      </aside>
      <div class="kd-workspace">
        <header class="kd-topbar">
          <div class="kd-top-left">
            <h1 class="type-heading kd-top-title">${ctx.esc(pageTitle)}</h1>
            ${subtitle ? `<span class="type-small kd-muted kd-top-sub">${ctx.esc(subtitle)}</span>` : ""}
          </div>
          <div class="kd-top-right">
            <button type="button" class="kd-cmd" data-toast="Pencarian cepat kampanye dan transaksi (Ctrl K)">
              ${ctx.icon("magnifying-glass")}
              <span>Cari kampanye atau klip...</span>
              <kbd class="kd-kbd">Ctrl K</kbd>
            </button>
            <button type="button" class="kd-icon-btn" data-toast="Semua notifikasi sudah dibaca" aria-label="Notifikasi">${ctx.icon("bell")}</button>
            ${primaryAction || ""}
          </div>
        </header>
        <main class="kd-main">${content}</main>
      </div>
      ${overlay}
    </div>`;
  };

  /* ---------- reusable hairline 4-col KPI strip ---------- */
  const kpiStrip = (items) => `<section class="kd-kpi-strip" aria-label="Ringkasan metrik">
    ${items
      .map(
        (it) => `<div class="kd-kpi-cell">
      <p class="type-small kd-muted">${it.label}</p>
      <p class="type-metric kd-kpi-val">${it.value}</p>
      ${it.note ? `<p class="type-small ${it.tone || "kd-muted"} kd-kpi-note">${it.note}</p>` : ""}
    </div>`
      )
      .join("")}
  </section>`;

  /* ---------- campaign card (shared between marketplace & components) ---------- */
  const campaignCard = (ctx, c) => {
    const remaining = c.budgetTotal - c.budgetUsed;
    const remPct = Math.max(0, Math.round((remaining / c.budgetTotal) * 100));
    const isClosing = remPct <= 10;
    return `<article class="kd-camp-card" data-action="selectCampaign" data-id="${c.id}" data-go="campaign-detail">
      <div class="kd-camp-media">
        <img src="${ctx.img(c.seed, 640, 360)}" alt="Poster kampanye ${ctx.esc(c.title)}" class="kd-camp-img" />
      </div>
      <div class="kd-camp-body">
        <div class="kd-camp-brand">
          <span class="kd-avatar is-xs" aria-hidden="true">${initials(c.brand)}</span>
          <span class="type-small kd-muted kd-truncate">${ctx.esc(c.brand)}</span>
          <span class="type-small kd-muted kd-camp-cat">${ctx.esc(c.category)}</span>
        </div>
        <h3 class="type-subheading kd-camp-title">${ctx.esc(c.title)}</h3>
        <div class="kd-camp-rates">
          <div>
            <span class="type-caption kd-muted">Tarif CPM</span>
            <p class="type-label kd-num">${rp(c.cpm)} / 1K views</p>
          </div>
          <div>
            <span class="type-caption kd-muted">Maks per Klip</span>
            <p class="type-label kd-num">${rp(c.maxPerClip)}</p>
          </div>
        </div>
        <div class="kd-budget-block">
          <div class="kd-budget-head">
            <span class="type-caption ${isClosing ? "is-warning" : "kd-muted"}">${isClosing ? "Hampir tutup" : `Budget tersisa ${remPct}%`}</span>
            <span class="type-caption kd-muted kd-num">${rp(remaining)} dari ${rp(c.budgetTotal)}</span>
          </div>
          <div class="kd-progress" role="progressbar" aria-valuenow="${remPct}" aria-valuemin="0" aria-valuemax="100">
            <span class="kd-progress-fill ${isClosing ? "is-warning-fill" : ""}" style="width:${remPct}%"></span>
          </div>
        </div>
      </div>
    </article>`;
  };

  /* ---------- demo store ---------- */
  const data = {
    selectedCampaignId: "cmp-kopi-oat",
    selectedReviewId: "rev-01",
    tiktokVerified: true,
    tiktokHandle: "@rafi.clips",
    walletBalance: 685000,
    totalEarnings: 2413000,
    totalWithdrawn: 1728000,
    brandEscrowBalance: 42500000,
    campaigns: [
      {
        id: "cmp-kopi-oat",
        title: "Kopi Kenangan Oat Series 2026",
        brand: "Kopi Kenangan",
        category: "F&B",
        cpm: 5000,
        minViews: 2000,
        maxPerClip: 500000,
        budgetTotal: 50000000,
        budgetUsed: 16000000,
        activeClips: 34,
        totalViews: 3200000,
        endDate: "30 Mar 2027",
        seed: "kopi-kenangan-oat",
        joined: true,
        description:
          "Buat potongan video pendek yang menyorot tekstur creamy Kopi Kenangan Oat Series untuk rutinitas kerja atau kuliah. Gunakan hook 3 detik pertama yang langsung menunjukkan gelas produk.",
        rules: [
          "Durasi 18 hingga 45 detik dengan rasio vertikal 9:16 tanpa watermark aplikasi lain.",
          "Tampilkan cup Kopi Kenangan Oat Series minimal 3 detik secara jelas di paruh awal klip.",
          "Wajib sertakan hashtag #KopiKenanganOat dan #KlipdayID di caption TikTok.",
        ],
        hooks: [
          "POV beli kopi oat sebelum meeting pagi, ternyata lebih ringan di perut.",
          "Bandingkan tekstur oat latte ini sama kopi susu biasa dalam 15 detik.",
        ],
        materials: [
          { name: "Footage B-Roll Tuang Oat Milk (4K).mp4", size: "148 MB" },
          { name: "Packshot Produk & Logo Resmi.zip", size: "34 MB" },
          { name: "Panduan Hook & Audio Referensi.pdf", size: "4,2 MB" },
        ],
      },
      {
        id: "cmp-skintific",
        title: "Skintific 5X Ceramide Barrier Gel",
        brand: "Skintific Indonesia",
        category: "Skincare",
        cpm: 4500,
        minViews: 1500,
        maxPerClip: 450000,
        budgetTotal: 40000000,
        budgetUsed: 23600000,
        activeClips: 48,
        totalViews: 5244000,
        endDate: "18 Apr 2027",
        seed: "skintific-ceramide-gel",
        joined: true,
        description:
          "Potong materi review dermatologi dan testimoni tekstur gel menjadi video edukasi cepat seputar pemulihan skin barrier untuk kulit sensitif.",
        rules: [
          "Gunakan audio jernih dengan subtitle otomatis bahasa Indonesia yang mudah dibaca.",
          "Hindari klaim medis berlebihan; fokus pada hidrasi dan tekstur ringan.",
          "Sertakan hashtag #SkintificCeramide dan #BarrierRepair di caption.",
        ],
        hooks: [
          "Tanda skin barrier kamu lagi butuh istirahat dan satu langkah simpel memperbaikinya.",
          "Tes cepat penyerapan moisturizer gel di kulit berminyak dalam 10 detik.",
        ],
        materials: [
          { name: "Raw Footage Uji Tekstur Gel.mp4", size: "112 MB" },
          { name: "Aset Overlay Bahan Aktif.zip", size: "22 MB" },
        ],
      },
      {
        id: "cmp-erigo",
        title: "Erigo Workwear Drop Musim Hujan",
        brand: "Erigo Official",
        category: "Fashion",
        cpm: 6000,
        minViews: 3000,
        maxPerClip: 600000,
        budgetTotal: 35000000,
        budgetUsed: 32200000,
        activeClips: 61,
        totalViews: 5366000,
        endDate: "12 Feb 2027",
        seed: "erigo-streetwear-drop",
        joined: false,
        description:
          "Edit klip lookbook dan styling jaket workwear Erigo dengan tempo transisi cepat sesuai beat musik yang sedang naik di TikTok Indonesia.",
        rules: [
          "Minimal 3 angle outfit berbeda dari materi resmi lookbook Erigo.",
          "Wajib cantumkan keranjang atau mention @erigo.store sesuai panduan.",
          "Tidak menggunakan klip ulang yang identik antar akun.",
        ],
        hooks: [
          "Tiga cara pakai jaket workwear biar rapi dari kantor sampai nongkrong malam.",
        ],
        materials: [
          { name: "Lookbook Studio Shoot 60fps.mp4", size: "210 MB" },
        ],
      },
      {
        id: "cmp-bibit",
        title: "Bibit Nabung Rutin Reksa Dana",
        brand: "Bibit.id",
        category: "Digital",
        cpm: 5500,
        minViews: 2000,
        maxPerClip: 550000,
        budgetTotal: 60000000,
        budgetUsed: 15600000,
        activeClips: 22,
        totalViews: 2836000,
        endDate: "28 Mei 2027",
        seed: "bibit-investasi-rutin",
        joined: false,
        description:
          "Olahan potongan podcast finansial dan simulasi fitur Nabung Rutin Bibit agar mudah dipahami pekerja muda dan mahasiswa Indonesia.",
        rules: [
          "Wajib tampilkan teks disclaimer edukasi finansial di 2 detik terakhir.",
          "Dilarang menjanjikan imbal hasil pasti atau keuntungan instan.",
          "Gunakan hashtag #NabungRutinBibit pada deskripsi video.",
        ],
        hooks: [
          "Cara sisihkan Rp20.000 per hari tanpa terasa hilang dari saldo gajian.",
        ],
        materials: [
          { name: "Podcast Finansial Episode 14 Raw.mp4", size: "265 MB" },
          { name: "Rekaman Layar Fitur Auto-Debit.mp4", size: "44 MB" },
        ],
      },
    ],
    submissions: [
      {
        id: "sub-01",
        campaignId: "cmp-kopi-oat",
        campaignTitle: "Kopi Kenangan Oat Series 2026",
        handle: "@rafi.clips",
        clipTitle: "POV meeting pagi ditemani Oat Latte",
        views: 168400,
        earnings: 842000,
        status: "approved",
        submittedAt: iso(3),
        seed: "clip-coffee-morning",
      },
      {
        id: "sub-02",
        campaignId: "cmp-skintific",
        campaignTitle: "Skintific 5X Ceramide Barrier Gel",
        handle: "@rafi.clips",
        clipTitle: "3 tanda skin barrier butuh jeda",
        views: 112300,
        earnings: 505350,
        status: "approved",
        submittedAt: iso(6),
        seed: "clip-skincare-drop",
      },
      {
        id: "sub-03",
        campaignId: "cmp-kopi-oat",
        campaignTitle: "Kopi Kenangan Oat Series 2026",
        handle: "@rafi.clips",
        clipTitle: "Tes creamy oat vs susu reguler",
        views: 14200,
        earnings: 0,
        status: "pending",
        submittedAt: iso(0),
        seed: "clip-latte-pour",
      },
      {
        id: "sub-04",
        campaignId: "cmp-erigo",
        campaignTitle: "Erigo Workwear Drop Musim Hujan",
        handle: "@rafi.clips",
        clipTitle: "Styling jaket kanvas untuk hujan",
        views: 85400,
        earnings: 512400,
        status: "approved",
        submittedAt: iso(11),
        seed: "clip-jacket-urban",
      },
    ],
    pendingReviews: [
      {
        id: "rev-01",
        creator: "Nadia Kusuma",
        handle: "@nadiacuts",
        campaignTitle: "Kopi Kenangan Oat Series 2026",
        clipTitle: "Review jujur Oat Latte sebelum kerja",
        duration: "0:28",
        submittedAgo: "2 jam lalu",
        viewsNow: 18400,
        seed: "review-nadia-coffee",
        url: "tiktok.com/@nadiacuts/video/7449182041",
        caption: "Ternyata oat series ini paling aman buat perut pagi-pagi #KopiKenanganOat #KlipdayID",
        checklist: [
          "Produk Kopi Kenangan Oat tampil di detik 0:02",
          "Hashtag #KopiKenanganOat dan #KlipdayID lengkap",
          "Durasi 28 detik, rasio 9:16 tanpa watermark",
        ],
      },
      {
        id: "rev-02",
        creator: "Bagas Mahendra",
        handle: "@bagasedits.id",
        campaignTitle: "Kopi Kenangan Oat Series 2026",
        clipTitle: "Transisi cepat menu favorit kantor",
        duration: "0:21",
        submittedAgo: "5 jam lalu",
        viewsNow: 9600,
        seed: "review-bagas-desk",
        url: "tiktok.com/@bagasedits.id/video/7449031982",
        caption: "Anak SCBD wajib cobain versi oat ini #KopiKenanganOat #KlipdayID",
        checklist: [
          "Produk tampil jelas di detik 0:04",
          "Hashtag wajib lengkap sesuai brief",
          "Audio jernih dengan subtitle bahasa Indonesia",
        ],
      },
    ],
    transactions: [
      {
        id: "TX-9042",
        type: "earning",
        title: "Pendapatan Klip: Kopi Kenangan Oat Series",
        meta: "Sinkronisasi 00:00 WIB, 168.400 views",
        date: iso(1),
        amount: 842000,
        status: "settled",
      },
      {
        id: "TX-9038",
        type: "withdrawal",
        title: "Penarikan ke BCA 8420193842",
        meta: "Rafi Pratama, rekening utama terverifikasi",
        date: iso(4),
        amount: -450000,
        status: "settled",
      },
      {
        id: "TX-9031",
        type: "earning",
        title: "Pendapatan Klip: Skintific Barrier Gel",
        meta: "Sinkronisasi 00:00 WIB, 112.300 views",
        date: iso(6),
        amount: 505350,
        status: "settled",
      },
      {
        id: "TX-9024",
        type: "earning",
        title: "Pendapatan Klip: Erigo Workwear Drop",
        meta: "Settlement selesai, 85.400 views",
        date: iso(11),
        amount: 512400,
        status: "settled",
      },
      {
        id: "TX-9019",
        type: "withdrawal",
        title: "Penarikan ke GoPay 0812-0000-4412",
        meta: "Rafi Pratama, e-wallet terverifikasi",
        date: iso(16),
        amount: -620000,
        status: "settled",
      },
    ],
  };

  /* ---------- screens ---------- */
  const screens = [
    /* 1. LANDING PAGE (Anti-Glow Live Product Hero) */
    {
      id: "landing",
      title: "Beranda (Landing)",
      group: "Publik",
      icon: "globe",
      route: "/",
      description:
        "Halaman depan anti-glow dengan pratinjau langsung ruang kerja Klipday yang beradaptasi saat pengunjung beralih antara mode Kreator dan Brand.",
      states: [
        { id: "creator", label: "Mode Kreator" },
        {
          id: "brand",
          label: "Mode Brand",
          note: "Mengubah headline, CTA, dan pratinjau ruang kerja menjadi fokus escrow dan ROI views untuk UMKM dan brand.",
        },
      ],
      notes: [
        "Hero membuang efek neon blur dan monolith mengambang; diganti pratinjau produk nyata dengan garis 1 px yang langsung membangun kepercayaan finansial.",
        "Pengunjung cukup klik satu tombol untuk melihat cara kerja di sisi Kreator atau Brand sebelum mendaftar.",
        "Skala judul berhenti di bobot semibold 600 dengan tracking rapat agar tampilan terasa tenang, jernih, dan modern.",
      ],
      refs: ["Linear", "Stripe"],
      render: (ctx) => {
        const isBrand = ctx.is("brand");
        const heroTitle = isBrand
          ? "Ribuan klip organik, bayar sesuai views nyata."
          : "Edit klip pendek, dibayar setiap 1.000 views.";
        const heroSub = isBrand
          ? "Kunci anggaran kampanye di escrow Klipday, kurasi klip dari kreator Indonesia, dan bayar hanya untuk tayangan terverifikasi."
          : "Pilih kampanye brand resmi tanpa syarat jumlah followers, unggah ke TikTok kamu, lalu tarik saldo ke bank atau e-wallet.";
        const primaryTarget = isBrand ? "brand-dashboard" : "creator-dashboard";
        const primaryLabel = isBrand ? "Buat Kampanye" : "Mulai Jadi Clipper";

        const previewRows = isBrand
          ? [
              ["Kopi Kenangan Oat Series", "34 klip tayang", "3,2 jt views", "Rp16.000.000 terpakai"],
              ["Skintific Barrier Gel", "48 klip tayang", "5,2 jt views", "Rp23.600.000 terpakai"],
              ["Bibit Nabung Rutin", "22 klip tayang", "2,8 jt views", "Rp15.600.000 terpakai"],
            ]
          : [
              ["Kopi Kenangan Oat Series", "Rp5.000 / 1K views", "Budget tersisa 68%", "Maks Rp500.000"],
              ["Bibit Nabung Rutin", "Rp5.500 / 1K views", "Budget tersisa 74%", "Maks Rp550.000"],
              ["Skintific Barrier Gel", "Rp4.500 / 1K views", "Budget tersisa 41%", "Maks Rp450.000"],
            ];

        const steps = isBrand
          ? [
              ["01", "Isi Saldo Escrow", "Top up lewat Virtual Account, transfer bank, atau QRIS. Dana tersimpan aman di saldo dompet brand."],
              ["02", "Atur Brief & Tarif CPM", "Tentukan aturan video, unggah materi mentah, atur tarif mulai Rp1.000 per 1.000 views, dan batas per klip."],
              ["03", "Kurasi & Pantau Views", "Setujui klip terbaik sebelum mulai dihitung. Sisa anggaran yang tidak terpakai kembali otomatis ke dompet."],
            ]
          : [
              ["01", "Pilih Kampanye Aktif", "Cek tarif CPM, sisa anggaran escrow, dan unduh footage resmi langsung dari halaman detail kampanye."],
              ["02", "Edit & Unggah ke TikTok", "Hubungkan akun TikTok sekali lewat kode bio, unggah video orisinal kamu, lalu kirim tautannya."],
              ["03", "Pantau Views & Tarik Saldo", "Views diperbarui otomatis tiap 00:00 WIB. Tarik pendapatan mulai Rp50.000 ke BCA, BRI, DANA, atau GoPay."],
            ];

        return `<div class="kd-landing">
          <header class="kd-pub-nav">
            <div class="kd-pub-inner">
              ${brandLogo()}
              <nav class="kd-pub-links" aria-label="Navigasi halaman depan">
                <button type="button" class="kd-pub-link" data-go="marketplace">Kampanye</button>
                <button type="button" class="kd-pub-link" data-toast="Bagian cara kerja ditampilkan di bawah hero">Cara Kerja</button>
                <button type="button" class="kd-pub-link" data-toast="Halaman FAQ dan peraturan berada di /faq">FAQ</button>
              </nav>
              <div class="kd-pub-actions">
                <button type="button" class="kd-btn kd-btn-ghost" data-go="${primaryTarget}">Masuk</button>
                <button type="button" class="kd-btn kd-btn-secondary" data-go="${primaryTarget}">Daftar Gratis</button>
              </div>
            </div>
          </header>

          <section class="kd-hero">
            <div class="kd-hero-grid">
              <div class="kd-hero-copy">
                <div class="kd-seg-bar" role="tablist" aria-label="Pilih peran">
                  <button type="button" role="tab" class="kd-seg-btn ${!isBrand ? "is-on" : ""}" aria-selected="${!isBrand}" data-state="creator">Untuk Kreator</button>
                  <button type="button" role="tab" class="kd-seg-btn ${isBrand ? "is-on" : ""}" aria-selected="${isBrand}" data-state="brand">Untuk Brand</button>
                </div>
                <h1 class="type-display kd-hero-h1">${heroTitle}</h1>
                <p class="type-body kd-muted kd-hero-sub">${heroSub}</p>
                <div class="kd-hero-ctas">
                  <button type="button" class="kd-btn kd-btn-primary kd-btn-lg" data-go="${primaryTarget}">
                    <span>${primaryLabel}</span>
                    ${ctx.icon("arrow-right", "bold")}
                  </button>
                  <button type="button" class="kd-btn kd-btn-secondary kd-btn-lg" data-go="marketplace">
                    <span>Jelajah Kampanye</span>
                  </button>
                </div>
              </div>

              <div class="kd-hero-stage" aria-label="Pratinjau langsung ruang kerja Klipday">
                <div class="kd-stage-bar">
                  <span class="kd-stage-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                  <span class="type-caption kd-muted kd-mono">${isBrand ? "klipday.com/brand-dashboard" : "klipday.com/creator-dashboard"}</span>
                  <span class="type-caption is-success">Sinkron 00:00 WIB</span>
                </div>
                <div class="kd-stage-kpis">
                  <div class="kd-stage-kpi">
                    <span class="type-caption kd-muted">${isBrand ? "Views Terverifikasi" : "Pendapatan Bulan Ini"}</span>
                    <strong class="type-heading kd-num">${isBrand ? "11.246.000" : "Rp2.413.000"}</strong>
                  </div>
                  <div class="kd-stage-kpi">
                    <span class="type-caption kd-muted">${isBrand ? "Rata-rata CPM" : "Saldo Siap Tarik"}</span>
                    <strong class="type-heading kd-num">${isBrand ? "Rp4.910" : "Rp685.000"}</strong>
                  </div>
                  <div class="kd-stage-kpi">
                    <span class="type-caption kd-muted">${isBrand ? "Klip Disetujui" : "Klip Tayang"}</span>
                    <strong class="type-heading kd-num">${isBrand ? "104 video" : "14 video"}</strong>
                  </div>
                </div>
                <div class="kd-stage-list">
                  ${previewRows
                    .map(
                      ([name, meta, stat, right]) => `<div class="kd-stage-row">
                    <div class="kd-stage-row-main">
                      <span class="type-label">${name}</span>
                      <span class="type-caption kd-muted">${meta}</span>
                    </div>
                    <div class="kd-stage-row-right">
                      <span class="type-label kd-num">${right}</span>
                      <span class="type-caption kd-muted kd-num">${stat}</span>
                    </div>
                  </div>`
                    )
                    .join("")}
                </div>
                <div class="kd-stage-foot">
                  <span class="type-caption kd-muted">Dana kampanye dilindungi sistem escrow Klipday</span>
                  <button type="button" class="kd-text-link" data-go="${primaryTarget}">Buka ruang kerja ${ctx.icon("arrow-right")}</button>
                </div>
              </div>
            </div>
          </section>

          <section class="kd-pub-section">
            <div class="kd-pub-inner kd-stack-6">
              <div class="kd-sec-head">
                <h2 class="type-title">${isBrand ? "Alur kampanye brand dari saldo ke tayangan" : "Dari pilih brief sampai saldo cair"}</h2>
              </div>
              <div class="kd-step-grid">
                ${steps
                  .map(
                    ([numStep, title, desc]) => `<div class="kd-step-card">
                  <span class="type-caption kd-mono kd-muted">${numStep}</span>
                  <h3 class="type-subheading">${title}</h3>
                  <p class="type-body kd-muted">${desc}</p>
                </div>`
                  )
                  .join("")}
              </div>
            </div>
          </section>

          <section class="kd-pub-section kd-pub-border-top">
            <div class="kd-pub-inner kd-value-grid">
              <div class="kd-value-lead">
                <h2 class="type-title">Transparan di setiap angka, tenang di kedua sisi.</h2>
                <p class="type-body kd-muted">
                  Tidak ada negosiasi manual di DM atau biaya tersembunyi. Tarif CPM, batas maksimal per klip, sisa anggaran, dan jadwal pembaruan views tertulis terbuka sebelum satu klip pun dibuat.
                </p>
                <div class="kd-value-stats">
                  <div>
                    <p class="type-title kd-num">0 followers</p>
                    <p class="type-small kd-muted">Syarat minimal akun kreator</p>
                  </div>
                  <div>
                    <p class="type-title kd-num">Rp50.000</p>
                    <p class="type-small kd-muted">Minimal tarik saldo ke bank dan e-wallet</p>
                  </div>
                </div>
              </div>
              <div class="kd-value-panel">
                <div class="kd-value-row">
                  <p class="type-label">Perlindungan Escrow 100%</p>
                  <p class="type-small kd-muted">Anggaran dikunci sebelum kampanye tayang. Jika kampanye berakhir dengan sisa dana, seluruh sisa langsung kembali ke dompet brand.</p>
                </div>
                <div class="kd-value-row">
                  <p class="type-label">Verifikasi Akun Anti-Pembajakan</p>
                  <p class="type-small kd-muted">Satu akun TikTok hanya bisa terhubung ke satu kreator melalui kode verifikasi bio sekali pakai yang dapat langsung dihapus setelah aktif.</p>
                </div>
                <div class="kd-value-row">
                  <p class="type-label">Pembaruan Views Terjadwal 00:00 WIB</p>
                  <p class="type-small kd-muted">Kampanye otomatis berhenti menerima klip baru saat budget tersisa 10% agar tidak ada klip yang gagal terhitung.</p>
                </div>
              </div>
            </div>
          </section>

          <footer class="kd-pub-footer">
            <div class="kd-pub-inner kd-foot-row">
              ${brandLogo()}
              <span class="type-small kd-muted">Platform Clipping Video Pendek Indonesia</span>
              <div class="kd-foot-links">
                <button type="button" class="kd-pub-link" data-toast="Syarat & Ketentuan di klipday.com/syarat-ketentuan">Syarat & Ketentuan</button>
                <button type="button" class="kd-pub-link" data-toast="Kebijakan Privasi di klipday.com/kebijakan-privasi">Privasi</button>
                <button type="button" class="kd-pub-link" data-go="brand-dashboard">Portal Brand</button>
              </div>
            </div>
          </footer>
        </div>`;
      },
    },

    /* 2. CREATOR DASHBOARD */
    {
      id: "creator-dashboard",
      title: "Dashboard Kreator",
      group: "Kreator",
      icon: "squares-four",
      route: "/creator-dashboard",
      description:
        "Kokpit harian kreator untuk memantau views terverifikasi, pendapatan, saldo siap tarik, dan kampanye diikuti yang menunggu tautan video.",
      states: [
        { id: "default", label: "Aktif (Day 100)" },
        {
          id: "empty",
          label: "Kreator Baru (Day 0)",
          note: "Checklist onboarding 3 langkah dengan head-start (email sudah terverifikasi 1 dari 3) agar kreator baru langsung tahu aksi pertama.",
        },
        { id: "loading", label: "Memuat", note: "Skeleton mengikuti bentuk strip KPI dan grid 2 kolom agar tata letak tidak bergeser." },
        { id: "error", label: "Gagal Muat", note: "Menjelaskan gangguan dengan bahasa natural dan tombol muat ulang." },
      ],
      notes: [
        "Strip KPI 4 kolom dipisahkan garis 1 px tanpa kotak ikon dekoratif, mempercepat pembacaan angka views dan Rupiah.",
        "Widget Kampanye Aktif Diikuti di kanan menggunakan kartu 2 tingkat simetris sehingga tombol Kirim Video selalu penuh dan tidak terpotong.",
        "Sidebar tenang tanpa blok merah solid; aksen crimson hanya menandai aksi utama dan garis tipis item aktif.",
      ],
      refs: ["Linear", "Stripe"],
      render: (ctx) => {
        const primaryAction = `<button type="button" class="kd-btn kd-btn-primary" data-go="marketplace">${ctx.icon("compass", "bold")}<span>Cari Kampanye</span></button>`;

        if (ctx.is("loading")) {
          const body = `<div class="kd-stack-6" aria-busy="true">
            <div class="kd-kpi-strip">${ctx.range(4).map(() => `<div class="kd-kpi-cell">${skel("48%", 12)}${skel("72%", 26)}${skel("56%", 12)}</div>`).join("")}</div>
            <div class="kd-cockpit-grid">
              <div class="kd-panel">${skel("38%", 18)}${skel("100%", 210, "is-block")}</div>
              <div class="kd-panel">${skel("55%", 18)}${skel("100%", 210, "is-block")}</div>
            </div>
          </div>`;
          return workspaceShell(ctx, {
            role: "creator",
            active: "creator-dashboard",
            pageTitle: "Dashboard Kreator",
            subtitle: "Sinkronisasi views terakhir 00:00 WIB",
            primaryAction,
            content: body,
          });
        }

        if (ctx.is("error")) {
          const body = `<section class="kd-empty-panel">
            ${ctx.icon("warning-circle")}
            <h2 class="type-heading">Ringkasan belum bisa dimuat</h2>
            <p class="type-body kd-muted">Koneksi ke server sedang terganggu. Data views dan saldo kamu tetap aman.</p>
            <button type="button" class="kd-btn kd-btn-primary" data-state="default">Coba Lagi</button>
          </section>`;
          return workspaceShell(ctx, {
            role: "creator",
            active: "creator-dashboard",
            pageTitle: "Dashboard Kreator",
            subtitle: "Sinkronisasi views terakhir 00:00 WIB",
            primaryAction,
            content: body,
          });
        }

        if (ctx.is("empty")) {
          const body = `<div class="kd-stack-6">
            ${kpiStrip([
              { label: "Total Views", value: "0", note: "Diperbarui tiap 00:00 WIB" },
              { label: "Total Video", value: "0", note: "Belum ada klip diajukan" },
              { label: "Total Pendapatan", value: rp(0), note: "Dihitung setelah klip disetujui" },
              { label: "Saldo Siap Tarik", value: rp(0), note: "Minimal tarik Rp50.000" },
            ])}
            <section class="kd-panel kd-stack-4">
              <div class="kd-panel-head">
                <div>
                  <h2 class="type-heading">Mulai hasilkan dari klip pertamamu</h2>
                  <p class="type-small kd-muted">Selesaikan 2 langkah lagi untuk mengirim video ke kampanye pertama.</p>
                </div>
                <span class="type-small kd-muted kd-num">1 dari 3 selesai</span>
              </div>
              <div class="kd-progress" role="progressbar" aria-valuenow="33" aria-valuemin="0" aria-valuemax="100">
                <span class="kd-progress-fill" style="width:33%"></span>
              </div>
              <ol class="kd-checklist">
                <li class="kd-check-row is-done">
                  <span class="kd-check-dot">${ctx.icon("check", "bold")}</span>
                  <div class="kd-check-copy">
                    <p class="type-label">Akun Klipday dan email terverifikasi</p>
                    <p class="type-small kd-muted">Siap bergabung ke seluruh kampanye aktif tanpa minimal followers.</p>
                  </div>
                </li>
                <li class="kd-check-row">
                  <span class="kd-check-dot">2</span>
                  <div class="kd-check-copy">
                    <p class="type-label">Hubungkan akun TikTok publik</p>
                    <p class="type-small kd-muted">Cukup tempel kode verifikasi sementara di bio selama beberapa detik.</p>
                  </div>
                  <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm" data-go="campaign-detail" data-go-state="verify-tiktok">Hubungkan TikTok</button>
                </li>
                <li class="kd-check-row">
                  <span class="kd-check-dot">3</span>
                  <div class="kd-check-copy">
                    <p class="type-label">Pilih kampanye dan ajukan klip pertama</p>
                    <p class="type-small kd-muted">Unduh footage resmi brand, edit, unggah ke TikTok, lalu kirim tautannya.</p>
                  </div>
                  <button type="button" class="kd-btn kd-btn-primary kd-btn-sm" data-go="marketplace">Lihat Kampanye</button>
                </li>
              </ol>
            </section>
          </div>`;
          return workspaceShell(ctx, {
            role: "creator",
            active: "creator-dashboard",
            pageTitle: "Selamat datang, Rafi",
            subtitle: "Akun baru, tanpa minimal followers",
            primaryAction,
            content: body,
          });
        }

        const subs = ctx.store.submissions;
        const totalViews = subs.reduce((a, s) => a + s.views, 0);
        const joinedCampaigns = ctx.store.campaigns.filter((c) => c.joined);
        const topClips = [...subs].filter((s) => s.status === "approved").sort((a, b) => b.views - a.views).slice(0, 3);

        const body = `<div class="kd-stack-6">
          <div class="kd-greet-row">
            <div>
              <h2 class="type-title">Halo, Rafi Pratama</h2>
              <p class="type-small kd-muted">Akun TikTok terhubung: ${ctx.esc(ctx.store.tiktokHandle)} (Aktif)</p>
            </div>
            <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm" data-go="wallet">
              ${ctx.icon("wallet")}
              <span>Tarik Saldo (${rp(ctx.store.walletBalance)})</span>
            </button>
          </div>

          ${kpiStrip([
            { label: "Total Views Terverifikasi", value: num(totalViews), note: "Naik 18% dari pekan lalu", tone: "is-success" },
            { label: "Total Video Diajukan", value: String(subs.length), note: `${subs.filter((s) => s.status === "approved").length} disetujui, ${subs.filter((s) => s.status === "pending").length} ditinjau` },
            { label: "Total Pendapatan", value: rp(ctx.store.totalEarnings), note: "Akumulasi seluruh kampanye" },
            { label: "Saldo Siap Tarik", value: rp(ctx.store.walletBalance), note: "Siap dicairkan ke BCA", tone: "is-success" },
          ])}

          <div class="kd-cockpit-grid">
            <section class="kd-panel">
              <div class="kd-panel-head">
                <h3 class="type-heading">Submisi Kampanye Terbaru</h3>
                <button type="button" class="kd-text-link" data-go="marketplace">Cari kampanye baru</button>
              </div>
              <div class="kd-list">
                ${subs
                  .map(
                    (s) => `<div class="kd-media-row" data-action="selectCampaign" data-id="${s.campaignId}" data-go="campaign-detail">
                  <img src="${ctx.img(s.seed, 160, 220)}" alt="Thumbnail klip ${ctx.esc(s.clipTitle)}" class="kd-thumb-vert" />
                  <div class="kd-row-copy">
                    <p class="type-label kd-truncate">${ctx.esc(s.clipTitle)}</p>
                    <div class="kd-meta-row">
                      <span class="type-caption kd-muted">${ctx.esc(s.campaignTitle)}</span>
                      <span class="type-caption kd-muted">${ctx.esc(s.handle)}</span>
                    </div>
                  </div>
                  <div class="kd-row-metrics">
                    <span class="type-label kd-num">${s.earnings > 0 ? rp(s.earnings) : `${compactViews(s.views)} views`}</span>
                    ${statusText(ctx, s.status)}
                  </div>
                </div>`
                  )
                  .join("")}
              </div>
            </section>

            <section class="kd-panel">
              <div class="kd-panel-head">
                <h3 class="type-heading">Kampanye Aktif Diikuti</h3>
                <span class="type-small kd-muted kd-num">${joinedCampaigns.length} aktif</span>
              </div>
              <div class="kd-compact-list">
                ${joinedCampaigns
                  .map((c) => {
                    const remPct = Math.round(((c.budgetTotal - c.budgetUsed) / c.budgetTotal) * 100);
                    return `<div class="kd-tier-card">
                      <div class="kd-tier-top">
                        <img src="${ctx.img(c.seed, 160, 120)}" alt="Poster ${ctx.esc(c.title)}" class="kd-thumb-sq" />
                        <div class="kd-row-copy">
                          <p class="type-label kd-truncate">${ctx.esc(c.title)}</p>
                          <p class="type-caption kd-muted kd-num">${rp(c.cpm)} / 1K views</p>
                          <p class="type-caption kd-muted">Budget tersisa ${remPct}%</p>
                        </div>
                      </div>
                      <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm kd-btn-block" data-action="selectCampaign" data-id="${c.id}" data-go="campaign-detail" data-go-state="submit">
                        ${ctx.icon("upload-simple")}
                        <span>Kirim Video</span>
                      </button>
                    </div>`;
                  })
                  .join("")}
              </div>
            </section>
          </div>

          <section class="kd-panel">
            <div class="kd-panel-head">
              <h3 class="type-heading">Video Klip Terbaik Kamu</h3>
              <span class="type-small kd-muted">Urut berdasarkan views terverifikasi</span>
            </div>
            <div class="kd-top-clips-grid">
              ${topClips
                .map(
                  (clip) => `<div class="kd-clip-card" data-action="selectCampaign" data-id="${clip.campaignId}" data-go="campaign-detail">
                <img src="${ctx.img(clip.seed, 200, 260)}" alt="Klip ${ctx.esc(clip.clipTitle)}" class="kd-thumb-vert" />
                <div class="kd-row-copy">
                  <p class="type-label kd-truncate">${ctx.esc(clip.clipTitle)}</p>
                  <p class="type-caption kd-muted kd-truncate">${ctx.esc(clip.campaignTitle)}</p>
                  <div class="kd-meta-row">
                    <span class="type-small kd-num">${num(clip.views)} views</span>
                    <span class="type-small is-success kd-num">${rp(clip.earnings)}</span>
                  </div>
                </div>
              </div>`
                )
                .join("")}
            </div>
          </section>
        </div>`;

        return workspaceShell(ctx, {
          role: "creator",
          active: "creator-dashboard",
          pageTitle: "Dashboard Kreator",
          subtitle: "Update views harian 00:00 WIB",
          primaryAction,
          content: body,
        });
      },
    },

    /* 3. CAMPAIGN MARKETPLACE */
    {
      id: "marketplace",
      title: "Jelajah Kampanye",
      group: "Kreator",
      icon: "compass",
      route: "/creator-dashboard/campaigns",
      description:
        "Etalase kampanye aktif dengan tarif CPM, batas penghasilan per klip, dan indikator sisa budget escrow yang jujur.",
      states: [
        { id: "default", label: "Semua Kampanye" },
        { id: "filtered", label: "Filter F&B & Skincare" },
        { id: "empty", label: "Tidak Ditemukan", note: "Menampilkan kata kunci yang dicari dan satu tombol untuk mereset filter." },
        { id: "loading", label: "Memuat" },
      ],
      notes: [
        "Setiap kartu menampilkan Tarif CPM, Maks per Klip, dan Budget Tersisa sebelum kreator perlu membuka halaman detail.",
        "Kampanye dengan sisa budget 10% atau kurang otomatis diberi penanda Hampir Tutup sesuai aturan penutupan 00:00 WIB.",
        "Kontrol segmen kategori menyatu penuh hingga tepi container tanpa celah padding sudut.",
      ],
      refs: ["Airbnb", "Linear"],
      render: (ctx) => {
        const featured = ctx.store.campaigns[0];
        const all = ctx.store.campaigns;
        const list = ctx.is("empty")
          ? []
          : ctx.is("filtered")
          ? all.filter((c) => c.category === "F&B" || c.category === "Skincare")
          : all;

        const filterToolbar = `<div class="kd-toolbar">
          <div class="kd-seg-edge" role="tablist" aria-label="Filter kategori">
            <button type="button" role="tab" class="kd-edge-tab ${!ctx.is("filtered") && !ctx.is("empty") ? "is-on" : ""}" aria-selected="${!ctx.is("filtered") && !ctx.is("empty")}" data-state="default">Semua (${all.length})</button>
            <button type="button" role="tab" class="kd-edge-tab ${ctx.is("filtered") ? "is-on" : ""}" aria-selected="${ctx.is("filtered")}" data-state="filtered">F&B & Skincare</button>
            <button type="button" role="tab" class="kd-edge-tab ${ctx.is("empty") ? "is-on" : ""}" aria-selected="${ctx.is("empty")}" data-state="empty">Teknologi</button>
          </div>
          <label class="kd-search-box">
            ${ctx.icon("magnifying-glass")}
            <input class="kd-search-input" type="search" placeholder="Cari brand atau produk..." value="${ctx.is("empty") ? "Laptop Gaming" : ""}" aria-label="Cari kampanye" />
          </label>
        </div>`;

        const spotlightRemPct = Math.round(((featured.budgetTotal - featured.budgetUsed) / featured.budgetTotal) * 100);
        const spotlight = `<section class="kd-spotlight" aria-label="Kampanye unggulan">
          <div class="kd-spotlight-media">
            <img src="${ctx.img(featured.seed, 900, 500)}" alt="Kampanye unggulan ${ctx.esc(featured.title)}" class="kd-camp-img" />
          </div>
          <div class="kd-spotlight-body">
            <div class="kd-meta-row">
              <span class="type-caption kd-muted">Kampanye Unggulan</span>
              <span class="type-caption kd-muted">${ctx.esc(featured.category)}</span>
            </div>
            <h2 class="type-title">${ctx.esc(featured.title)}</h2>
            <p class="type-body kd-muted">${ctx.esc(featured.description)}</p>
            <div class="kd-spotlight-stats">
              <div>
                <span class="type-caption kd-muted">Tarif CPM</span>
                <p class="type-heading kd-num">${rp(featured.cpm)}</p>
              </div>
              <div>
                <span class="type-caption kd-muted">Maks per Klip</span>
                <p class="type-heading kd-num">${rp(featured.maxPerClip)}</p>
              </div>
              <div>
                <span class="type-caption kd-muted">Budget Tersisa</span>
                <p class="type-heading kd-num">${spotlightRemPct}%</p>
              </div>
            </div>
            <div class="kd-spotlight-actions">
              <button type="button" class="kd-btn kd-btn-primary" data-action="selectCampaign" data-id="${featured.id}" data-go="campaign-detail">
                <span>Lihat Brief & Gabung</span>
                ${ctx.icon("arrow-right", "bold")}
              </button>
              <button type="button" class="kd-btn kd-btn-secondary" data-action="selectCampaign" data-id="${featured.id}" data-go="campaign-detail" data-go-state="submit">
                <span>Langsung Ajukan Video</span>
              </button>
            </div>
          </div>
        </section>`;

        let gridContent = "";
        if (ctx.is("loading")) {
          gridContent = `<div class="kd-camp-grid" aria-busy="true">${ctx
            .range(3)
            .map(() => `<div class="kd-camp-card">${skel("100%", 170, "is-block")}<div class="kd-camp-body">${skel("45%", 12)}${skel("85%", 18)}${skel("100%", 36, "is-block")}</div></div>`)
            .join("")}</div>`;
        } else if (!list.length) {
          gridContent = `<section class="kd-empty-panel">
            ${ctx.icon("magnifying-glass")}
            <h2 class="type-heading">Tidak ada kampanye untuk "Laptop Gaming"</h2>
            <p class="type-body kd-muted">Coba hapus kata kunci atau pilih kategori lain untuk melihat kampanye yang masih dibuka.</p>
            <button type="button" class="kd-btn kd-btn-secondary" data-state="default">Tampilkan Semua Kampanye</button>
          </section>`;
        } else {
          gridContent = `<div class="kd-camp-grid">${list.map((c) => campaignCard(ctx, c)).join("")}</div>`;
        }

        const body = `<div class="kd-stack-6">
          ${!ctx.is("loading") && !ctx.is("empty") ? spotlight : ""}
          <section class="kd-stack-4">
            <div class="kd-panel-head">
              <h2 class="type-heading">Lihat Semua Kampanye (${list.length})</h2>
            </div>
            ${filterToolbar}
            ${gridContent}
          </section>
        </div>`;

        return workspaceShell(ctx, {
          role: "creator",
          active: "marketplace",
          pageTitle: "Jelajah Kampanye",
          subtitle: "Seluruh anggaran kampanye telah dikunci di escrow",
          primaryAction: `<button type="button" class="kd-btn kd-btn-secondary" data-go="creator-dashboard">${ctx.icon("video-camera")}<span>Submisi Saya</span></button>`,
          content: body,
        });
      },
    },

    /* 4. CAMPAIGN DETAIL + IN-CONTEXT SUBMISSION MODAL */
    {
      id: "campaign-detail",
      title: "Detail Kampanye & Submit",
      group: "Kreator",
      icon: "film-strip",
      route: (ctx) => `/campaigns/${selectedCampaign(ctx).id}`,
      description:
        "Panduan brief akordeon dan materi clipping di kiri, metrik reward dan sisa budget di kanan, plus modal pengajuan video 2 kolom di konteks yang sama.",
      states: [
        { id: "default", label: "Brief & Materi" },
        {
          id: "submit",
          label: "Modal Ajukan Video",
          note: "Dialog 2 kolom in-context: ringkasan CPM di kiri, pemilihan klip TikTok dan kirim tautan di kanan tanpa pindah halaman.",
        },
        {
          id: "verify-tiktok",
          label: "Verifikasi Bio TikTok",
          note: "Kode kepemilikan sementara KD-7429 sekali pakai yang bisa langsung dihapus dari bio setelah akun aktif.",
        },
        {
          id: "submitted",
          label: "Berhasil Diajukan",
          note: "Konfirmasi jujur bahwa klip masuk antrean review brand dan views akan disinkronkan tiap 00:00 WIB.",
        },
      ],
      notes: [
        "Brief dan materi clipping ditampilkan dalam blok akordeon bersih langsung di halaman tanpa pop-up tambahan.",
        "Sidebar kanan memakai kartu netral tanpa lencana dekoratif MIN/MAKS atau tint merah yang memicu kesan error.",
        "Dialog pengajuan video menjaga konteks aturan dan tarif tetap terlihat agar kreator terhindar dari penolakan brief.",
      ],
      refs: ["Airbnb", "Stripe"],
      render: (ctx) => {
        const c = selectedCampaign(ctx);
        const remaining = c.budgetTotal - c.budgetUsed;
        const remPct = Math.max(0, Math.round((remaining / c.budgetTotal) * 100));
        const usedPct = 100 - remPct;

        let overlay = "";
        if (ctx.is("submit")) {
          overlay = `<div class="kd-overlay" data-state="default"></div>
          <div class="kd-modal is-wide" role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
            <div class="kd-modal-split">
              <div class="kd-modal-aside">
                <img src="${ctx.img(c.seed, 480, 270)}" alt="Poster ${ctx.esc(c.title)}" class="kd-modal-cover" />
                <p class="type-caption kd-muted">${ctx.esc(c.brand)}</p>
                <h3 class="type-subheading">${ctx.esc(c.title)}</h3>
                <div class="kd-aside-metrics">
                  <div><span class="type-caption kd-muted">Tarif CPM</span><strong class="type-label kd-num">${rp(c.cpm)}</strong></div>
                  <div><span class="type-caption kd-muted">Maks per Klip</span><strong class="type-label kd-num">${rp(c.maxPerClip)}</strong></div>
                  <div><span class="type-caption kd-muted">Minimal Views</span><strong class="type-label kd-num">${num(c.minViews)}</strong></div>
                </div>
                <p class="type-caption kd-muted">Pastikan hashtag wajib sudah terpasang di caption video TikTok kamu sebelum dikirim.</p>
              </div>
              <form class="kd-modal-form" data-action="submitClip">
                <header class="kd-modal-head">
                  <div>
                    <h2 class="type-heading" id="submit-modal-title">Ajukan Video TikTok</h2>
                    <p class="type-caption kd-muted">Akun terverifikasi: ${ctx.esc(ctx.store.tiktokHandle)}</p>
                  </div>
                  <button type="button" class="kd-icon-btn" data-state="default" aria-label="Tutup dialog">${ctx.icon("x")}</button>
                </header>
                <div class="kd-modal-body">
                  <div class="kd-handle-bar">
                    <span class="type-small">${ctx.esc(ctx.store.tiktokHandle)} (Terverifikasi)</span>
                    <button type="button" class="kd-text-link" data-state="verify-tiktok">Ganti Akun</button>
                  </div>
                  <label class="kd-field">
                    <span class="kd-field-label">Judul Klip (untuk catatan kamu)</span>
                    <input class="kd-input" name="clipTitle" value="Review cepat tekstur oat sebelum rapat" />
                  </label>
                  <label class="kd-field">
                    <span class="kd-field-label">Tautan Video TikTok Publik</span>
                    <input class="kd-input" name="videoUrl" value="https://www.tiktok.com/@rafi.clips/video/7449281720" />
                    <span class="type-caption kd-muted">Video harus bersifat publik agar sistem dapat memperbarui views tiap 00:00 WIB.</span>
                  </label>
                </div>
                <footer class="kd-modal-foot">
                  <button type="button" class="kd-btn kd-btn-ghost" data-state="default">Batal</button>
                  <button type="submit" class="kd-btn kd-btn-primary">${ctx.icon("paper-plane-tilt", "bold")}<span>Kirim Pengajuan</span></button>
                </footer>
              </form>
            </div>
          </div>`;
        } else if (ctx.is("verify-tiktok")) {
          overlay = `<div class="kd-overlay" data-state="default"></div>
          <div class="kd-modal" role="dialog" aria-modal="true" aria-labelledby="verify-title">
            <header class="kd-modal-head">
              <div>
                <h2 class="type-heading" id="verify-title">Verifikasi Akun TikTok</h2>
                <p class="type-caption kd-muted">Satu kali verifikasi untuk memastikan kepemilikan akun</p>
              </div>
              <button type="button" class="kd-icon-btn" data-state="default" aria-label="Tutup dialog">${ctx.icon("x")}</button>
            </header>
            <form class="kd-modal-body" data-action="verifyTiktok">
              <label class="kd-field">
                <span class="kd-field-label">Username TikTok</span>
                <input class="kd-input" name="handle" value="${ctx.esc(ctx.store.tiktokHandle)}" />
              </label>
              <div class="kd-code-box">
                <span class="type-caption kd-muted">Tempel kode ini di bio profil TikTok kamu</span>
                <div class="kd-code-row">
                  <strong class="type-title kd-mono">KD-7429</strong>
                  <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm" data-toast="Kode KD-7429 disalin ke papan klip">${ctx.icon("copy")}<span>Salin Kode</span></button>
                </div>
                <span class="type-caption kd-muted">Berlaku 10 menit. Setelah terhubung, kode boleh langsung dihapus dari bio.</span>
              </div>
              <footer class="kd-modal-foot">
                <button type="button" class="kd-btn kd-btn-ghost" data-state="submit">Kembali</button>
                <button type="submit" class="kd-btn kd-btn-primary">${ctx.icon("check", "bold")}<span>Periksa Bio & Hubungkan</span></button>
              </footer>
            </form>
          </div>`;
        }

        const submittedBanner = ctx.is("submitted")
          ? `<section class="kd-notice-bar">
              <div class="kd-notice-copy">
                ${ctx.icon("check-circle", "fill")}
                <div>
                  <p class="type-label">Pengajuan klip berhasil dikirim ke ${ctx.esc(c.brand)}</p>
                  <p class="type-small kd-muted">Setelah disetujui brand, penghitungan views berjalan otomatis setiap hari pukul 00:00 WIB.</p>
                </div>
              </div>
              <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm" data-go="creator-dashboard">Lihat di Dashboard</button>
            </section>`
          : "";

        const body = `<div class="kd-stack-6">
          <div class="kd-detail-top">
            <button type="button" class="kd-back-link" data-back="marketplace">${ctx.icon("arrow-left")}<span>Kembali ke Kampanye</span></button>
          </div>

          ${submittedBanner}

          <section class="kd-detail-hero">
            <img src="${ctx.img(c.seed, 800, 420)}" alt="Banner kampanye ${ctx.esc(c.title)}" class="kd-detail-banner" />
            <div class="kd-detail-head">
              <div class="kd-detail-title-group">
                <div class="kd-meta-row">
                  <span class="type-small kd-muted">${ctx.esc(c.brand)}</span>
                  <span class="type-small kd-muted">${ctx.esc(c.category)}</span>
                  <span class="type-small kd-muted">Berakhir ${ctx.esc(c.endDate)}</span>
                </div>
                <h2 class="type-title">${ctx.esc(c.title)}</h2>
              </div>
              <button type="button" class="kd-btn kd-btn-secondary" data-toast="Menyalin tautan kampanye ke papan klip">
                ${ctx.icon("share-network")}
                <span>Bagikan</span>
              </button>
            </div>
          </section>

          <div class="kd-detail-grid">
            <div class="kd-stack-5">
              <section class="kd-panel kd-stack-3">
                <h3 class="type-heading">Tentang Kampanye</h3>
                <p class="type-body kd-muted">${ctx.esc(c.description)}</p>
              </section>

              <section class="kd-panel kd-stack-4">
                <h3 class="type-heading">Panduan Brief & Materi Clipping</h3>
                <details class="kd-acc" open>
                  <summary class="kd-acc-sum"><span class="type-label">Wajib ada di video kamu</span>${ctx.icon("caret-down")}</summary>
                  <ul class="kd-rule-list">${c.rules.map((r) => `<li class="type-small kd-muted">${ctx.esc(r)}</li>`).join("")}</ul>
                </details>
                <details class="kd-acc" open>
                  <summary class="kd-acc-sum"><span class="type-label">Rekomendasi Hook 3 Detik Pertama</span>${ctx.icon("caret-down")}</summary>
                  <ul class="kd-rule-list">${c.hooks.map((h) => `<li class="type-small kd-muted">${ctx.esc(h)}</li>`).join("")}</ul>
                </details>
                <details class="kd-acc" open>
                  <summary class="kd-acc-sum"><span class="type-label">Materi Clipping Resmi (${c.materials.length} berkas)</span>${ctx.icon("caret-down")}</summary>
                  <div class="kd-asset-list">
                    ${c.materials
                      .map(
                        (m) => `<div class="kd-asset-row">
                      <div class="kd-row-copy">
                        <p class="type-small">${ctx.esc(m.name)}</p>
                        <p class="type-caption kd-muted">${ctx.esc(m.size)}</p>
                      </div>
                      <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm" data-toast="Mengunduh ${ctx.esc(m.name)}">${ctx.icon("download-simple")}<span>Unduh</span></button>
                    </div>`
                      )
                      .join("")}
                  </div>
                </details>
              </section>
            </div>

            <aside class="kd-panel kd-stack-5 kd-sticky-aside">
              <div class="kd-stack-2">
                <div class="kd-budget-head">
                  <span class="type-label">Budget Tersisa ${remPct}%</span>
                  <span class="type-small kd-muted kd-num">${usedPct}% terpakai</span>
                </div>
                <div class="kd-progress" role="progressbar" aria-valuenow="${remPct}" aria-valuemin="0" aria-valuemax="100">
                  <span class="kd-progress-fill" style="width:${remPct}%"></span>
                </div>
                <p class="type-caption kd-muted kd-num">${rp(c.budgetUsed)} terpakai dari ${rp(c.budgetTotal)}</p>
              </div>

              <div class="kd-rate-grid">
                <div class="kd-rate-cell">
                  <span class="type-caption kd-muted">Tarif CPM</span>
                  <p class="type-heading kd-num">${rp(c.cpm)}</p>
                  <span class="type-caption kd-muted">per 1.000 views</span>
                </div>
                <div class="kd-rate-cell">
                  <span class="type-caption kd-muted">Maks per Klip</span>
                  <p class="type-heading kd-num">${rp(c.maxPerClip)}</p>
                  <span class="type-caption kd-muted">batas penghasilan</span>
                </div>
                <div class="kd-rate-cell">
                  <span class="type-caption kd-muted">Minimal Views</span>
                  <p class="type-heading kd-num">${num(c.minViews)}</p>
                  <span class="type-caption kd-muted">syarat mulai hitung</span>
                </div>
                <div class="kd-rate-cell">
                  <span class="type-caption kd-muted">Klip Disetujui</span>
                  <p class="type-heading kd-num">${c.activeClips}</p>
                  <span class="type-caption kd-muted">sedang tayang</span>
                </div>
              </div>

              <div class="kd-aside-foot">
                <p class="type-caption kd-muted">Platform aktif: TikTok publik. Pembaruan views otomatis tiap 00:00 WIB.</p>
                <button type="button" class="kd-btn kd-btn-primary kd-btn-block" data-state="submit">
                  ${ctx.icon("upload-simple", "bold")}
                  <span>Ajukan Video Sekarang</span>
                </button>
              </div>
            </aside>
          </div>
        </div>`;

        return workspaceShell(ctx, {
          role: "creator",
          active: "campaign-detail",
          pageTitle: "Detail Kampanye",
          subtitle: c.brand,
          primaryAction: `<button type="button" class="kd-btn kd-btn-secondary" data-go="marketplace">${ctx.icon("compass")}<span>Kampanye Lain</span></button>`,
          content: body,
          overlay,
        });
      },
    },

    /* 5. BRAND DASHBOARD + CURATION REVIEW DRAWER */
    {
      id: "brand-dashboard",
      title: "Dashboard Brand & Kurasi",
      group: "Brand",
      icon: "megaphone",
      route: "/brand-dashboard",
      description:
        "Pusat kendali brand untuk memantau realisasi anggaran escrow, performa kampanye aktif, dan menyetujui klip kreator tanpa keluar konteks.",
      states: [
        { id: "default", label: "Antrean Review Aktif" },
        {
          id: "review",
          label: "Drawer Kurasi Klip",
          note: "Meninjau klip, checklist kepatuhan brief, dan tombol Setujui atau Minta Revisi berdampingan dengan antrean.",
        },
        {
          id: "all-reviewed",
          label: "Antrean Selesai (Finish Line)",
          note: "Garis akhir yang tenang saat seluruh klip hari ini sudah selesai ditinjau.",
        },
        {
          id: "create-campaign",
          label: "Drawer Buat Kampanye",
          note: "Estimator cepat tarif CPM, estimasi tayangan, dan kunci dana escrow dari dompet brand.",
        },
        { id: "empty", label: "Brand Baru (Day 0)", note: "Panduan 3 langkah isi saldo, buat kampanye, dan kunci escrow." },
      ],
      notes: [
        "Menggunakan istilah Anggaran Terpakai (bukan Alokasi Anggaran) dengan angka Rp X dari Rp Y yang langsung terbaca.",
        "Antrean review di kolom kanan memakai pola kartu 2 tingkat agar tombol Tinjau Klip selalu penuh dan mudah diklik.",
        "Setelah seluruh klip disetujui, antrean menampilkan garis akhir yang tenang alih-alih ruang kosong yang membingungkan.",
      ],
      refs: ["Linear", "Stripe"],
      render: (ctx) => {
        const primaryAction = `<button type="button" class="kd-btn kd-btn-primary" data-state="create-campaign">${ctx.icon("plus", "bold")}<span>Buat Kampanye</span></button>`;

        if (ctx.is("empty")) {
          const body = `<div class="kd-stack-6">
            ${kpiStrip([
              { label: "Total Views Organik", value: "0", note: "Mulai terhitung saat klip tayang" },
              { label: "Klip Disetujui", value: "0", note: "Belum ada kampanye aktif" },
              { label: "Anggaran Terpakai", value: rp(0), note: "Dari Rp0 dana terkunci" },
              { label: "Saldo Dompet Escrow", value: rp(0), note: "Isi saldo via VA atau QRIS" },
            ])}
            <section class="kd-panel kd-stack-4">
              <div class="kd-panel-head">
                <div>
                  <h2 class="type-heading">Luncurkan kampanye clipping pertamamu</h2>
                  <p class="type-small kd-muted">Hanya bayar untuk views terverifikasi dari video yang kamu setujui.</p>
                </div>
                <span class="type-small kd-muted">0 dari 3 selesai</span>
              </div>
              <ol class="kd-checklist">
                <li class="kd-check-row">
                  <span class="kd-check-dot">1</span>
                  <div class="kd-check-copy">
                    <p class="type-label">Isi saldo dompet brand</p>
                    <p class="type-small kd-muted">Transfer bank, Virtual Account, atau QRIS. Sisa dana kampanye selalu kembali utuh.</p>
                  </div>
                  <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm" data-go="wallet">Isi Saldo</button>
                </li>
                <li class="kd-check-row">
                  <span class="kd-check-dot">2</span>
                  <div class="kd-check-copy">
                    <p class="type-label">Susun brief, tarif CPM, dan materi mentah</p>
                    <p class="type-small kd-muted">Periode kampanye minimal 3 bulan dengan batas maksimal per klip yang bisa diatur.</p>
                  </div>
                  <button type="button" class="kd-btn kd-btn-primary kd-btn-sm" data-state="create-campaign">Buat Kampanye</button>
                </li>
                <li class="kd-check-row">
                  <span class="kd-check-dot">3</span>
                  <div class="kd-check-copy">
                    <p class="type-label">Kurasi klip kreator sebelum tayang</p>
                    <p class="type-small kd-muted">Setujui klip sesuai brief atau minta revisi hingga 2 putaran dengan catatan spesifik.</p>
                  </div>
                </li>
              </ol>
            </section>
          </div>`;
          return workspaceShell(ctx, {
            role: "brand",
            active: "brand-dashboard",
            pageTitle: "Dashboard Brand",
            subtitle: "Kopi Kenangan Studio",
            primaryAction,
            content: body,
          });
        }

        const queue = ctx.is("all-reviewed") ? [] : ctx.store.pendingReviews;
        const brandCamps = ctx.store.campaigns.slice(0, 3);
        const totalBrandViews = brandCamps.reduce((a, c) => a + c.totalViews, 0);
        const totalBrandClips = brandCamps.reduce((a, c) => a + c.activeClips, 0);
        const totalUsed = brandCamps.reduce((a, c) => a + c.budgetUsed, 0);
        const totalLocked = brandCamps.reduce((a, c) => a + c.budgetTotal, 0);

        let overlay = "";
        if (ctx.is("review") && queue.length) {
          const rev = selectedReview(ctx);
          overlay = `<div class="kd-overlay" data-state="default"></div>
          <aside class="kd-drawer" role="dialog" aria-modal="true" aria-labelledby="review-drawer-title">
            <header class="kd-modal-head">
              <div>
                <h2 class="type-heading" id="review-drawer-title">Tinjau Klip Kreator</h2>
                <p class="type-caption kd-muted">${ctx.esc(rev.campaignTitle)}</p>
              </div>
              <button type="button" class="kd-icon-btn" data-state="default" aria-label="Tutup panel">${ctx.icon("x")}</button>
            </header>
            <div class="kd-drawer-body">
              <div class="kd-review-preview">
                <img src="${ctx.img(rev.seed, 540, 320)}" alt="Pratinjau video ${ctx.esc(rev.clipTitle)}" class="kd-review-img" />
                <div class="kd-review-meta">
                  <span class="type-label">${ctx.esc(rev.clipTitle)}</span>
                  <div class="kd-meta-row">
                    <span class="type-caption kd-muted">${ctx.esc(rev.creator)} (${ctx.esc(rev.handle)})</span>
                    <span class="type-caption kd-muted">${ctx.esc(rev.duration)}</span>
                    <span class="type-caption kd-muted kd-num">${num(rev.viewsNow)} views awal</span>
                  </div>
                </div>
              </div>
              <div class="kd-stack-2">
                <p class="type-small">Caption TikTok</p>
                <p class="type-small kd-muted kd-quote-box">${ctx.esc(rev.caption)}</p>
              </div>
              <div class="kd-stack-2">
                <p class="type-small">Pengecekan Brief Otomatis</p>
                <ul class="kd-check-plain">
                  ${rev.checklist.map((item) => `<li class="type-small kd-muted">${ctx.icon("check-circle", "fill")}<span>${ctx.esc(item)}</span></li>`).join("")}
                </ul>
              </div>
              <label class="kd-field">
                <span class="kd-field-label">Catatan untuk Kreator (wajib jika meminta revisi)</span>
                <textarea class="kd-input kd-textarea" rows="3" placeholder="Contoh: Perjelas tampilan logo produk pada 3 detik pertama."></textarea>
              </label>
            </div>
            <footer class="kd-drawer-foot">
              <button type="button" class="kd-btn kd-btn-secondary" data-action="requestRevision" data-id="${rev.id}">Minta Revisi</button>
              <button type="button" class="kd-btn kd-btn-primary" data-action="approveReview" data-id="${rev.id}">${ctx.icon("check", "bold")}<span>Setujui Klip</span></button>
            </footer>
          </aside>`;
        } else if (ctx.is("create-campaign")) {
          overlay = `<div class="kd-overlay" data-state="default"></div>
          <aside class="kd-drawer" role="dialog" aria-modal="true" aria-labelledby="create-camp-title">
            <header class="kd-modal-head">
              <div>
                <h2 class="type-heading" id="create-camp-title">Buat Kampanye Baru</h2>
                <p class="type-caption kd-muted">Saldo dompet tersedia: ${rp(ctx.store.brandEscrowBalance)}</p>
              </div>
              <button type="button" class="kd-icon-btn" data-state="default" aria-label="Tutup panel">${ctx.icon("x")}</button>
            </header>
            <form class="kd-drawer-body" data-action="createCampaign">
              <label class="kd-field">
                <span class="kd-field-label">Nama Kampanye</span>
                <input class="kd-input" name="title" value="Kopi Kenangan Matcha Cold Foam" />
              </label>
              <div class="kd-field-row">
                <label class="kd-field">
                  <span class="kd-field-label">Tarif CPM (per 1.000 views)</span>
                  <input class="kd-input" name="cpm" type="number" value="5000" />
                </label>
                <label class="kd-field">
                  <span class="kd-field-label">Total Anggaran Escrow (Rp)</span>
                  <input class="kd-input" name="budget" type="number" value="25000000" />
                </label>
              </div>
              <div class="kd-estimator">
                <p class="type-caption kd-muted">Estimasi jangkauan terverifikasi</p>
                <p class="type-title kd-num">5.000.000 views</p>
                <p class="type-caption kd-muted">Periode minimal 3 bulan. Sisa dana tidak terpakai kembali otomatis ke dompet brand.</p>
              </div>
              <footer class="kd-drawer-foot">
                <button type="button" class="kd-btn kd-btn-ghost" data-state="default">Batal</button>
                <button type="submit" class="kd-btn kd-btn-primary">${ctx.icon("lock-simple", "bold")}<span>Kunci Escrow & Ajukan</span></button>
              </footer>
            </form>
          </aside>`;
        }

        const queueContent = queue.length
          ? `<div class="kd-compact-list">
              ${queue
                .map(
                  (r) => `<div class="kd-tier-card">
                <div class="kd-tier-top">
                  <img src="${ctx.img(r.seed, 160, 120)}" alt="Klip dari ${ctx.esc(r.creator)}" class="kd-thumb-sq" />
                  <div class="kd-row-copy">
                    <p class="type-label kd-truncate">${ctx.esc(r.clipTitle)}</p>
                    <p class="type-caption kd-muted">${ctx.esc(r.creator)}, ${ctx.esc(r.handle)}</p>
                    <p class="type-caption kd-muted">${ctx.esc(r.submittedAgo)}</p>
                  </div>
                </div>
                <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm kd-btn-block" data-action="openReview" data-id="${r.id}" data-state="review">
                  ${ctx.icon("play-circle")}
                  <span>Tinjau Klip</span>
                </button>
              </div>`
                )
                .join("")}
            </div>`
          : `<div class="kd-finish-box">
              ${ctx.icon("check-circle", "fill")}
              <p class="type-label">Semua klip sudah direview hari ini</p>
              <p class="type-small kd-muted">Tidak ada pengajuan tertunda. Klip baru dari kreator akan muncul otomatis di sini.</p>
            </div>`;

        const body = `<div class="kd-stack-6">
          ${kpiStrip([
            { label: "Total Views Organik", value: num(totalBrandViews), note: "Terverifikasi per 00:00 WIB", tone: "is-success" },
            { label: "Klip Disetujui & Tayang", value: String(totalBrandClips), note: `${queue.length} menunggu review` },
            { label: "Anggaran Terpakai", value: rp(totalUsed), note: `Dari ${rp(totalLocked)} terkunci` },
            { label: "Saldo Dompet Escrow", value: rp(ctx.store.brandEscrowBalance), note: "Siap untuk kampanye baru" },
          ])}

          <div class="kd-cockpit-grid">
            <section class="kd-panel">
              <div class="kd-panel-head">
                <h3 class="type-heading">Performa Kampanye Aktif</h3>
                <span class="type-small kd-muted">Realisasi anggaran escrow</span>
              </div>
              <div class="kd-list">
                ${brandCamps
                  .map((c) => {
                    const usedPct = Math.round((c.budgetUsed / c.budgetTotal) * 100);
                    return `<div class="kd-brand-camp-row" data-action="selectCampaign" data-id="${c.id}" data-go="campaign-detail">
                      <div class="kd-brand-camp-top">
                        <div class="kd-row-copy">
                          <p class="type-label">${ctx.esc(c.title)}</p>
                          <div class="kd-meta-row">
                            <span class="type-caption kd-muted kd-num">${c.activeClips} klip tayang</span>
                            <span class="type-caption kd-muted kd-num">${num(c.totalViews)} views</span>
                            <span class="type-caption kd-muted kd-num">CPM ${rp(c.cpm)}</span>
                          </div>
                        </div>
                        ${statusText(ctx, usedPct >= 90 ? "closing" : "active")}
                      </div>
                      <div class="kd-budget-block">
                        <div class="kd-budget-head">
                          <span class="type-caption kd-muted">Anggaran terpakai ${usedPct}%</span>
                          <span class="type-caption kd-muted kd-num">${rp(c.budgetUsed)} dari ${rp(c.budgetTotal)}</span>
                        </div>
                        <div class="kd-progress" role="progressbar" aria-valuenow="${usedPct}" aria-valuemin="0" aria-valuemax="100">
                          <span class="kd-progress-fill" style="width:${usedPct}%"></span>
                        </div>
                      </div>
                    </div>`;
                  })
                  .join("")}
              </div>
            </section>

            <section class="kd-panel">
              <div class="kd-panel-head">
                <h3 class="type-heading">Antrean Review Video</h3>
                <span class="type-small ${queue.length ? "is-warning" : "is-success"} kd-num">${queue.length} menunggu</span>
              </div>
              ${queueContent}
            </section>
          </div>
        </div>`;

        return workspaceShell(ctx, {
          role: "brand",
          active: "brand-dashboard",
          pageTitle: "Dashboard Brand",
          subtitle: "Kopi Kenangan Studio",
          primaryAction,
          content: body,
          overlay,
        });
      },
    },

    /* 6. WALLET & TRANSACTION LEDGER */
    {
      id: "wallet",
      title: "Dompet & Mutasi",
      group: "Keuangan",
      icon: "wallet",
      route: "/creator-dashboard/wallet",
      description:
        "Saldo siap tarik, rekening KYC terverifikasi, riwayat mutasi tabular, dan dialog penarikan dengan validasi minimal Rp50.000.",
      states: [
        { id: "default", label: "Riwayat Mutasi" },
        {
          id: "withdraw",
          label: "Modal Tarik Saldo",
          note: "Menampilkan tujuan rekening utama terverifikasi dan aturan minimal penarikan Rp50.000 secara transparan.",
        },
        {
          id: "withdraw-error",
          label: "Validasi Gagal",
          note: "Pesan error inline tepat di bawah kolom nominal dengan panduan perbaikan yang jelas.",
        },
        { id: "empty", label: "Belum Ada Transaksi" },
        { id: "loading", label: "Memuat" },
      ],
      notes: [
        "Semua angka Rupiah memakai jenis huruf sans-serif dengan tabular-nums (tanpa font-mono) dan warna teks netral agar mudah dipindai.",
        "Status mutasi (Selesai, Diproses Admin) memakai tipografi polos plus ikon, bukan kotak pill berwarna.",
        "Di bawah 640 px tabel mutasi otomatis berubah menjadi daftar kartu bertumpuk tanpa gulir horizontal.",
      ],
      refs: ["Stripe", "Linear"],
      render: (ctx) => {
        const primaryAction = `<button type="button" class="kd-btn kd-btn-primary" data-state="withdraw">${ctx.icon("arrow-up-right", "bold")}<span>Tarik Saldo</span></button>`;

        let overlay = "";
        if (ctx.is("withdraw") || ctx.is("withdraw-error")) {
          const hasErr = ctx.is("withdraw-error");
          overlay = `<div class="kd-overlay" data-state="default"></div>
          <div class="kd-modal" role="dialog" aria-modal="true" aria-labelledby="wd-modal-title">
            <header class="kd-modal-head">
              <div>
                <h2 class="type-heading" id="wd-modal-title">Tarik Saldo Dompet</h2>
                <p class="type-caption kd-muted">Saldo aktif tersedia: ${rp(ctx.store.walletBalance)}</p>
              </div>
              <button type="button" class="kd-icon-btn" data-state="default" aria-label="Tutup dialog">${ctx.icon("x")}</button>
            </header>
            <form class="kd-modal-body" data-action="requestWithdraw">
              <div class="kd-payout-dest">
                <div>
                  <p class="type-label">Bank BCA 8420193842</p>
                  <p class="type-caption kd-muted">Rafi Pratama, rekening utama</p>
                </div>
                ${statusText(ctx, "approved")}
              </div>
              <label class="kd-field">
                <span class="kd-field-label">Nominal Penarikan (Rp)</span>
                <input class="kd-input ${hasErr ? "is-invalid" : ""}" name="amount" type="number" value="${hasErr ? "25000" : "250000"}" aria-invalid="${hasErr}" />
                ${
                  hasErr
                    ? `<span class="type-caption is-danger">Minimal penarikan adalah Rp50.000. Ubah nominal menjadi Rp50.000 atau lebih.</span>`
                    : `<span class="type-caption kd-muted">Minimal Rp50.000. Potongan komisi platform belum diberlakukan sehingga saldo ditransfer utuh.</span>`
                }
              </label>
              <footer class="kd-modal-foot">
                <button type="button" class="kd-btn kd-btn-ghost" data-state="default">Batal</button>
                <button type="submit" class="kd-btn kd-btn-primary">${ctx.icon("check", "bold")}<span>Ajukan Penarikan</span></button>
              </footer>
            </form>
          </div>`;
        }

        const txList = ctx.is("empty") ? [] : ctx.store.transactions;

        const body = `<div class="kd-stack-6">
          ${kpiStrip([
            { label: "Saldo Siap Tarik", value: rp(ctx.store.walletBalance), note: "Minimal penarikan Rp50.000", tone: "is-success" },
            { label: "Total Penghasilan Kampanye", value: rp(ctx.store.totalEarnings), note: "Dari seluruh klip terverifikasi" },
            { label: "Total Dicairkan", value: rp(ctx.store.totalWithdrawn), note: "Masuk ke BCA dan GoPay" },
            { label: "Rekening Utama", value: "BCA 3842", note: "Rafi Pratama, terverifikasi" },
          ])}

          <section class="kd-panel kd-table-panel">
            <div class="kd-table-head-bar">
              <h2 class="type-heading">Riwayat Mutasi</h2>
              <div class="kd-seg-edge" role="tablist" aria-label="Filter transaksi">
                <button type="button" role="tab" class="kd-edge-tab is-on" aria-selected="true" data-state="default">Semua</button>
                <button type="button" role="tab" class="kd-edge-tab" aria-selected="false" data-toast="Menampilkan mutasi penghasilan kampanye">Penghasilan</button>
                <button type="button" role="tab" class="kd-edge-tab" aria-selected="false" data-toast="Menampilkan mutasi penarikan saldo">Penarikan</button>
              </div>
            </div>

            ${
              ctx.is("loading")
                ? `<div class="kd-table-skel" aria-busy="true">${ctx
                    .range(5)
                    .map(() => `<div class="kd-tx-row">${skel("68%", 14)}${skel("84px", 14)}${skel("96px", 14)}${skel("80px", 14)}</div>`)
                    .join("")}</div>`
                : txList.length
                ? `<div class="kd-tx-table" role="table" aria-label="Daftar mutasi dompet">
                    <div class="kd-tx-row is-head" role="row">
                      <span role="columnheader">Keterangan</span>
                      <span role="columnheader">Tanggal</span>
                      <span role="columnheader" class="kd-align-right">Nominal</span>
                      <span role="columnheader" class="kd-align-right">Status</span>
                    </div>
                    ${txList
                      .map(
                        (tx) => `<div class="kd-tx-row" role="row">
                      <span class="kd-tx-title" role="cell">
                        <span class="type-label">${ctx.esc(tx.title)}</span>
                        <span class="type-caption kd-muted">${ctx.esc(tx.meta)}</span>
                      </span>
                      <span class="type-small kd-muted" role="cell">${ctx.fmt.date(tx.date, "short")}</span>
                      <span class="type-label kd-num kd-align-right" role="cell">${tx.amount > 0 ? `+${rp(tx.amount)}` : rp(tx.amount)}</span>
                      <span class="kd-align-right" role="cell">${statusText(ctx, tx.status)}</span>
                    </div>`
                      )
                      .join("")}
                  </div>`
                : `<div class="kd-empty-panel is-flat">
                    ${ctx.icon("wallet")}
                    <h3 class="type-heading">Belum ada riwayat transaksi</h3>
                    <p class="type-body kd-muted">Pendapatan dari klip yang disetujui akan muncul otomatis setelah pembaruan views pukul 00:00 WIB.</p>
                    <button type="button" class="kd-btn kd-btn-primary" data-go="marketplace">Cari Kampanye Pertama</button>
                  </div>`
            }
          </section>
        </div>`;

        return workspaceShell(ctx, {
          role: "creator",
          active: "wallet",
          pageTitle: "Dompet Kreator",
          subtitle: "Mutasi penghasilan dan penarikan ke rekening terverifikasi",
          primaryAction,
          content: body,
          overlay,
        });
      },
    },
  ];

  /* ---------- interactive actions ---------- */
  const actions = {
    selectCampaign(ctx, el) {
      if (el.dataset.id) ctx.store.selectedCampaignId = el.dataset.id;
    },
    openReview(ctx, el) {
      if (el.dataset.id) ctx.store.selectedReviewId = el.dataset.id;
    },
    submitClip(ctx, form) {
      const f = ctx.formData(form);
      const c = selectedCampaign(ctx);
      ctx.store.submissions.unshift({
        id: `sub-${Date.now()}`,
        campaignId: c.id,
        campaignTitle: c.title,
        handle: ctx.store.tiktokHandle,
        clipTitle: f.clipTitle || "Klip baru diajukan",
        views: 0,
        earnings: 0,
        status: "pending",
        submittedAt: iso(0),
        seed: c.seed,
      });
      c.joined = true;
      ctx.setState("submitted");
      ctx.toast("Klip dikirim ke antrean review brand", { icon: "check-circle" });
    },
    verifyTiktok(ctx, form) {
      const f = ctx.formData(form);
      const raw = (f.handle || "@rafi.clips").trim();
      ctx.store.tiktokHandle = raw.startsWith("@") ? raw : `@${raw}`;
      ctx.store.tiktokVerified = true;
      ctx.setState("submit");
      ctx.toast(`Akun ${ctx.store.tiktokHandle} berhasil terhubung`, { icon: "check-circle" });
    },
    approveReview(ctx, el) {
      const idx = ctx.store.pendingReviews.findIndex((r) => r.id === el.dataset.id);
      if (idx < 0) return;
      const [removed] = ctx.store.pendingReviews.splice(idx, 1);
      ctx.store.campaigns[0].activeClips += 1;
      if (!ctx.store.pendingReviews.length) ctx.setState("all-reviewed");
      else ctx.setState("default");
      ctx.toast(`Klip ${removed.handle} disetujui dan mulai dihitung`, {
        icon: "check-circle",
        action: "Batalkan",
        onAction: () => {
          ctx.store.pendingReviews.splice(idx, 0, removed);
          ctx.store.campaigns[0].activeClips -= 1;
          ctx.setState("default");
        },
      });
    },
    requestRevision(ctx, el) {
      const idx = ctx.store.pendingReviews.findIndex((r) => r.id === el.dataset.id);
      if (idx < 0) return;
      const [removed] = ctx.store.pendingReviews.splice(idx, 1);
      if (!ctx.store.pendingReviews.length) ctx.setState("all-reviewed");
      else ctx.setState("default");
      ctx.toast(`Permintaan revisi dikirim ke ${removed.handle}`, { icon: "paper-plane-tilt" });
    },
    createCampaign(ctx, form) {
      const f = ctx.formData(form);
      const budget = Math.max(1000000, Number(f.budget) || 25000000);
      const cpm = Math.max(1000, Number(f.cpm) || 5000);
      ctx.store.campaigns.unshift({
        id: `cmp-${Date.now()}`,
        title: f.title || "Kampanye Baru",
        brand: "Kopi Kenangan",
        category: "F&B",
        cpm,
        minViews: 2000,
        maxPerClip: 500000,
        budgetTotal: budget,
        budgetUsed: 0,
        activeClips: 0,
        totalViews: 0,
        endDate: "30 Jun 2027",
        seed: "matcha-cold-foam",
        joined: false,
        description: "Kampanye baru siap ditinjau admin sebelum tayang di etalase kreator.",
        rules: ["Rasio vertikal 9:16 tanpa watermark.", "Tampilkan produk jelas di 3 detik pertama."],
        hooks: ["Menu baru yang bikin kerja siang makin fokus."],
        materials: [{ name: "Materi Footage Resmi.mp4", size: "96 MB" }],
      });
      ctx.store.brandEscrowBalance = Math.max(0, ctx.store.brandEscrowBalance - budget);
      ctx.setState("default");
      ctx.toast("Dana escrow dikunci dan kampanye dikirim ke review admin", { icon: "lock-simple" });
    },
    requestWithdraw(ctx, form) {
      const f = ctx.formData(form);
      const amt = Number(f.amount) || 0;
      if (amt < 50000 || amt > ctx.store.walletBalance) {
        ctx.setState("withdraw-error");
        return;
      }
      ctx.store.walletBalance -= amt;
      ctx.store.transactions.unshift({
        id: `TX-${Date.now().toString().slice(-4)}`,
        type: "withdrawal",
        title: "Penarikan ke BCA 8420193842",
        meta: "Rafi Pratama, menunggu verifikasi admin",
        date: iso(0),
        amount: -amt,
        status: "processing",
      });
      ctx.setState("default");
      ctx.toast(`Penarikan ${rp(amt)} berhasil diajukan`, { icon: "check-circle" });
    },
  };

  /* ---------- config export ---------- */
  return {
    meta: {
      name: "Klipday",
      tagline: "Platform Clipping Video Pendek Indonesia",
      platform: "web",
      url: "app.klipday.com",
      locale: "id-ID",
      currency: "IDR",
      theme: "dark",
      startView: "overview",
    },
    fonts: [
      "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap",
    ],
    brief: {
      summary:
        "Klipday adalah marketplace clipping video pendek berbasis performa (CPM) dan escrow di Indonesia. Redesign Studio Slate menjaga warna crimson ikonik Klipday sambil menghadirkan permukaan gelap berlapis yang tenang, mode terang setara, hero produk anti-glow, dan hierarki data keuangan yang jernih.",
      audience:
        "Dua sisi pasar Indonesia: Kreator/Clipper (18+) yang memindai kampanye CPM di laptop dan mengecek update views 00:00 WIB dari ponsel, serta pemilik UMKM/Brand yang mengunci anggaran escrow dan mengkurasi klip di desktop.",
      personality: ["Jernih", "Tepercaya", "Modern"],
      principles: [
        {
          title: "Satu aksen dengan satu tugas",
          body: "Klipday Crimson (#E11D48) hadir hanya untuk tombol aksi utama, indikator navigasi tipis, dan bilah progres aktif. 90% layar tetap netral agar angka uang dan video menonjol tanpa kesan error.",
        },
        {
          title: "Angka finansial terbaca dalam 3 detik",
          body: "Tarif CPM, Budget Tersisa, Anggaran Terpakai, dan jadwal sinkronisasi 00:00 WIB selalu tampil terbuka memakai huruf sans-serif tabular-nums tanpa kotak ikon dekoratif.",
        },
        {
          title: "Krom tenang, ruang kerja fokus",
          body: "Sidebar tanpa blok merah solid dan top bar fungsional dengan konteks halaman, pencarian cepat, dan satu CTA kontekstual menjaga konsentrasi kreator dan brand.",
        },
        {
          title: "Anti-glow, produk jadi bukti",
          body: "Halaman depan membuang efek sorot neon dan menampilkan pratinjau ruang kerja Klipday yang bisa dicoba langsung dalam mode Kreator maupun Brand.",
        },
      ],
      loop: [
        {
          title: "Cue",
          body: "Pembaruan views harian 00:00 WIB dan etalase kampanye dengan tarif CPM serta sisa budget escrow yang jelas.",
          screen: "marketplace",
          state: "default",
        },
        {
          title: "Action",
          body: "Kreator meninjau brief akordeon dan mengajukan tautan klip TikTok langsung lewat modal 2 kolom tanpa pindah halaman.",
          screen: "campaign-detail",
          state: "submit",
        },
        {
          title: "Reward",
          body: "Brand menyetujui klip di drawer kurasi, views terakumulasi di dashboard, dan saldo siap ditarik muncul di dompet.",
          screen: "creator-dashboard",
          state: "default",
        },
        {
          title: "Investment",
          body: "Akun TikTok terverifikasi sekali pakai, rekening KYC tersimpan, dan riwayat klip terbaik membangun rekam jejak di Klipday.",
          screen: "wallet",
          state: "withdraw",
        },
      ],
      references: [
        {
          name: "Linear",
          file: "designs/linear.design.md",
          borrowed: "Permukaan gelap charcoal berlapis tanpa hitam murni, garis 1 px, sidebar tenang, dan kontrol fokus.",
        },
        {
          name: "Stripe",
          file: "designs/stripe.design.md",
          borrowed: "Kejelasan tabel mutasi, angka Rupiah tabular, dan konsistensi mode terang yang membangun rasa aman finansial.",
        },
        {
          name: "Airbnb",
          file: "designs/airbnb.design.md",
          borrowed: "Ritme kartu marketplace berbasis visual, filter bersih, dan disiplin satu aksen merah-crimson.",
        },
        {
          name: "Vercel",
          file: "designs/vercel.design.md",
          borrowed: "Hierarki tipografi maksimal bobot 600 dengan tracking rapat serta estetika anti-glow modern.",
        },
      ],
      research: [
        {
          title: "Keluhan utama clipper Indonesia: ketidakjelasan status saldo dan penolakan brief",
          body: "Menampilkan aturan brief akordeon, jadwal 00:00 WIB, dan batas 10% penutupan budget langsung di halaman kampanye mencegah klip viral gagal terhitung.",
          source: "https://klipaja.id",
        },
        {
          title: "Standar 2026: anti-glow dan pratinjau produk nyata di hero",
          body: "Pengguna B2B dan UMKM lebih cepat percaya pada halaman depan yang memperlihatkan UI asli dibanding efek neon abstrak.",
          source: "https://orbix.studio",
        },
        {
          title: "Pola pasar clipping global: progres sisa budget di kartu etalase",
          body: "Menunjukkan sisa dana escrow dan batas per klip langsung pada kartu kampanye mempercepat keputusan kreator memilih brief terbaik.",
          source: "https://whop.com",
        },
      ],
      hero: ["landing", "creator-dashboard", "marketplace"],
    },
    tokens: {
      colors: [
        { token: "background", name: "Canvas", group: "Surfaces", light: "#F6F7F9", dark: "#0A0B0E", usage: "Latar belakang halaman utama" },
        { token: "surface", name: "Surface", group: "Surfaces", light: "#FFFFFF", dark: "#12141A", usage: "Kartu, sidebar, top bar, modal dan drawer" },
        { token: "surface-2", name: "Surface Subtle", group: "Surfaces", light: "#ECEFF3", dark: "#1B1E27", usage: "Hover baris, jalur progres, kontrol segmen dan skeleton" },
        { token: "border", name: "Hairline", group: "Surfaces", light: "#DFE3EA", dark: "#262A36", usage: "Garis pembatas 1 px kartu, tabel dan panel" },
        { token: "control", name: "Control Border", group: "Surfaces", light: "#767E8E", dark: "#6B7285", usage: "Garis kontrol input dan indikator fokus non-aktif" },
        { token: "text", name: "Ink", group: "Text", light: "#111318", dark: "#F4F5F8", usage: "Judul, angka Rupiah, isi utama dan tautan netral" },
        { token: "text-muted", name: "Muted Ink", group: "Text", light: "#555C6B", dark: "#9AA2B3", usage: "Label kolom, metadata, keterangan waktu dan subteks" },
        { token: "primary", name: "Klipday Crimson", group: "Brand", light: "#E11D48", dark: "#E11D48", usage: "Tombol aksi utama, bilah progres aktif dan titik logo Klipday." },
        { token: "on-primary", name: "On Crimson", group: "Brand", light: "#FFFFFF", dark: "#FFFFFF", usage: "Teks dan ikon di atas tombol Klipday Crimson" },
        { token: "primary-soft", name: "Crimson Wash", group: "Brand", light: "#FDE8ED", dark: "#2B111A", usage: "Cincin fokus input dan sorotan halus aktif" },
        { token: "success", name: "Verified", group: "Status", light: "#0F766E", dark: "#34D399", usage: "Status disetujui, sinkron aktif dan tren positif (tipografi polos)" },
        { token: "warning", name: "Attention", group: "Status", light: "#B45309", dark: "#FBBF24", usage: "Menunggu review, revisi atau budget hampir tutup" },
        { token: "danger", name: "Error", group: "Status", light: "#B91C1C", dark: "#F87171", usage: "Validasi formulir gagal dan penolakan permanen" },
      ],
      contrast: [
        ["text", "background"],
        ["text", "surface"],
        ["text-muted", "background"],
        ["text-muted", "surface"],
        ["on-primary", "primary"],
        ["primary", "surface", "ui"],
        ["control", "surface", "ui"],
        ["success", "surface"],
        ["warning", "surface"],
        ["danger", "surface"],
      ],
      fonts: {
        display: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
        body: '"Instrument Sans", "Plus Jakarta Sans", system-ui, sans-serif',
        mono: '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace',
      },
      type: [
        { token: "display", font: "display", size: 42, weight: 600, line: 1.08, tracking: -0.03, usage: "Headline utama halaman beranda" },
        { token: "title", font: "display", size: 24, weight: 600, line: 1.2, tracking: -0.025, usage: "Judul bagian utama dan sapaan dashboard" },
        { token: "metric", font: "display", size: 26, weight: 600, line: 1.15, tracking: -0.02, features: '"tnum"', usage: "Angka KPI views dan Rupiah di strip utama", sample: "Rp2.413.000" },
        { token: "heading", font: "display", size: 17, weight: 600, line: 1.3, tracking: -0.015, usage: "Judul panel, kartu utama, modal dan drawer" },
        { token: "subheading", font: "display", size: 15, weight: 600, line: 1.35, tracking: -0.01, usage: "Judul kartu kampanye dan langkah alur" },
        { token: "body", font: "body", size: 14, weight: 400, line: 1.55, usage: "Paragraf deskripsi kampanye dan teks isi" },
        { token: "label", font: "body", size: 13, weight: 500, line: 1.35, usage: "Tombol, navigasi, judul baris dan label input" },
        { token: "small", font: "body", size: 12, weight: 400, line: 1.4, usage: "Teks pendukung, status tipografi dan tanggal" },
        { token: "caption", font: "body", size: 11, weight: 500, line: 1.3, usage: "Keterangan mikro, label tarif dan meta baris" },
      ],
      space: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64],
      radius: [
        { token: "xs", value: 6, usage: "Tag shortcut keyboard dan tombol kompak" },
        { token: "sm", value: 8, usage: "Input formulir, item navigasi dan thumbnail kecil" },
        { token: "md", value: 10, usage: "Tombol utama, kontrol segmen dan kartu ringkas" },
        { token: "lg", value: 12, usage: "Panel dashboard, kartu kampanye, modal dan drawer" },
        { token: "pill", value: 999, usage: "Avatar kreator, bilah progres dan switcher peran beranda" },
      ],
      shadow: [
        { token: "card", light: "0 1px 2px rgba(17, 19, 24, 0.04)", dark: "0 0 0 1px rgba(255, 255, 255, 0.02)", usage: "Angkat halus permukaan kartu pada mode terang" },
        { token: "pop", light: "0 20px 44px -14px rgba(17, 19, 24, 0.18)", dark: "0 24px 52px -12px rgba(0, 0, 0, 0.72)", usage: "Modal pengajuan video, drawer kurasi dan notifikasi toast" },
      ],
      motion: [
        { token: "fast", duration: 130, easing: "cubic-bezier(0.2, 0, 0, 1)", usage: "Hover tombol, transisi warna nav dan fokus input" },
        { token: "base", duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", usage: "Masuknya modal, drawer kurasi dan perpindahan halaman" },
      ],
    },
    data,
    screens,
    flows: [
      {
        id: "creator-loop",
        title: "Alur Utama Kreator (Temukan ke Submit)",
        description: "Dari beranda anti-glow ke etalase kampanye CPM, cek brief akordeon, lalu kirim tautan TikTok di modal 2 kolom.",
        steps: [
          { screen: "landing", state: "creator" },
          "marketplace",
          "campaign-detail",
          { screen: "campaign-detail", state: "submit" },
          { screen: "campaign-detail", state: "submitted" },
        ],
      },
      {
        id: "brand-curation",
        title: "Kurasi Klip & Escrow Brand",
        description: "Brand beralih dari beranda ke dashboard, meninjau klip di drawer kurasi, hingga mencapai garis akhir antrean.",
        steps: [
          { screen: "landing", state: "brand" },
          "brand-dashboard",
          { screen: "brand-dashboard", state: "review" },
          { screen: "brand-dashboard", state: "all-reviewed" },
        ],
      },
      {
        id: "creator-payout",
        title: "Pantau Views & Tarik Saldo Dompet",
        description: "Mengecek akumulasi views harian 00:00 WIB di dashboard lalu menarik saldo ke rekening BCA terverifikasi.",
        steps: [
          "creator-dashboard",
          "wallet",
          { screen: "wallet", state: "withdraw" },
          { screen: "wallet", state: "withdraw-error" },
        ],
      },
    ],
    actions,
    components: [
      {
        name: "Buttons",
        description: "Satu tombol Klipday Crimson untuk aksi utama per layar; sekunder netral untuk alternatif dan ghost untuk batal.",
        html: (ctx) =>
          `<button type="button" class="kd-btn kd-btn-primary">${ctx.icon("upload-simple", "bold")}<span>Ajukan Video</span></button>
           <button type="button" class="kd-btn kd-btn-secondary">${ctx.icon("download-simple")}<span>Unduh Materi</span></button>
           <button type="button" class="kd-btn kd-btn-ghost">Batal</button>
           <button type="button" class="kd-btn kd-btn-secondary kd-btn-sm">Tinjau Klip</button>`,
      },
      {
        name: "Typographic Statuses",
        description: "Status tipografi polos tanpa kotak pill atau border berwarna agar layar tetap tenang dan mudah dipindai.",
        html: (ctx) => ["approved", "pending", "revision", "rejected", "settled"].map((s) => statusText(ctx, s)).join(""),
      },
      {
        name: "Hairline KPI Strip",
        description: "Strip 4 kolom dengan garis pembatas 1 px, tanpa kotak ikon dekoratif, memakai angka sans-serif tabular-nums.",
        stageStyle: "display:block",
        html: () =>
          kpiStrip([
            { label: "Total Views Terverifikasi", value: "380.300", note: "Update 00:00 WIB", tone: "is-success" },
            { label: "Total Video", value: "4", note: "3 disetujui, 1 ditinjau" },
            { label: "Total Pendapatan", value: "Rp2.413.000", note: "Akumulasi kampanye" },
            { label: "Saldo Siap Tarik", value: "Rp685.000", note: "Minimal tarik Rp50.000", tone: "is-success" },
          ]),
      },
      {
        name: "Campaign Card",
        description: "Kartu etalase dengan visual 16:9, tarif CPM, batas per klip, dan bilah Budget Tersisa yang jujur.",
        stageStyle: "display:grid;grid-template-columns:minmax(0,340px)",
        html: (ctx) => campaignCard(ctx, data.campaigns[0]),
      },
      {
        name: "Seamless Segmented Tabs",
        description: "Kontrol segmen tanpa celah padding sudut; latar aktif mengisi penuh tepi pembatas.",
        stageStyle: "display:inline-flex",
        html: () =>
          `<div class="kd-seg-edge"><button type="button" class="kd-edge-tab is-on">Semua (4)</button><button type="button" class="kd-edge-tab">F&B</button><button type="button" class="kd-edge-tab">Skincare</button></div>`,
      },
      {
        name: "Form Field & Validation",
        description: "Label selalu di atas input 38 px dengan cincin fokus halus dan pesan perbaikan jelas saat gagal validasi.",
        stageStyle: "display:grid;gap:16px;max-width:360px",
        html: () =>
          `<label class="kd-field"><span class="kd-field-label">Nominal Penarikan (Rp)</span><input class="kd-input" value="250000" /></label>
           <label class="kd-field"><span class="kd-field-label">Nominal Penarikan (Rp)</span><input class="kd-input is-invalid" value="25000" /><span class="type-caption is-danger">Minimal penarikan adalah Rp50.000.</span></label>`,
      },
    ],
  };
})();
