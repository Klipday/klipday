import type { AccordionGroupSection } from '../types';

/**
 * Platform rules (Peraturan Platform) describing how Klipday works today. Each rule mirrors real
 * platform behavior or a stated policy, so update it together with the code, the FAQ, and the terms.
 */
export const PLATFORM_RULES_SECTIONS: readonly AccordionGroupSection[] = [
  {
    id: 'rules-account',
    title: '1. Akun Pengguna',
    itemCountText: '3 Ketentuan',
    items: [
      {
        id: 'rule-1-1',
        title: '1.1 Usia Minimal 18 Tahun',
        content:
          'Pengguna Klipday wajib berusia minimal 18 tahun. Clipper mengisi tanggal lahir saat mendaftar, dan tanggal lahir itu hanya dipakai untuk memeriksa batas usia serta tidak ditampilkan kepada Brand.',
      },
      {
        id: 'rule-1-2',
        title: '1.2 Satu Akun per Orang & Data yang Benar',
        content:
          'Setiap orang atau badan usaha hanya boleh memiliki satu akun Klipday dan wajib mengisi data yang benar. Dilarang membuat akun ganda atau akun palsu untuk menggandakan klaim maupun menghindari pembatasan.',
      },
      {
        id: 'rule-1-3',
        title: '1.3 Verifikasi Email',
        content:
          'Akun baru wajib memverifikasi email dengan kode 6 digit yang dikirim Klipday sebelum bisa masuk. Kode berlaku 15 menit dan dapat diminta ulang setelah 60 detik.',
      },
    ],
  },
  {
    id: 'rules-social',
    title: '2. Akun Media Sosial Clipper',
    itemCountText: '3 Ketentuan',
    items: [
      {
        id: 'rule-2-1',
        title: '2.1 Verifikasi Kepemilikan Lewat Kode Bio',
        content:
          'Sebelum mengirim video, clipper wajib menghubungkan akun TikTok, Instagram, atau YouTube yang bersifat publik. Kepemilikan dibuktikan dengan menempel kode verifikasi KD-XXXX di bio akun. Kode berlaku 10 menit dan boleh dihapus setelah akun terverifikasi.',
      },
      {
        id: 'rule-2-2',
        title: '2.2 Satu Username untuk Satu Clipper',
        content:
          'Satu username di sebuah platform hanya bisa terhubung ke satu akun Klipday. Dilarang memakai akun media sosial milik orang lain.',
      },
      {
        id: 'rule-2-3',
        title: '2.3 Penggantian Akun',
        content:
          'Setiap clipper memiliki satu akun aktif per platform. Akun di sebuah platform hanya bisa diganti sekali dalam 30 hari. Riwayat video dari akun lama tetap tersimpan.',
      },
    ],
  },
  {
    id: 'rules-submission',
    title: '3. Pengiriman & Review Video',
    itemCountText: '7 Ketentuan',
    items: [
      {
        id: 'rule-3-1',
        title: '3.1 Unggah Dulu, Kirim Tautannya',
        content:
          'Clipper wajib bergabung ke kampanye aktif, mengunggah video ke akun media sosial yang sudah terverifikasi, lalu mengirim tautannya. Video wajib diunggah oleh akun tersebut, dan untuk YouTube hanya tautan YouTube Shorts yang diterima. Platform yang boleh dipakai mengikuti pilihan Brand.',
      },
      {
        id: 'rule-3-2',
        title: '3.2 Ikuti Brief & Buat Karya Orisinal',
        content:
          'Video wajib mengikuti brief kampanye, termasuk materi, pesan, caption, hashtag, dan larangan yang ditetapkan Brand. Video wajib merupakan suntingan orisinal milik clipper. Dilarang menjiplak karya clipper lain atau mengirim video yang sama lebih dari sekali, dan satu video hanya bisa dikirim ke satu kampanye.',
      },
      {
        id: 'rule-3-3',
        title: '3.3 Batas Video per Clipper',
        content:
          'Brand menentukan batas jumlah video per clipper untuk setiap kampanye, dihitung dari total semua platform. Video yang ditolak tidak dihitung dalam batas ini. Setiap clipper hanya boleh memiliki maksimal 5 video yang menunggu review dalam satu kampanye.',
      },
      {
        id: 'rule-3-4',
        title: '3.4 Review oleh Brand',
        content:
          'Brand pemilik kampanye mereview setiap video dan dapat menyetujui, meminta revisi dengan catatan, atau menolak. Revisi dapat diminta maksimal 2 kali per video, setelah itu Brand wajib menyetujui atau menolak. Video yang ditolak tidak dapat dikirim ulang.',
      },
      {
        id: 'rule-3-5',
        title: '3.5 Video Wajib Tetap Publik',
        content:
          'Video yang sudah dikirim dilarang dihapus atau dijadikan privat sampai kampanye selesai. Video yang tidak dapat diakses akan dibekukan views-nya pada angka terakhir dan diperiksa Admin, yang dapat mendiskualifikasinya.',
      },
      {
        id: 'rule-3-6',
        title: '3.6 Penutupan Kampanye untuk Clipper Baru',
        content:
          'Pada kampanye bayar per views, clipper baru tidak dapat bergabung ketika sisa budget kampanye tinggal 10% atau kurang, dan clipper yang sudah bergabung tetap dapat mengirim video sampai budget habis atau kampanye berakhir. Pada kampanye bayar per video, clipper baru tidak dapat bergabung ketika semua slot video sudah terpakai.',
      },
      {
        id: 'rule-3-7',
        title: '3.7 Slot Video pada Kampanye Bayar per Video',
        content:
          'Pada kampanye bayar per video, setiap video yang dikirim memakai satu slot. Video yang menunggu review, sedang direvisi, atau sudah disetujui tetap memegang slotnya, dan slot baru terbuka kembali bila video tersebut ditolak atau didiskualifikasi. Video baru tidak dapat dikirim selama semua slot terpakai.',
      },
    ],
  },
  {
    id: 'rules-reward',
    title: '4. Views, Reward & Penyelesaian Kampanye',
    itemCountText: '7 Ketentuan',
    items: [
      {
        id: 'rule-4-1',
        title: '4.1 Hanya Views Organik',
        content:
          'Views yang dibayar wajib berasal dari penonton nyata. Dilarang memakai bot, membeli views, memakai iklan atau boosting berbayar, maupun cara lain untuk menaikkan angka secara tidak wajar. Brand dan Admin memeriksa video secara manual, dan video yang terbukti melanggar didiskualifikasi.',
      },
      {
        id: 'rule-4-2',
        title: '4.2 Pembaruan Views Harian',
        content:
          'Views video yang sudah disetujui diperbarui sekali sehari pukul 00.00 WIB dari angka publik di platform media sosial, termasuk pada kampanye bayar per video. Angka yang tercatat tidak pernah turun, sehingga Klipday memakai angka tertinggi yang pernah tercatat.',
      },
      {
        id: 'rule-4-3',
        title: '4.3 Perhitungan Reward dengan Tarif CPM',
        content:
          'Pada kampanye bayar per views, reward dihitung dari views dikalikan tarif CPM kampanye untuk setiap 1.000 views, dibulatkan ke bawah ke rupiah terdekat. Hanya video yang disetujui Brand yang dihitung.',
      },
      {
        id: 'rule-4-4',
        title: '4.4 Views Digabung per Clipper',
        content:
          'Pada kampanye bayar per views, views semua video yang disetujui milik satu clipper di satu kampanye dijumlahkan menjadi satu total, baik dari satu maupun beberapa platform. Minimal views dan maksimal views kampanye berlaku untuk total tersebut. Selama total views belum mencapai minimal, seluruh video clipper tersebut belum menghasilkan reward, dan views di atas batas maksimal tidak dibayar.',
      },
      {
        id: 'rule-4-5',
        title: '4.5 Urutan Pembayaran dari Budget',
        content:
          'Pada kampanye bayar per views, budget kampanye dibagikan sesuai urutan pengiriman video, sehingga video yang dikirim lebih dulu dibayar lebih dulu. Perhitungan reward berhenti ketika budget habis atau kampanye mencapai tanggal berakhir.',
      },
      {
        id: 'rule-4-6',
        title: '4.6 Penyelesaian Kampanye oleh Admin',
        content:
          'Reward selama kampanye berjalan bersifat estimasi. Saat menyelesaikan kampanye, Admin dapat mendiskualifikasi video yang melanggar aturan, lalu reward final dimasukkan ke saldo dompet clipper dan sisa budget dikembalikan ke saldo dompet Brand. Pada kampanye bayar per views, diskualifikasi mengeluarkan views video tersebut dari total clipper, sehingga sisa videonya bisa ikut tidak dibayar bila totalnya turun di bawah minimal. Pada kampanye bayar per video, video yang didiskualifikasi tidak dibayar dan bayaran video lain tidak berubah.',
      },
      {
        id: 'rule-4-7',
        title: '4.7 Reward Kampanye Bayar per Video',
        content:
          'Pada kampanye bayar per video, setiap video yang disetujui Brand dibayar sebesar harga per video yang tertera di kampanye, berapa pun views-nya. Minimal dan maksimal views tidak berlaku. Kampanye siap diselesaikan ketika semua slot berisi video yang disetujui atau kampanye mencapai tanggal berakhir, dan budget untuk slot yang tidak terisi dikembalikan ke saldo dompet Brand.',
      },
    ],
  },
  {
    id: 'rules-brand',
    title: '5. Ketentuan Brand',
    itemCountText: '4 Ketentuan',
    items: [
      {
        id: 'rule-5-1',
        title: '5.1 Pengaturan Kampanye',
        content:
          'Brand memilih format kampanye, yaitu Clipping atau UGC, serta cara bayarnya. Kampanye Clipping selalu dibayar per views dan wajib menyertakan materi video, sedangkan kampanye UGC dapat dibayar per views atau per video dan boleh tanpa materi video. Brand juga menentukan brief, platform, batas video per clipper, dan periode kampanye. Pada kampanye bayar per views, Brand menentukan tarif CPM minimal Rp1.000 per 1.000 views, minimal dan maksimal views per clipper, dan budget yang cukup untuk membayar setidaknya satu clipper yang mencapai minimal views, dengan periode kampanye minimal 3 bulan. Pada kampanye bayar per video, Brand menentukan harga per video minimal Rp50.000 dan jumlah video yang dibutuhkan, budget sama dengan harga per video dikalikan jumlah video, batas video per clipper tidak boleh melebihi jumlah video tersebut, dan periode kampanye minimal 14 hari.',
      },
      {
        id: 'rule-5-2',
        title: '5.2 Pembayaran & Pemeriksaan Admin',
        content:
          'Kampanye dibayar penuh di muka melalui saldo dompet atau transfer bank dengan kode unik. Kelebihan dari kode unik masuk ke saldo dompet Brand. Admin memeriksa setiap kampanye sebelum tayang dan dapat menayangkan, meminta revisi, menolak bukti transfer, atau menolak kampanye. Budget kampanye yang ditolak dikembalikan ke saldo dompet Brand.',
      },
      {
        id: 'rule-5-3',
        title: '5.3 Materi yang Sah & Konten yang Dilarang',
        content:
          'Brand menjamin materi, merek, musik, dan klaim produk yang diberikan boleh digunakan secara hukum. Kampanye dilarang mempromosikan judi, produk atau layanan ilegal, obat atau kosmetik tanpa izin edar, penipuan investasi, pornografi, maupun konten yang mengandung SARA.',
      },
      {
        id: 'rule-5-4',
        title: '5.4 Tidak Ada Jaminan Views',
        content:
          'Jumlah views ditentukan oleh algoritma dan penonton di masing masing platform media sosial. Angka estimasi di Klipday adalah perkiraan dan bukan jaminan hasil.',
      },
    ],
  },
  {
    id: 'rules-wallet',
    title: '6. Dompet, Penarikan & Biaya',
    itemCountText: '4 Ketentuan',
    items: [
      {
        id: 'rule-6-1',
        title: '6.1 Rekening Penarikan Terverifikasi',
        content:
          'Penarikan hanya dapat dikirim ke rekening bank atau e-wallet yang sudah diverifikasi Admin berdasarkan bukti kepemilikan, termasuk kecocokan nama pemilik dengan nama di profil. Rekening yang terikat pada penarikan yang sedang diproses tidak dapat dihapus.',
      },
      {
        id: 'rule-6-2',
        title: '6.2 Batas Penarikan',
        content:
          'Setiap pengajuan penarikan minimal Rp50.000 dan maksimal Rp100.000.000. Saldo yang ditarik langsung dikunci, lalu Admin memproses transfer ke rekening tujuan.',
      },
      {
        id: 'rule-6-3',
        title: '6.3 Komisi Platform & Biaya Admin',
        content:
          'Klipday akan memberlakukan komisi platform sebesar 20% dari nominal setiap penarikan saldo clipper, dan biaya admin Rp10.000 untuk setiap penarikan saldo Brand. Sampai potongan ini mulai berlaku, penarikan masih dibayarkan penuh.',
      },
      {
        id: 'rule-6-4',
        title: '6.4 Pembatalan Penarikan',
        content:
          'Penarikan yang sudah diajukan tidak dapat dibatalkan sepihak. Pengguna dapat mengajukan pembatalan, dan saldo baru dikembalikan setelah Admin menyetujuinya.',
      },
    ],
  },
  {
    id: 'rules-sanctions',
    title: '7. Pelanggaran & Sanksi',
    itemCountText: '1 Ketentuan',
    items: [
      {
        id: 'rule-7-1',
        title: '7.1 Bentuk Sanksi',
        content:
          'Pelanggaran terhadap peraturan ini dapat berakibat penolakan video, diskualifikasi video beserta pembatalan rewardnya, hingga penonaktifan akun untuk pelanggaran berat atau berulang.',
      },
    ],
  },
] as const;
