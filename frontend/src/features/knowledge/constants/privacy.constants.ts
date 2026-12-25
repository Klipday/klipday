import type { LegalDocumentSection } from '../types';

/**
 * Last revision date for the Privacy Policy.
 */
export const PRIVACY_LAST_UPDATED = '25 Desember 2026';

/**
 * Official privacy and data protection contact email.
 */
export const PRIVACY_CONTACT_EMAIL = 'privacy@klipday.com';

/**
 * Structured sections for the Klipday Privacy Policy (Kebijakan Privasi), aligned with
 * UU PDP No. 27 Tahun 2022. Every clause mirrors the data the platform actually stores,
 * who can see it, and which services receive it, so update it together with the code.
 */
export const PRIVACY_SECTIONS: readonly LegalDocumentSection[] = [
  {
    id: 'pernyataan-umum',
    title: '1. Pernyataan Umum',
    shortTitle: '1. Pernyataan Umum',
    description: 'Dasar hukum dan ruang lingkup kebijakan privasi Klipday.',
    clauses: [
      {
        id: 'privacy-1-1',
        title: '1.1 Kepatuhan terhadap UU No. 27 Tahun 2022 (UU PDP)',
        content:
          'Kebijakan Privasi ini disusun mengacu pada Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi. Klipday bertindak sebagai Pengendali Data Pribadi atas data yang diproses di platform.',
      },
      {
        id: 'privacy-1-2',
        title: '1.2 Ruang Lingkup',
        content:
          'Kebijakan ini berlaku bagi Brand, Clipper, dan pengunjung situs Klipday, mencakup pendaftaran akun, pembuatan dan pembayaran kampanye, pengiriman dan review video, penghitungan views dan reward, serta dompet dan penarikan saldo.',
      },
    ],
  },
  {
    id: 'data-yang-dikumpulkan',
    title: '2. Data yang Dikumpulkan',
    shortTitle: '2. Data Dikumpulkan',
    description: 'Jenis data yang disimpan Klipday sesuai fitur yang kamu gunakan.',
    clauses: [
      {
        id: 'privacy-2-1',
        title: '2.1 Data Akun',
        content: 'Data yang dibutuhkan untuk membuat dan mengamankan akun:',
        bulletPoints: [
          'Alamat email dan kata sandi yang disimpan dalam bentuk hash, bukan teks asli.',
          'Peran akun sebagai Brand atau Clipper serta status verifikasi email.',
        ],
      },
      {
        id: 'privacy-2-2',
        title: '2.2 Data Profil Clipper',
        content: 'Data yang diisi Clipper saat mendaftar dan di halaman profil:',
        bulletPoints: [
          'Nama lengkap, foto profil, nomor WhatsApp berawalan 62, lokasi, bio, dan kategori konten.',
          'Tanggal lahir, yang hanya dipakai untuk memastikan usia minimal 18 tahun.',
        ],
      },
      {
        id: 'privacy-2-3',
        title: '2.3 Data Profil Brand',
        content:
          'Nama perusahaan, logo, industri, lokasi, nomor telepon berawalan 62, situs web, deskripsi, serta akun media sosial resmi yang diisi Brand.',
      },
      {
        id: 'privacy-2-4',
        title: '2.4 Data Akun Media Sosial & Video',
        content: 'Data yang diproses saat Clipper menghubungkan akun dan mengirim video:',
        bulletPoints: [
          'Username, ID pengguna, foto profil, dan jumlah pengikut dari akun TikTok, Instagram, atau YouTube yang dihubungkan.',
          'Isi bio publik dan kode verifikasi KD-XXXX selama proses verifikasi akun.',
          'Daftar video publik terbaru di akun tersebut saat Clipper memilih video untuk dikirim.',
          'Tautan, caption, thumbnail, dan jumlah views dari video yang dikirim ke kampanye.',
        ],
      },
      {
        id: 'privacy-2-5',
        title: '2.5 Data Keuangan',
        content: 'Data yang dibutuhkan untuk pembayaran, top up, dan penarikan saldo:',
        bulletPoints: [
          'Nama bank atau e-wallet, nomor rekening, dan nama pemilik rekening tujuan penarikan.',
          'Foto bukti kepemilikan rekening untuk verifikasi oleh Admin.',
          'Nama bank pengirim, nama pemilik rekening pengirim, dan foto bukti transfer untuk top up dan pembayaran kampanye.',
          'Riwayat saldo, transaksi, reward, dan penarikan di dompet Klipday.',
        ],
      },
      {
        id: 'privacy-2-6',
        title: '2.6 Data Teknis',
        content:
          'Alamat IP diproses untuk membatasi percobaan masuk dan permintaan yang berlebihan. Saat pengguna menyetujui Syarat & Ketentuan dan Kebijakan Privasi, Klipday menyimpan versi dokumen, waktu persetujuan, alamat IP, serta jenis browser dan perangkat sebagai bukti persetujuan. Klipday tidak memasang alat analitik atau pelacak iklan pihak ketiga di situsnya.',
      },
    ],
  },
  {
    id: 'tujuan-pengolahan',
    title: '3. Tujuan Pengolahan Data',
    shortTitle: '3. Tujuan Pengolahan',
    description: 'Untuk apa saja data tersebut digunakan.',
    clauses: [
      {
        id: 'privacy-3-1',
        title: '3.1 Menjalankan Layanan',
        content:
          'Data digunakan untuk membuat dan mengamankan akun, memverifikasi email dan kepemilikan akun media sosial, menampilkan kampanye, memproses pengiriman dan review video, serta mengirim notifikasi dan email terkait aktivitas akun.',
      },
      {
        id: 'privacy-3-2',
        title: '3.2 Menghitung Views & Reward',
        content:
          'Tautan video dan akun media sosial digunakan untuk memastikan video diunggah oleh akun Clipper, mencegah video yang sama dikirim dua kali, serta memperbarui jumlah views setiap hari untuk menghitung reward.',
      },
      {
        id: 'privacy-3-3',
        title: '3.3 Memproses Pembayaran & Penarikan',
        content:
          'Data keuangan digunakan untuk mencocokkan pembayaran Brand, memverifikasi kepemilikan rekening, memeriksa kecocokan nama pemilik rekening dengan nama di profil, dan mentransfer saldo yang ditarik.',
      },
      {
        id: 'privacy-3-4',
        title: '3.4 Memeriksa Batas Usia',
        content:
          'Tanggal lahir Clipper hanya digunakan untuk memastikan pengguna berusia minimal 18 tahun dan tidak ditampilkan kepada Brand maupun publik.',
      },
    ],
  },
  {
    id: 'pihak-yang-melihat-data',
    title: '4. Siapa yang Dapat Melihat Data',
    shortTitle: '4. Akses Data',
    description: 'Data yang terlihat oleh Brand, Admin, dan publik.',
    clauses: [
      {
        id: 'privacy-4-1',
        title: '4.1 Yang Dilihat Brand',
        content:
          'Untuk video yang dikirim ke kampanyenya, Brand dapat melihat nama lengkap dan foto profil Clipper, username akun media sosial, tautan dan caption video, serta jumlah views dan reward. Brand tidak dapat melihat email, nomor WhatsApp, tanggal lahir, rekening, maupun dokumen keuangan Clipper.',
      },
      {
        id: 'privacy-4-2',
        title: '4.2 Yang Dilihat Admin',
        content:
          'Admin Klipday dapat melihat data akun, profil, rekening, dan bukti transfer sejauh dibutuhkan untuk memeriksa kampanye, memverifikasi pembayaran dan rekening, menyelesaikan kampanye, dan memproses penarikan.',
      },
      {
        id: 'privacy-4-3',
        title: '4.3 Yang Terlihat Publik',
        content:
          'Informasi kampanye seperti judul, nama dan logo Brand, brief, tarif CPM, dan sisa budget dapat dilihat oleh Clipper yang menjelajahi kampanye. Video yang dikirim Clipper memang sudah publik di platform media sosial masing masing.',
      },
    ],
  },
  {
    id: 'penyimpanan-keamanan',
    title: '5. Penyimpanan & Keamanan Data',
    shortTitle: '5. Keamanan Data',
    description: 'Lokasi penyimpanan, cara Klipday melindungi data, dan masa penyimpanan.',
    clauses: [
      {
        id: 'privacy-5-1',
        title: '5.1 Lokasi Penyimpanan',
        content:
          'Server dan database Klipday berjalan di layanan cloud Railway wilayah Singapura, dan file disimpan di penyimpanan Railway. Dengan menggunakan Klipday, pengguna memahami bahwa datanya diproses di luar wilayah Indonesia dengan perlindungan sebagaimana dijelaskan dalam kebijakan ini.',
      },
      {
        id: 'privacy-5-2',
        title: '5.2 Perlindungan Data',
        content:
          'Kata sandi disimpan dalam bentuk hash, kode verifikasi email dan token atur ulang kata sandi disimpan dalam bentuk hash dengan masa berlaku singkat, dan seluruh komunikasi dengan situs berjalan melalui koneksi terenkripsi HTTPS. Database hanya dapat diakses melalui jaringan privat server Klipday.',
      },
      {
        id: 'privacy-5-3',
        title: '5.3 Penyimpanan Bukti Keuangan',
        content:
          'Bukti kepemilikan rekening dan bukti transfer disimpan di penyimpanan privat yang tidak dapat diakses publik. Setiap kali dibuka, sistem memeriksa ulang bahwa yang membuka adalah pemilik data atau Admin, lalu memberi tautan sementara yang berlaku 60 detik. Foto profil, logo, dan thumbnail video disimpan sebagai file publik.',
      },
      {
        id: 'privacy-5-4',
        title: '5.4 Masa Penyimpanan',
        content:
          'Data profil disimpan selama akun aktif. Catatan kampanye, video, dan transaksi keuangan tetap disimpan setelah akun ditutup karena dibutuhkan untuk pembukuan dan penyelesaian perselisihan.',
      },
      {
        id: 'privacy-5-5',
        title: '5.5 Tidak Ada Penjualan Data',
        content:
          'Klipday tidak menjual, menyewakan, atau memperdagangkan data pribadi pengguna kepada pihak mana pun.',
      },
    ],
  },
  {
    id: 'pembagian-data',
    title: '6. Layanan Pihak Ketiga & Pihak Berwenang',
    shortTitle: '6. Pihak Ketiga',
    description: 'Layanan pihak ketiga yang menerima data untuk menjalankan fitur Klipday.',
    clauses: [
      {
        id: 'privacy-6-1',
        title: '6.1 Layanan yang Digunakan',
        content: 'Klipday membagikan data seperlunya kepada layanan berikut:',
        bulletPoints: [
          'Railway, sebagai penyedia server, database, dan penyimpanan file.',
          'ScrapeCreators, untuk membaca data publik akun media sosial dan video, seperti bio, daftar video, dan jumlah views, berdasarkan username atau tautan video.',
          'Penyedia layanan email, untuk mengirim kode verifikasi, tautan atur ulang kata sandi, dan notifikasi.',
        ],
      },
      {
        id: 'privacy-6-2',
        title: '6.2 Transfer Dana',
        content:
          'Penarikan saldo ditransfer oleh Admin ke rekening tujuan melalui bank. Data rekening tujuan dan nominal penarikan digunakan untuk keperluan transfer tersebut.',
      },
      {
        id: 'privacy-6-3',
        title: '6.3 Perintah Hukum',
        content:
          'Data dapat dibuka apabila terdapat perintah yang sah dari pengadilan atau lembaga penegak hukum Republik Indonesia.',
      },
    ],
  },
  {
    id: 'hak-subjek-data',
    title: '7. Hak Pemilik Data',
    shortTitle: '7. Hak Pemilik Data',
    description: 'Hak pengguna atas data pribadinya menurut UU PDP.',
    clauses: [
      {
        id: 'privacy-7-1',
        title: '7.1 Akses & Perbaikan Data',
        content:
          'Pengguna dapat melihat dan memperbarui data profil serta rekening penarikan langsung di halaman profil dan dompet. Rekening yang baru ditambahkan perlu diverifikasi ulang oleh Admin.',
      },
      {
        id: 'privacy-7-2',
        title: '7.2 Penghapusan Data & Penarikan Persetujuan',
        content:
          'Pengguna dapat meminta penutupan akun, penghapusan data pribadi, atau penarikan persetujuan pemrosesan data dengan menghubungi Klipday, sepanjang tidak bertentangan dengan kampanye yang masih berjalan, saldo yang belum diselesaikan, atau catatan keuangan yang wajib disimpan.',
      },
    ],
  },
  {
    id: 'penggunaan-cookies',
    title: '8. Kuki (Cookies)',
    shortTitle: '8. Kuki',
    description: 'Kuki yang digunakan untuk menjaga sesi masuk.',
    clauses: [
      {
        id: 'privacy-8-1',
        title: '8.1 Kuki Sesi',
        content:
          'Klipday menggunakan kuki HTTP only untuk menyimpan sesi masuk selama 24 jam. Klipday tidak menggunakan kuki pelacak iklan atau analitik pihak ketiga.',
      },
    ],
  },
  {
    id: 'kontak-privasi',
    title: '9. Kontak Privasi',
    shortTitle: '9. Kontak Privasi',
    description: 'Cara menghubungi Klipday terkait data pribadi.',
    clauses: [
      {
        id: 'privacy-9-1',
        title: '9.1 Saluran Permohonan',
        content:
          'Permohonan terkait hak atas data pribadi, pertanyaan privasi, atau laporan keamanan dapat dikirim ke privacy@klipday.com. Klipday akan memverifikasi identitas pemohon sebelum menindaklanjuti permohonan.',
      },
    ],
  },
] as const;
