# Ruang Tulis

Situs pribadi untuk seorang penulis: jurnal, puisi, cerita, dan karya yang sudah jadi. Masuk lewat akun Google, dan tiap akun punya ruang tulis sendiri yang terpisah. Semua yang disimpan privat sampai kamu sendiri yang menjadikannya publik.

## Yang bisa dilakukan

- Menulis jurnal, puisi, sajak, cerpen, esai, artikel, surat, dan catatan. Tampilan halaman menyesuaikan bentuknya.
- Memasukkan foto dan video langsung di dalam tulisan. Semuanya terkumpul sendiri di **Galeri**.
- Memajang hasil jadi di **Karya**: desain, naskah PDF (bisa dibaca di tempat), video, audio, dan berkas lain sampai 100 MB.
- Mengubah berkas Word, Markdown, dan teks jadi tulisan yang bisa diedit, dan dikte suara (Chrome, Edge, Safari).
- Mengatur **Rencana**: jumlah tulisan, target bulanan, kalender editorial, daftar yang masih dikerjakan, dan catatan ide.
- Mencatat buku di **Perpustakaan**: progres baca, kutipan, resensi, kategori, dan rekomendasi dari daftar bawaan.
- Dipasang sebagai aplikasi di HP atau komputer. Rencana dan Perpustakaan cuma bisa dilihat pemilik.
- Menandai topik, mencari, menyimpan favorit, dan memulihkan dari Sampah.
- Mengunduh cadangan seluruh isi dalam satu ZIP.
- Mode terang dan gelap lewat tombol di kanan atas (di HP lewat menu profil).

## Cara kerjanya

| Bagian | Isi |
| --- | --- |
| `public/` | Tampilan. HTML, CSS, dan JavaScript biasa tanpa proses build. |
| `api/index.js` | Satu fungsi Vercel untuk masuk, menyimpan, dan izin membuka berkas. |
| `lib/app.js` | Aturan server: siapa boleh melihat dan mengubah apa. |
| `lib/blob.js` | Penghubung ke Vercel Blob (store privat). |
| `dev/`, `test/` | Server lokal dan tes. |

Tulisan disimpan di `db.json`, berkas di `f/`, dan salinan harian di `cadangan/` (terhapus sendiri setelah 30 hari). Repo ini cuma berisi kode, bukan isi jurnal.

## Pasang di Vercel

1. Impor repo ini sebagai proyek baru.
2. Di menu **Storage**, buat store **Blob** dengan akses **Private**, lalu hubungkan ke proyek.
3. Di [Google Cloud Console](https://console.cloud.google.com/auth/clients), buat OAuth client jenis **Web application** dengan **Authorized redirect URI** `https://alamat-situs/api/masuk`.
4. Di Vercel, **Settings > Environment Variables**, isi `GOOGLE_CLIENT_ID` (dari langkah 3) dan `OWNER_EMAIL` (alamat Gmail pemilik).
5. Deploy, buka situsnya, lalu tekan **Masuk dengan Google**. Alamat di `OWNER_EMAIL` memegang ruang utama. Akun Google lain otomatis mendapat ruang sendiri. Supaya orang di luar daftar uji bisa masuk, ubah status aplikasinya di Google Cloud (**Audience**) jadi **In production**.

Tanpa Google, isi `SETUP_CODE` (minimal 12 huruf atau angka) dan situsnya memakai kata sandi. Kata sandi lama berhenti berlaku setelah login Google pertama berhasil, dan aktif lagi kalau `GOOGLE_CLIENT_ID` dihapus.

## Akun lain

Maksimal 50 akun, masing-masing 100 MB dan 400 kali simpan per 30 hari, diambil dari kolam bersama yang tidak melewati kuota gratis Vercel. Angkanya ada di `GUEST` di `lib/app.js`. Pemilik bisa memblokir akun lewat **Pengaturan > Kelola akun**. Data mereka ada di `u/<id>/`, daftar akunnya di `users.json`. Salinan harian cuma untuk ruang pemilik.

## Lupa kata sandi

Kalau memakai Google, pulihkan lewat akun Google kamu. Kalau memakai kata sandi: di Vercel, buka **Storage**, pilih store-nya, dan hapus berkas `auth.json`. Setelah itu buka `https://alamat-situs/#siap-KODE` (ganti `KODE` dengan isi `SETUP_CODE`) dan buat kata sandi baru. Tulisan dan berkas tidak ikut terhapus.

## Batas paket gratis

- Penyimpanan 1 GB. Unggahan ditolak sebelum lewat.
- Sekitar 2.000 kali simpan dalam 30 hari. Ketikan langsung aman di perangkat, sedangkan pengiriman ke server digabung supaya hemat. Pemakaiannya ada di **Pengaturan**.

## Jalankan di komputer sendiri

Butuh Node.js 24.

```bash
npm install
```

```bash
npm run dev
```

Buka `http://localhost:4173/#siap-LOKALLOKALLOKAL`. Data lokal disimpan di `.data/`, terpisah dari situs asli.

```bash
npm test
```

## Pustaka pihak ketiga

Quill, Mammoth, JSZip, dan pdf.js ada di `public/vendor/`, lisensinya di `public/vendor/LICENSES.txt`. Gambar 3D di `public/img/` dibuat khusus untuk situs ini. Logo fitur ada di `public/js/logo.js`, gerakannya di `public/gerak.css` dan `public/js/gerak.js`. Semua gerakan berhenti kalau perangkat diatur untuk mengurangi gerakan. Font: Inter dan STIX Two Text dari Google Fonts.
