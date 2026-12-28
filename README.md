# Ruang karya

Jurnal pribadi untuk artikel, foto, dan karya. Satu pemilik, satu kata sandi. Semua yang disimpan privat sampai kamu sendiri yang menjadikannya publik.

## Yang bisa dilakukan

- Menulis dan mengedit artikel seperti di Medium: judul, kutipan, daftar, kode, foto, video, dan dikte suara (Chrome, Edge, Safari).
- Mengunggah berkas apa saja sampai 100 MB per berkas. Word, Markdown, dan teks bisa langsung diubah jadi artikel.
- Menandai topik, mencari, menyimpan favorit, dan memulihkan dari Sampah.
- Mengunduh cadangan seluruh isi dalam satu ZIP.
- Mode terang dan gelap mengikuti perangkat.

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
3. Di **Settings > Environment Variables**, isi `SETUP_CODE` dengan kode acak minimal 12 huruf atau angka.
4. Deploy, buka situsnya, lalu masukkan kode itu dan buat kata sandi kamu. Kode ini hanya berlaku selama belum ada kata sandi.

## Lupa kata sandi

Di Vercel, buka **Storage**, pilih store-nya, dan hapus berkas `auth.json`. Setelah itu buka `https://alamat-situs/#siap-KODE` (ganti `KODE` dengan isi `SETUP_CODE`) dan buat kata sandi baru. Tulisan dan berkas tidak ikut terhapus.

## Batas paket gratis

- Penyimpanan 1 GB. Unggahan ditolak sebelum lewat.
- Sekitar 2.000 kali simpan dalam 30 hari. Ketikan langsung aman di perangkat, sedangkan pengiriman ke server digabung supaya hemat. Pemakaiannya ada di **Kelola situs**.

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

Quill, Mammoth, dan JSZip ada di `public/vendor/`, lisensinya di `public/vendor/LICENSES.txt`.
