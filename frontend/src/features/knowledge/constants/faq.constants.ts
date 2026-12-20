import type { AccordionGroupSection } from '../types';

/**
 * FAQ sections describing how Klipday works today. Every answer mirrors real platform behavior
 * (campaign formats, CPM and per-video rewards, video slots, limits, review flow, daily view sync,
 * pooled rewards, wallet rules), so update them together with the code and with the rules and terms pages.
 */
export const PLATFORM_FAQ_SECTIONS: readonly AccordionGroupSection[] = [
  {
    id: 'faq-creator',
    title: '1. Seputar Clipper',
    itemCountText: '8 Tanya Jawab',
    items: [
      {
        id: 'faq-c-1',
        title: 'Apa itu Klipday dan bagaimana cara kerjanya untuk clipper?',
        content:
          'Klipday mempertemukan Brand yang ingin produknya ramai dibicarakan dengan clipper yang membuat video pendek. Brand membuat kampanye berisi brief, budget, dan cara pembayaran. Kamu memilih kampanye, membuat video sesuai brief, mengunggahnya di akun TikTok, Instagram Reels, atau YouTube Shorts milikmu, lalu mengirim tautannya ke Klipday. Setelah Brand menyetujui videomu, kamu dibayar berdasarkan jumlah views atau dengan harga tetap per video, tergantung kampanyenya.',
      },
      {
        id: 'faq-c-2',
        title: 'Apakah saya perlu banyak followers untuk ikut?',
        content:
          'Tidak ada minimal followers. Syaratnya kamu berusia minimal 18 tahun, akun media sosialmu bersifat publik, dan akun tersebut sudah terhubung serta terverifikasi di Klipday.',
      },
      {
        id: 'faq-c-3',
        title: 'Bagaimana cara menghubungkan akun media sosial?',
        content:
          'Masukkan username akunmu, lalu Klipday memberi kode verifikasi berformat KD-XXXX yang berlaku 10 menit. Tempel kode itu di bio akunmu, lalu tekan verifikasi. Sistem membaca bio publikmu untuk memastikan akun itu benar milikmu. Setelah berhasil, kode boleh langsung dihapus dari bio. Satu username hanya bisa terhubung ke satu akun Klipday, dan akun di setiap platform hanya bisa diganti sekali dalam 30 hari.',
      },
      {
        id: 'faq-c-4',
        title: 'Bagaimana cara mengirim video ke kampanye?',
        content:
          'Gabung ke kampanye, unggah videomu ke akun yang sudah terverifikasi, lalu kirim tautannya dari halaman kampanye. Klipday memeriksa bahwa video itu memang diunggah oleh akunmu dan belum pernah dikirim sebelumnya. Untuk YouTube, hanya tautan YouTube Shorts yang diterima. Platform yang boleh dipakai mengikuti pilihan Brand di tiap kampanye.',
      },
      {
        id: 'faq-c-5',
        title: 'Berapa banyak video yang boleh saya kirim ke satu kampanye?',
        content:
          'Brand menentukan batas video per clipper, dan batas itu berlaku untuk total semua platform. Kalau batasnya 3 video, kamu bisa mengirim 3 video dari platform mana saja, bukan 3 video di tiap platform. Video yang ditolak tidak dihitung sehingga jatahnya kembali. Kamu juga hanya bisa punya maksimal 5 video yang sedang menunggu review di satu kampanye.',
      },
      {
        id: 'faq-c-6',
        title: 'Siapa yang mereview video saya?',
        content:
          'Brand pemilik kampanye yang mereview videomu. Brand bisa menyetujui, meminta revisi dengan catatan, atau menolak. Revisi bisa diminta maksimal 2 kali untuk satu video. Setelah itu Brand harus menyetujui atau menolak video tersebut. Video yang ditolak tidak bisa dikirim ulang.',
      },
      {
        id: 'faq-c-7',
        title: 'Kenapa saya tidak bisa bergabung ke sebuah kampanye?',
        content:
          'Kampanye bayar per views ditutup untuk clipper baru ketika sisa budgetnya tinggal 10% atau kurang, karena views hanya dihitung sekali sehari dan budget bisa habis sebelum video baru sempat dihitung. Clipper yang sudah bergabung tetap bisa mengirim video sampai budget benar benar habis atau kampanye berakhir. Kampanye bayar per video ditutup untuk clipper baru begitu semua slot videonya terpakai, dan selama slot masih penuh, clipper yang sudah bergabung juga belum bisa mengirim video baru.',
      },
      {
        id: 'faq-c-8',
        title: 'Apa bedanya kampanye Clipping dan UGC?',
        content:
          'Di kampanye Clipping, kamu memotong materi video dari Brand menjadi klip pendek, jadi bahan videonya sudah disediakan. Di kampanye UGC, kamu membuat konten orisinal sendiri tentang produk Brand. Kampanye Clipping selalu dibayar per views. Kampanye UGC bisa dibayar per views atau dengan harga tetap per video. Jenis kampanye dan cara bayarnya selalu tertulis di halaman kampanye.',
      },
    ],
  },
  {
    id: 'faq-reward',
    title: '2. Seputar Views & Reward',
    itemCountText: '7 Tanya Jawab',
    items: [
      {
        id: 'faq-r-1',
        title: 'Bagaimana reward saya dihitung?',
        content:
          'Di kampanye bayar per views, reward dihitung dari tarif CPM kampanye, yaitu bayaran untuk setiap 1.000 views. Contohnya dengan CPM Rp10.000, video dengan 50.000 views menghasilkan Rp500.000. Di kampanye bayar per video, setiap video yang disetujui Brand dibayar sebesar harga per video yang tertulis di kampanye, berapa pun views-nya. Di kedua jenis kampanye, hanya video yang sudah disetujui Brand yang dibayar.',
      },
      {
        id: 'faq-r-2',
        title: 'Apakah views dari beberapa video saya digabung?',
        content:
          'Di kampanye bayar per views, ya. Views semua video kamu yang sudah disetujui di satu kampanye dijumlahkan, baik di satu platform maupun di beberapa platform. Minimal views dan maksimal views kampanye berlaku untuk total itu. Contohnya dengan minimal 10.000 views, video berisi 5.000, 3.000, dan 2.000 views tetap dibayar untuk 10.000 views. Dengan maksimal 1.000.000 views, total 1.300.000 views tetap dibayar untuk 1.000.000 views. Kalau totalmu belum mencapai minimal, semua videomu belum menghasilkan reward. Kampanye bayar per video tidak memakai minimal maupun maksimal views.',
      },
      {
        id: 'faq-r-3',
        title: 'Kapan views saya diperbarui?',
        content:
          'Views diperbarui otomatis sekali sehari pada pukul 00.00 WIB berdasarkan angka publik di platform media sosial. Angka views yang tercatat tidak akan turun. Kalau platform menampilkan angka yang lebih kecil dari sebelumnya, Klipday tetap memakai angka tertinggi yang pernah tercatat. Di kampanye bayar per video, views tetap diperbarui untuk laporan Brand, tetapi tidak mengubah bayaranmu.',
      },
      {
        id: 'faq-r-4',
        title: 'Apa yang terjadi kalau budget kampanye habis?',
        content:
          'Di kampanye bayar per views, budget dibagikan sesuai urutan pengiriman video. Video yang dikirim lebih dulu dibayar lebih dulu. Ketika budget habis atau kampanye mencapai tanggal berakhir, perhitungan reward berhenti dan Admin melakukan penyelesaian kampanye. Kampanye bayar per video siap diselesaikan begitu semua slot berisi video yang disetujui, atau saat tanggal berakhir tiba.',
      },
      {
        id: 'faq-r-5',
        title: 'Kapan reward masuk ke saldo saya?',
        content:
          'Selama kampanye berjalan, reward yang terlihat adalah estimasi dan bisa berubah. Di kampanye bayar per video, harga per video langsung tercatat begitu videomu disetujui. Di kedua jenis kampanye, reward masuk ke saldo dompetmu setelah Admin menyelesaikan kampanye. Pada tahap ini Admin dapat mendiskualifikasi video yang melanggar aturan, dan reward video tersebut dibatalkan.',
      },
      {
        id: 'faq-r-6',
        title: 'Bagaimana kalau video saya dihapus atau dijadikan privat?',
        content:
          'Video yang sudah dikirim wajib tetap publik sampai kampanye selesai. Kalau video tidak bisa diakses, views-nya dibekukan pada angka terakhir dan video itu ditandai untuk diperiksa Admin, yang dapat mendiskualifikasinya. Di kampanye bayar per views, kalau diskualifikasi membuat total views kamu turun di bawah minimal kampanye, sisa videomu juga tidak dibayar. Di kampanye bayar per video, video yang didiskualifikasi tidak dibayar dan slotnya dibuka lagi.',
      },
      {
        id: 'faq-r-7',
        title: 'Apa itu slot video di kampanye bayar per video?',
        content:
          'Brand menentukan harga per video dan jumlah video yang dibutuhkan, dan setiap video yang dibayar itu disebut slot. Slot terpakai saat kamu mengirim video, jadi begitu videomu terkirim, slotnya tidak bisa diambil clipper lain selama videomu direview. Video yang sedang direview, sedang direvisi, atau sudah disetujui tetap memegang slotnya. Kalau videomu ditolak, slotnya terbuka lagi untuk clipper lain. Sisa slot selalu terlihat di halaman kampanye, jadi cek dulu sebelum membuat video, karena slot bisa habis lebih dulu oleh clipper yang mengirim lebih cepat.',
      },
    ],
  },
  {
    id: 'faq-brand',
    title: '3. Seputar Brand & Kampanye',
    itemCountText: '7 Tanya Jawab',
    items: [
      {
        id: 'faq-b-1',
        title: 'Apa saja yang perlu diatur saat membuat kampanye?',
        content:
          'Kamu memilih format kampanye dan cara bayarnya. Clipping selalu dibayar per views, sedangkan UGC bisa dibayar per views atau per video. Setelah itu kamu mengisi materi dan brief, lalu memilih platform. Materi video wajib untuk Clipping dan boleh dikosongkan untuk UGC. Untuk bayar per views, kamu menentukan tarif CPM (minimal Rp1.000 per 1.000 views), minimal dan maksimal views per clipper, batas video per clipper, dan budget yang cukup untuk membayar setidaknya satu clipper yang mencapai minimal views, dengan periode kampanye minimal 3 bulan. Untuk bayar per video, kamu menentukan harga per video (minimal Rp50.000), jumlah video yang dibutuhkan, dan batas video per clipper, dengan periode kampanye minimal 14 hari.',
      },
      {
        id: 'faq-b-2',
        title: 'Bagaimana cara membayar kampanye?',
        content:
          'Kampanye dibayar dengan saldo dompet Klipday atau transfer bank. Untuk transfer bank, nominalnya ditambah kode unik agar pembayaranmu mudah dicocokkan, lalu kamu mengunggah bukti transfer. Kelebihan dari kode unik itu masuk ke saldo dompetmu. Budget kampanye disimpan di Klipday dan hanya dipakai untuk membayar clipper.',
      },
      {
        id: 'faq-b-3',
        title: 'Apakah kampanye langsung tayang setelah dibayar?',
        content:
          'Belum. Admin Klipday memeriksa pembayaran dan isi kampanye terlebih dahulu. Admin bisa menayangkan kampanye, meminta revisi dengan catatan, menolak bukti transfer agar kamu mengunggah ulang, atau menolak kampanye. Kalau kampanye ditolak, budget dikembalikan ke saldo dompetmu.',
      },
      {
        id: 'faq-b-4',
        title: 'Bagaimana cara mereview video dari clipper?',
        content:
          'Video yang masuk muncul di halaman review kampanye. Kamu bisa menyetujui, meminta revisi dengan catatan, atau menolak. Revisi bisa diminta maksimal 2 kali untuk satu video. Hanya video yang kamu setujui yang dibayar dari budget kampanye. Di kampanye bayar per views, bayarannya mengikuti views. Di kampanye bayar per video, setiap video yang kamu setujui dibayar sebesar harga per video.',
      },
      {
        id: 'faq-b-5',
        title: 'Bagaimana jika budget kampanye masih tersisa saat kampanye selesai?',
        content:
          'Saat Admin menyelesaikan kampanye, sisa budget yang tidak terpakai, termasuk slot video yang tidak terisi di kampanye bayar per video, dikembalikan ke saldo dompet Brand. Saldo itu bisa dipakai untuk kampanye berikutnya atau ditarik ke rekening yang sudah diverifikasi.',
      },
      {
        id: 'faq-b-6',
        title: 'Bagaimana cara mengisi saldo dompet?',
        content:
          'Buat permintaan top up antara Rp50.000 sampai Rp100.000.000, transfer sesuai nominal beserta kode unik, lalu unggah bukti transfer. Permintaan top up berlaku 24 jam. Saldo bertambah setelah Admin memverifikasi transfermu.',
      },
      {
        id: 'faq-b-7',
        title: 'Bagaimana cara kerja kampanye bayar per video?',
        content:
          'Kamu menentukan harga per video dan jumlah video yang dibutuhkan, dan budget kampanye adalah hasil kali keduanya. Contohnya Rp100.000 untuk 20 video membutuhkan budget Rp2.000.000. Setiap video yang kamu setujui dibayar Rp100.000, berapa pun views-nya. Slot terpakai saat clipper mengirim video, dan kampanye berhenti menerima clipper baru begitu semua slot terpakai. Video yang kamu tolak membuka slotnya lagi. Kampanye siap diselesaikan saat semua slot berisi video yang disetujui atau saat periode berakhir, dan slot yang tidak terisi dikembalikan ke saldo dompetmu.',
      },
    ],
  },
  {
    id: 'faq-wallet',
    title: '4. Seputar Dompet & Penarikan',
    itemCountText: '5 Tanya Jawab',
    items: [
      {
        id: 'faq-w-1',
        title: 'Bagaimana cara menambahkan rekening penarikan?',
        content:
          'Tambahkan rekening bank atau e-wallet di halaman dompet dan unggah bukti kepemilikannya. Admin memeriksa rekening itu, termasuk kecocokan nama pemilik dengan nama di profilmu. Penarikan hanya bisa dikirim ke rekening yang sudah diverifikasi.',
      },
      {
        id: 'faq-w-2',
        title: 'Berapa batas penarikan saldo?',
        content:
          'Setiap pengajuan penarikan minimal Rp50.000 dan maksimal Rp100.000.000. Saldo yang kamu tarik langsung dikunci, lalu Admin memproses transfer ke rekeningmu.',
      },
      {
        id: 'faq-w-3',
        title: 'Apakah ada potongan saat menarik saldo?',
        content:
          'Klipday akan memberlakukan komisi platform sebesar 20% dari nominal setiap penarikan saldo clipper, dan biaya admin Rp10.000 untuk setiap penarikan saldo Brand. Contohnya, penarikan clipper Rp100.000 nantinya diterima Rp80.000. Sampai potongan ini mulai berlaku, penarikan masih dibayarkan penuh.',
      },
      {
        id: 'faq-w-4',
        title: 'Apakah penarikan yang sudah diajukan bisa dibatalkan?',
        content:
          'Penarikan tidak bisa dibatalkan sepihak karena dana mungkin sedang ditransfer. Kamu bisa mengajukan pembatalan, lalu Admin memeriksanya. Kalau disetujui, saldo dikembalikan ke dompetmu. Kalau ditolak, penarikan tetap diproses.',
      },
      {
        id: 'faq-w-5',
        title: 'Kenapa rekening saya tidak bisa dihapus?',
        content:
          'Rekening yang masih dipakai oleh penarikan yang sedang diproses tidak bisa dihapus sampai penarikan itu selesai. Rekening yang masih menunggu verifikasi bisa dibatalkan pengajuannya.',
      },
    ],
  },
] as const;
