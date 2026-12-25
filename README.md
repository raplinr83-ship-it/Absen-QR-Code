# Presensi QR — SDIT Al Izzah Pohuwato

Aplikasi presensi digital berbasis **QR Code dinamis dan cloud** untuk mencatat kehadiran Guru serta Staf Tata Usaha **SDIT Al Izzah Pohuwato** secara cepat, akurat, dan transparan langsung dari layar HP.

## Fitur Utama

- **Layar Kiosk QR Dewan Guru**
  - Menampilkan kode QR dinamis yang berganti otomatis setiap 90 detik dan tersinkronisasi melalui cloud.
  - Mendukung sesi **Absen Masuk** & **Absen Pulang**, pengaturan jam operasional dan batas keterlambatan, tema tampilan Kiosk, serta suara notifikasi scan.
- **Aplikasi Pegawai (HP)**
  - Memindai QR langsung melalui kamera HP (dilengkapi input kode sesi cadangan jika kamera terkendala).
  - Melihat riwayat kehadiran pribadi, mengajukan izin (Sakit, Pribadi, Tugas Dinas), serta melihat Kartu ID QR pribadi.
- **Dashboard Admin TU & Kepala Sekolah**
  - Ringkasan statistik dan grafik kehadiran otomatis.
  - Persetujuan pengajuan izin dan ekspor laporan siap cetak PDF.
- **Manajemen Pegawai & Akun Google**
  - Kelola data Guru/Staf TU, atur peran akun Google terdaftar (**Guru/Staf**, **Kepala Sekolah**, **Admin Utama**), dan tautkan akun ke data pegawai.
- **Cetak Kartu ID QR Massal**
  - Cetak kartu identitas pegawai ukuran standar (CR80) siap potong dalam format PDF A4 (pilihan potret/lanskap dan sisi depan/belakang).
- **Instalasi di HP / Tablet (PWA)**
  - Dapat dipasang ke layar utama HP atau tablet layaknya aplikasi seluler dan dilengkapi pemberitahuan saat koneksi sedang offline.

## Hak Akses Pengguna

| Peran | Akses Utama |
| :--- | :--- |
| **Guru / Staf TU** | Aplikasi Pegawai (Scan QR, Riwayat Pribadi, Pengajuan Izin, Profil & Kartu ID) |
| **Yayasan/ Direktur Pendidikan** | Aplikasi Pegawai, Dashboard Admin TU (Pantau & Persetujuan Izin), Cetak Kartu ID) |
| **Kepala Sekolah (Pemantau)** | Aplikasi Pegawai, Dashboard Admin TU (Pantau & Persetujuan Izin), Cetak Kartu ID |
| **Admin Utama (Operator Sekolah)** | Akses penuh termasuk Kiosk QR, Kelola Guru, Akun Google Terdaftar, dan Pengaturan |

## Cara Menjalankan secara Lokal

```bash
npm install
npm run dev
