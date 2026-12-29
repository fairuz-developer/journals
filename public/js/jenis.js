// Bentuk tulisan dan jenis karya: nama, penjelasan, dan petunjuk yang tampil di halaman.
import { kind, ext } from './store.js';

export const BENTUK = {
  jurnal: { n: 'Jurnal', i: 'book', d: 'Cerita harimu, apa adanya.', t: 'Judul hari ini', ph: 'Hari ini…' },
  puisi: { n: 'Puisi', i: 'verse', d: 'Baris dan bait. Rata kiri, jarak rapat.', t: 'Judul puisi', ph: 'Tulis baris pertama. Enter untuk baris baru, Enter dua kali untuk bait baru.' },
  sajak: { n: 'Sajak', i: 'center', d: 'Baris pendek berima, ditata di tengah.', t: 'Judul sajak', ph: 'Tulis baris pertama. Enter untuk baris baru, Enter dua kali untuk bait baru.' },
  cerpen: { n: 'Cerpen', i: 'feather', d: 'Cerita pendek dengan tokoh dan alur.', t: 'Judul cerita', ph: 'Suatu sore…' },
  esai: { n: 'Esai', i: 'bulb', d: 'Satu gagasan, diurai pelan-pelan.', t: 'Judul esai', ph: 'Mulai dari pertanyaan yang ingin kamu jawab.' },
  artikel: { n: 'Artikel', i: 'text', d: 'Tulisan informatif dengan judul bagian.', t: 'Judul artikel', ph: 'Buka dengan hal paling penting buat pembaca.' },
  surat: { n: 'Surat', i: 'mail', d: 'Untuk seseorang, atau dirimu nanti.', t: 'Untuk siapa?', ph: 'Halo, apa kabar?' },
  catatan: { n: 'Catatan', i: 'note', d: 'Kepikiran sesuatu? Simpan dulu.', t: 'Judul (boleh dikosongkan)', ph: 'Catat di sini.' },
};
export const KARYA = {
  desain: { n: 'Desain', i: 'frame', d: 'Poster, logo, ilustrasi, atau tampilan aplikasi.', f: 'PNG, JPG, SVG', a: 'image/*,.pdf,.psd,.ai,.fig' },
  naskah: { n: 'Naskah PDF', i: 'file', d: 'Buku puisi, kumpulan cerpen, atau makalah yang sudah jadi. Bisa dibaca langsung di sini.', f: 'PDF, Word', a: '.pdf,.docx,.doc,.epub,.odt' },
  video: { n: 'Video', i: 'play', d: 'Film pendek, dokumentasi, atau musikalisasi puisi.', f: 'MP4, MOV, WebM', a: 'video/*' },
  audio: { n: 'Audio', i: 'mic', d: 'Pembacaan puisi, lagu, atau siniar.', f: 'MP3, M4A, WAV', a: 'audio/*' },
  lainnya: { n: 'Lainnya', i: 'box', d: 'Slide, tabel, kode, atau berkas ZIP.', f: 'PPTX, XLSX, ZIP', a: '' },
};
export const POEM = new Set(['puisi', 'sajak']);
const MANU = ['pdf', 'doc', 'docx', 'epub', 'odt', 'rtf'];
// Dipakai juga untuk karya lama yang disimpan sebelum ada jenis.
export const guess = (mime, name) => { const k = kind(mime); return k === 'pdf' || MANU.includes(ext({ name })) ? 'naskah' : k === 'foto' ? 'desain' : k === 'video' ? 'video' : k === 'audio' ? 'audio' : 'lainnya'; };
export const jenisOf = x => x.type === 'karya' ? (KARYA[x.jenis] ? x.jenis : x.media?.length ? guess(x.media[0].mime, x.media[0].name) : 'lainnya') : x.type === 'tulisan' && BENTUK[x.jenis] ? x.jenis : '';
export const info = x => (x.type === 'karya' ? KARYA : BENTUK)[jenisOf(x)] || (x.type === 'buku' ? { n: 'Buku', i: 'shelf' } : x.type === 'ide' ? { n: 'Ide', i: 'bulb' } : x.type === 'foto' ? { n: 'Album foto', i: 'image' } : { n: 'Tulisan', i: 'text' });
export const isPoem = x => x.type === 'tulisan' && POEM.has(x.jenis);
