import type { LegalDocumentSection } from '../types';

/**
 * Last revision date for the Terms of Service.
 */
export const TERMS_LAST_UPDATED = '20 Desember 2026';

/**
 * Structured sections for the Klipday Terms of Service (Syarat & Ketentuan Layanan).
 * Every clause mirrors real platform behavior or a stated policy, so update it together
 * with the code, the FAQ, and the rules page.
 */
export const TERMS_SECTIONS: readonly LegalDocumentSection[] = [
  {
    id: 'tentang-layanan',
    title: '1. Tentang Layanan Klipday',
    shortTitle: '1. Tentang Layanan',
    description: 'Peran Klipday, para pihak, dan alur layanan secara umum.',
    clauses: [
      {
        id: 'terms-1-1',
        title: '1.1 Peran Klipday',
        content:
          'Klipday adalah platform yang mempertemukan Brand dengan Clipper untuk mendistribusikan video pendek di TikTok, Instagram Reels, dan YouTube Shorts. Brand membuat kampanye Clipping atau UGC dan menyetor budget, Clipper membuat dan mengunggah video sesuai brief, dan Klipday menghitung views serta menyalurkan reward berdasarkan tarif CPM atau harga per video yang ditetapkan di kampanye.',
      },
      {
        id: 'terms-1-2',
        title: '1.2 Para Pihak',
        content: 'Syarat dan ketentuan ini berlaku bagi seluruh pengguna Klipday:',
        bulletPoints: [
          'Brand, yaitu pengguna yang membuat dan membiayai kampanye.',
          'Clipper, yaitu pengguna yang membuat video untuk kampanye dan menerima reward.',
          'Admin, yaitu tim Klipday yang memeriksa kampanye, memverifikasi pembayaran dan rekening, menyelesaikan kampanye, serta memproses penarikan.',
        ],
      },
      {
        id: 'terms-1-3',
        title: '1.3 Batasan Layanan',
        content:
          'Klipday tidak membeli iklan atas nama Brand, tidak memproduksi materi video sumber, dan tidak mengelola akun media sosial resmi milik Brand.',
      },
    ],
  },
  {
    id: 'ketentuan-akun',
    title: '2. Ketentuan Akun',
    shortTitle: '2. Ketentuan Akun',
    description: 'Batas usia, kepemilikan akun, verifikasi email, dan akun media sosial Clipper.',
    clauses: [
      {
        id: 'terms-2-1',
        title: '2.1 Usia Minimal 18 Tahun',
        content:
          'Pengguna wajib berusia minimal 18 tahun dan cakap bertindak menurut hukum Republik Indonesia. Tanggal lahir Clipper hanya dipakai untuk memeriksa batas usia sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi dan tidak ditampilkan kepada Brand.',
      },
      {
        id: 'terms-2-2',
        title: '2.2 Satu Akun & Data yang Benar',
        content:
          'Setiap orang atau badan usaha hanya boleh memiliki satu akun Klipday dengan data yang benar dan terbaru. Akun wajib memverifikasi email sebelum dapat digunakan. Pengguna bertanggung jawab menjaga kerahasiaan kata sandinya.',
      },
      {
        id: 'terms-2-3',
        title: '2.3 Akun Media Sosial Clipper',
        content:
          'Clipper wajib menghubungkan akun media sosial publik miliknya sendiri dan membuktikan kepemilikan dengan kode verifikasi KD-XXXX di bio akun. Satu username hanya dapat terhubung ke satu akun Klipday, setiap Clipper memiliki satu akun aktif per platform, dan akun di sebuah platform hanya dapat diganti sekali dalam 30 hari.',
      },
    ],
  },
  {
    id: 'ketentuan-brand',
    title: '3. Ketentuan Brand',
    shortTitle: '3. Ketentuan Brand',
    description: 'Pengaturan kampanye, pembayaran, pemeriksaan Admin, review video, dan pengembalian budget.',
    clauses: [
      {
        id: 'terms-3-1',
        title: '3.1 Pengaturan Kampanye',
        content:
          'Brand memilih format kampanye, yaitu Clipping atau UGC, serta cara bayarnya. Kampanye Clipping selalu dibayar per views dan wajib menyertakan materi video, sedangkan kampanye UGC dapat dibayar per views atau per video. Brand juga menentukan brief, platform, batas video per Clipper, dan periode kampanye. Pada kampanye bayar per views, Brand menentukan tarif CPM minimal Rp1.000 per 1.000 views, minimal dan maksimal views per Clipper, dan budget yang wajib cukup untuk membayar setidaknya satu Clipper yang mencapai minimal views, dengan periode kampanye minimal 3 bulan. Pada kampanye bayar per video, Brand menentukan harga per video minimal Rp50.000 dan jumlah video yang dibutuhkan, budget sama dengan harga per video dikalikan jumlah video, dan periode kampanye minimal 14 hari.',
      },
      {
        id: 'terms-3-2',
        title: '3.2 Pembayaran Budget',
        content:
          'Budget kampanye dibayar penuh di muka melalui saldo dompet Klipday atau transfer bank. Pembayaran lewat transfer bank ditambah kode unik untuk pencocokan, dan kelebihan dari kode unik dimasukkan ke saldo dompet Brand. Budget disimpan oleh Klipday dan hanya digunakan untuk membayar reward Clipper atau dikembalikan kepada Brand.',
      },
      {
        id: 'terms-3-3',
        title: '3.3 Pemeriksaan Kampanye oleh Admin',
        content:
          'Setiap kampanye diperiksa Admin sebelum tayang. Admin dapat menayangkan kampanye, meminta revisi dengan catatan, menolak bukti transfer, atau menolak kampanye. Apabila kampanye ditolak, budget dikembalikan ke saldo dompet Brand.',
      },
      {
        id: 'terms-3-4',
        title: '3.4 Review Video',
        content:
          'Brand mereview video yang dikirim Clipper dan dapat menyetujui, meminta revisi, atau menolak. Revisi dapat diminta maksimal 2 kali per video. Hanya video yang disetujui Brand yang dibayar dari budget kampanye, berdasarkan views pada kampanye bayar per views atau sebesar harga per video pada kampanye bayar per video.',
      },
      {
        id: 'terms-3-5',
        title: '3.5 Pengembalian Sisa Budget',
        content:
          'Saat kampanye diselesaikan oleh Admin, sisa budget yang tidak terpakai dikembalikan ke saldo dompet Brand, termasuk budget untuk slot video yang tidak terisi pada kampanye bayar per video.',
      },
      {
        id: 'terms-3-6',
        title: '3.6 Legalitas Materi & Produk',
        content:
          'Brand menjamin seluruh materi, merek, musik, dan klaim produk yang diberikan boleh digunakan secara hukum, serta membebaskan Klipday dari tuntutan pihak ketiga atas materi tersebut. Kampanye dilarang mempromosikan judi, produk atau layanan ilegal, obat atau kosmetik tanpa izin edar, penipuan investasi, pornografi, maupun konten yang mengandung SARA.',
      },
    ],
  },
  {
    id: 'ketentuan-clipper',
    title: '4. Ketentuan Clipper',
    shortTitle: '4. Ketentuan Clipper',
    description: 'Cara mengirim video, batas video, slot video, review, dan kewajiban menjaga video tetap publik.',
    clauses: [
      {
        id: 'terms-4-1',
        title: '4.1 Pengiriman Video',
        content:
          'Clipper mengunggah video ke akun media sosial yang sudah terverifikasi, lalu mengirim tautannya ke kampanye yang diikuti. Klipday memeriksa bahwa video diunggah oleh akun tersebut. Untuk YouTube, hanya tautan YouTube Shorts yang diterima, dan satu video hanya dapat dikirim satu kali.',
      },
      {
        id: 'terms-4-2',
        title: '4.2 Brief & Orisinalitas',
        content:
          'Video wajib mengikuti brief kampanye dan merupakan suntingan orisinal milik Clipper. Clipper dilarang menjiplak karya Clipper lain, menampilkan merek pesaing, atau membuat klaim produk di luar yang disetujui Brand.',
      },
      {
        id: 'terms-4-3',
        title: '4.3 Batas Video & Antrean Review',
        content:
          'Brand menentukan batas video per Clipper untuk setiap kampanye, dihitung dari total semua platform. Video yang ditolak tidak dihitung dalam batas tersebut. Setiap Clipper dapat memiliki maksimal 5 video yang menunggu review dalam satu kampanye. Pada kampanye bayar per views, Clipper baru tidak dapat bergabung ketika sisa budget kampanye tinggal 10% atau kurang.',
      },
      {
        id: 'terms-4-4',
        title: '4.4 Video Wajib Tetap Publik',
        content:
          'Video yang sudah dikirim dilarang dihapus atau dijadikan privat sampai kampanye selesai. Video yang tidak dapat diakses dibekukan views-nya pada angka terakhir dan dapat didiskualifikasi oleh Admin.',
      },
      {
        id: 'terms-4-5',
        title: '4.5 Slot Video pada Kampanye Bayar per Video',
        content:
          'Pada kampanye bayar per video, setiap video yang dikirim memakai satu slot dari jumlah video yang dibayar Brand. Video yang menunggu review, sedang direvisi, atau sudah disetujui tetap memegang slotnya, dan slot terbuka kembali bila video tersebut ditolak atau didiskualifikasi. Clipper baru tidak dapat bergabung dan video baru tidak dapat dikirim selama semua slot terpakai.',
      },
    ],
  },
  {
    id: 'views-reward',
    title: '5. Views, Reward & Penyelesaian Kampanye',
    shortTitle: '5. Views & Reward',
    description: 'Pembaruan views, cara menghitung reward per views dan per video, urutan pembayaran budget, dan penyelesaian kampanye.',
    clauses: [
      {
        id: 'terms-5-1',
        title: '5.1 Pembaruan Views',
        content:
          'Views video yang disetujui diperbarui sekali sehari pukul 00.00 WIB berdasarkan angka publik di platform media sosial, termasuk pada kampanye bayar per video, walaupun views tidak mengubah reward pada kampanye tersebut. Angka views yang tercatat tidak pernah turun, sehingga Klipday memakai angka tertinggi yang pernah tercatat.',
      },
      {
        id: 'terms-5-2',
        title: '5.2 Perhitungan Reward',
        content:
          'Pada kampanye bayar per video, setiap video yang disetujui Brand dibayar sebesar harga per video yang tertera di kampanye, berapa pun views-nya, tanpa minimal maupun maksimal views. Pada kampanye bayar per views, reward dihitung dari views dikalikan tarif CPM untuk setiap 1.000 views dan dibulatkan ke bawah ke rupiah terdekat. Views seluruh video yang disetujui milik satu Clipper di satu kampanye dijumlahkan, dan minimal serta maksimal views kampanye berlaku untuk jumlah tersebut. Selama jumlah views belum mencapai minimal, Clipper belum menerima reward, dan views di atas batas maksimal tidak dibayar.',
      },
      {
        id: 'terms-5-3',
        title: '5.3 Urutan Pembayaran',
        content:
          'Pada kampanye bayar per views, budget kampanye dibagikan sesuai urutan pengiriman video, sehingga video yang dikirim lebih dulu dibayar lebih dulu, dan perhitungan reward berhenti ketika budget habis atau kampanye mencapai tanggal berakhir. Kampanye bayar per video siap diselesaikan ketika semua slot berisi video yang disetujui atau kampanye mencapai tanggal berakhir.',
      },
      {
        id: 'terms-5-4',
        title: '5.4 Penyelesaian Kampanye',
        content:
          'Reward selama kampanye berjalan bersifat estimasi. Admin menyelesaikan kampanye dengan memeriksa video, mendiskualifikasi video yang melanggar, lalu memasukkan reward final ke saldo dompet Clipper dan mengembalikan sisa budget ke saldo dompet Brand. Pada kampanye bayar per views, diskualifikasi mengeluarkan views video tersebut dari jumlah views Clipper. Pada kampanye bayar per video, video yang didiskualifikasi tidak dibayar dan bayaran video lain tidak berubah.',
      },
      {
        id: 'terms-5-5',
        title: '5.5 Tidak Ada Jaminan Views',
        content:
          'Jumlah views ditentukan oleh algoritma dan penonton di masing masing platform media sosial. Angka estimasi di Klipday bukan jaminan hasil bagi Brand maupun Clipper.',
      },
    ],
  },
  {
    id: 'dompet-penarikan',
    title: '6. Dompet, Penarikan & Biaya',
    shortTitle: '6. Dompet & Biaya',
    description: 'Top up saldo Brand, rekening penarikan, batas penarikan, komisi platform, dan pembatalan.',
    clauses: [
      {
        id: 'terms-6-1',
        title: '6.1 Top Up Saldo Brand',
        content:
          'Brand dapat mengisi saldo dompet antara Rp50.000 sampai Rp100.000.000 per permintaan dengan transfer bank beserta kode unik dan bukti transfer. Permintaan top up berlaku 24 jam, dan saldo bertambah setelah diverifikasi Admin.',
      },
      {
        id: 'terms-6-2',
        title: '6.2 Rekening Penarikan',
        content:
          'Penarikan hanya dapat dikirim ke rekening bank atau e-wallet yang sudah diverifikasi Admin berdasarkan bukti kepemilikan, termasuk kecocokan nama pemilik dengan nama di profil pengguna. Rekening yang terikat pada penarikan yang sedang diproses tidak dapat dihapus.',
      },
      {
        id: 'terms-6-3',
        title: '6.3 Batas & Proses Penarikan',
        content:
          'Setiap pengajuan penarikan minimal Rp50.000 dan maksimal Rp100.000.000. Saldo yang ditarik langsung dikunci, lalu Admin memproses transfer ke rekening tujuan. Penarikan tidak dapat dibatalkan sepihak, tetapi pengguna dapat mengajukan pembatalan yang akan diperiksa Admin.',
      },
      {
        id: 'terms-6-4',
        title: '6.4 Komisi Platform & Biaya Admin',
        content:
          'Klipday akan memberlakukan komisi platform sebesar 20% dari nominal setiap penarikan saldo Clipper, dan biaya admin Rp10.000 untuk setiap penarikan saldo Brand. Sampai potongan ini mulai berlaku, penarikan masih dibayarkan penuh.',
      },
    ],
  },
  {
    id: 'larangan-sanksi',
    title: '7. Larangan & Sanksi',
    shortTitle: '7. Larangan & Sanksi',
    description: 'Larangan manipulasi views dan konsekuensi atas pelanggaran.',
    clauses: [
      {
        id: 'terms-7-1',
        title: '7.1 Larangan Manipulasi Views',
        content: 'Views yang dibayar wajib berasal dari penonton nyata. Pengguna dilarang:',
        bulletPoints: [
          'Memakai bot, script, atau layanan pembelian views.',
          'Memakai iklan atau boosting berbayar untuk menaikkan views video kampanye.',
          'Memakai akun media sosial milik orang lain atau membuat akun Klipday ganda.',
        ],
      },
      {
        id: 'terms-7-2',
        title: '7.2 Sanksi',
        content:
          'Brand dan Admin memeriksa video secara manual. Pelanggaran dapat berakibat penolakan video, diskualifikasi video beserta pembatalan rewardnya, hingga penonaktifan akun untuk pelanggaran berat atau berulang.',
      },
    ],
  },
  {
    id: 'kekayaan-intelektual',
    title: '8. Hak Kekayaan Intelektual',
    shortTitle: '8. Hak Intelektual',
    description: 'Lisensi materi sumber milik Brand dan tanggung jawab atas elemen tambahan di dalam video.',
    clauses: [
      {
        id: 'terms-8-1',
        title: '8.1 Lisensi Materi Brand',
        content:
          'Brand memberikan lisensi terbatas dan non eksklusif kepada Klipday dan Clipper yang mengikuti kampanye untuk menyunting serta mendistribusikan materi kampanye sesuai brief.',
      },
      {
        id: 'terms-8-2',
        title: '8.2 Elemen Tambahan dalam Video',
        content:
          'Clipper bertanggung jawab memastikan musik, efek suara, dan elemen visual tambahan di dalam videonya tidak melanggar hak cipta atau ketentuan platform media sosial tujuan.',
      },
    ],
  },
  {
    id: 'penyelesaian-sengketa',
    title: '9. Hukum yang Berlaku & Penyelesaian Sengketa',
    shortTitle: '9. Hukum & Sengketa',
    description: 'Yurisdiksi hukum Republik Indonesia dan cara menyelesaikan perselisihan.',
    clauses: [
      {
        id: 'terms-9-1',
        title: '9.1 Hukum yang Berlaku',
        content:
          'Syarat dan ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik Indonesia.',
      },
      {
        id: 'terms-9-2',
        title: '9.2 Musyawarah & Pengadilan',
        content:
          'Perselisihan diselesaikan terlebih dahulu melalui musyawarah dalam waktu 30 hari kalender. Apabila tidak tercapai kesepakatan, para pihak sepakat menyelesaikannya melalui Pengadilan Negeri yang berwenang di wilayah hukum Republik Indonesia.',
      },
    ],
  },
] as const;
