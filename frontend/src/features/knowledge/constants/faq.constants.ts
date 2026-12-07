import type { AccordionGroupSection } from '../types';

/**
 * FAQ sections describing how Klipday works today. Every answer mirrors real platform behavior
 * (limits, review flow, daily view sync, pooled rewards, wallet rules), so update them together
 * with the code and with the rules and terms pages.
 */
export const PLATFORM_FAQ_SECTIONS: readonly AccordionGroupSection[] = [
  {
    id: 'faq-creator',
    title: '1. Seputar Clipper',
    itemCountText: '7 Tanya Jawab',
    items: [
      {
        id: 'faq-c-1',
        title: 'Apa itu Klipday dan bagaimana cara kerjanya untuk clipper?',
        content:
          'Klipday mempertemukan Brand yang ingin produknya ramai dibicarakan dengan clipper yang membuat video pendek. Brand membuat kampanye berisi brief, materi, tarif CPM, dan budget. Kamu memilih kampanye, membuat video sesuai brief, mengunggahnya di akun TikTok, Instagram Reels, atau YouTube Shorts milikmu, lalu mengirim tautannya ke Klipday. Setelah Brand menyetujui videomu, kamu dibayar berdasarkan jumlah views.',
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
          'Kampanye ditutup untuk clipper baru ketika sisa budgetnya tinggal 10% atau kurang, karena views hanya dihitung sekali sehari dan budget bisa habis sebelum video baru sempat dihitung. Clipper yang sudah bergabung tetap bisa mengirim video sampai budget benar benar habis atau kampanye berakhir.',
      },
    ],
  },
  {
    id: 'faq-reward',
    title: '2. Seputar Views & Reward',
    itemCountText: '6 Tanya Jawab',
    items: [
      {
        id: 'faq-r-1',
        title: 'Bagaimana reward saya dihitung?',
        content:
          'Reward dihitung dari tarif CPM kampanye, yaitu bayaran untuk setiap 1.000 views. Contohnya dengan CPM Rp10.000, video dengan 50.000 views menghasilkan Rp500.000. Hanya video yang sudah disetujui Brand yang dihitung.',
      },
      {
        id: 'faq-r-2',
        title: 'Apakah views dari beberapa video saya digabung?',
        content:
          'Ya. Views semua video kamu yang sudah disetujui di satu kampanye dijumlahkan, baik di satu platform maupun di beberapa platform. Minimal views dan maksimal views kampanye berlaku untuk total itu. Contohnya dengan minimal 10.000 views, video berisi 5.000, 3.000, dan 2.000 views tetap dibayar untuk 10.000 views. Dengan maksimal 1.000.000 views, total 1.300.000 views tetap dibayar untuk 1.000.000 views. Kalau totalmu belum mencapai minimal, semua videomu belum menghasilkan reward.',
      },
      {
        id: 'faq-r-3',
        title: 'Kapan views saya diperbarui?',
        content:
          'Views diperbarui otomatis sekali sehari pada pukul 00.00 WIB berdasarkan angka publik di platform media sosial. Angka views yang tercatat tidak akan turun. Kalau platform menampilkan angka yang lebih kecil dari sebelumnya, Klipday tetap memakai angka tertinggi yang pernah tercatat.',
      },
      {
        id: 'faq-r-4',
        title: 'Apa yang terjadi kalau budget kampanye habis?',
        content:
          'Budget dibagikan sesuai urutan pengiriman video. Video yang dikirim lebih dulu dibayar lebih dulu. Ketika budget habis atau kampanye mencapai tanggal berakhir, perhitungan reward berhenti dan Admin melakukan penyelesaian kampanye.',
      },
      {
        id: 'faq-r-5',
        title: 'Kapan reward masuk ke saldo saya?',
        content:
          'Selama kampanye berjalan, reward yang terlihat adalah estimasi dan bisa berubah. Reward masuk ke saldo dompetmu setelah Admin menyelesaikan kampanye. Pada tahap ini Admin dapat mendiskualifikasi video yang melanggar aturan, dan reward video tersebut dibatalkan.',
      },
      {
        id: 'faq-r-6',
        title: 'Bagaimana kalau video saya dihapus atau dijadikan privat?',
        content:
          'Video yang sudah dikirim wajib tetap publik sampai kampanye selesai. Kalau video tidak bisa diakses, views-nya dibekukan pada angka terakhir dan video itu ditandai untuk diperiksa Admin, yang dapat mendiskualifikasinya. Kalau diskualifikasi membuat total views kamu turun di bawah minimal kampanye, sisa videomu juga tidak dibayar.',
      },
    ],
  },
  {
    id: 'faq-brand',
    title: '3. Seputar Brand & Kampanye',
    itemCountText: '6 Tanya Jawab',
    items: [
      {
        id: 'faq-b-1',
        title: 'Apa saja yang perlu diatur saat membuat kampanye?',
        content:
          'Kamu mengisi brief dan materi, memilih platform, lalu menentukan tarif CPM (minimal Rp1.000 per 1.000 views), minimal dan maksimal views per clipper, batas video per clipper, budget, serta periode kampanye. Periode kampanye minimal 3 bulan, dan budget harus cukup untuk membayar setidaknya satu clipper yang mencapai minimal views.',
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
          'Video yang masuk muncul di halaman review kampanye. Kamu bisa menyetujui, meminta revisi dengan catatan, atau menolak. Revisi bisa diminta maksimal 2 kali untuk satu video. Hanya video yang kamu setujui yang dihitung views-nya dan dibayar dari budget kampanye.',
      },
      {
        id: 'faq-b-5',
        title: 'Bagaimana jika budget kampanye masih tersisa saat kampanye selesai?',
        content:
          'Saat Admin menyelesaikan kampanye, sisa budget yang tidak terpakai dikembalikan ke saldo dompet Brand. Saldo itu bisa dipakai untuk kampanye berikutnya atau ditarik ke rekening yang sudah diverifikasi.',
      },
      {
        id: 'faq-b-6',
        title: 'Bagaimana cara mengisi saldo dompet?',
        content:
          'Buat permintaan top up antara Rp50.000 sampai Rp100.000.000, transfer sesuai nominal beserta kode unik, lalu unggah bukti transfer. Permintaan top up berlaku 24 jam. Saldo bertambah setelah Admin memverifikasi transfermu.',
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
