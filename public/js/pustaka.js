// Perpustakaan pribadi: rak buku, progres baca, kutipan, resensi, dan rekomendasi.
import { S, put, upload, newId, why, esc, kind, embed } from './store.js';
import { icon } from './art.js';
import { $, day, titleOf, pic, toast, form } from './ui.js';
import { logo } from './logo.js';
import * as pdf from './pdf.js';
import * as ed from './editor.js';

export const RAK = { baca: 'Sedang dibaca', selesai: 'Selesai dibaca', ingin: 'Ingin dibaca' };
const KATEGORI = ['Fiksi', 'Puisi', 'Sejarah', 'Biografi', 'Filsafat', 'Sains', 'Menulis', 'Pengembangan diri', 'Bisnis', 'Seni dan desain', 'Agama'];
// Daftar pilihan bawaan. Urutannya mengikuti kategori yang paling sering dan paling disukai pemilik.
const SARAN = [
  ['Laut Bercerita', 'Leila S. Chudori', 'Fiksi', 'Persahabatan, kehilangan, dan aktivis yang hilang pada 1998.'],
  ['Hujan Bulan Juni', 'Sapardi Djoko Damono', 'Puisi', 'Puisi yang sederhana kata-katanya, panjang gemanya.'],
  ['On Writing', 'Stephen King', 'Menulis', 'Separuh kenangan, separuh nasihat menulis yang blak-blakan.'],
  ['Filosofi Teras', 'Henry Manampiring', 'Filsafat', 'Stoisisme untuk hidup sehari-hari di Indonesia.'],
  ['Bumi Manusia', 'Pramoedya Ananta Toer', 'Fiksi', 'Minke dan awal kesadaran sebuah bangsa.'],
  ['Sapiens', 'Yuval Noah Harari', 'Sejarah', 'Perjalanan manusia dari zaman purba sampai sekarang.'],
  ['Catatan Seorang Demonstran', 'Soe Hok Gie', 'Biografi', 'Buku harian anak muda yang jujur pada zamannya.'],
  ['Atomic Habits', 'James Clear', 'Pengembangan diri', 'Cara membangun kebiasaan dari langkah yang kecil.'],
  ['Bird by Bird', 'Anne Lamott', 'Menulis', 'Teman buat yang takut memulai draf pertama.'],
  ['Aku Ini Binatang Jalang', 'Chairil Anwar', 'Puisi', 'Kumpulan sajak dari pelopor Angkatan 45.'],
  ['Cosmos', 'Carl Sagan', 'Sains', 'Alam semesta yang diceritakan dengan rasa kagum.'],
  ['Dunia Sophie', 'Jostein Gaarder', 'Filsafat', 'Sejarah filsafat yang dibungkus novel.'],
  ['Ronggeng Dukuh Paruk', 'Ahmad Tohari', 'Fiksi', 'Srintil, sebuah dukuh kecil, dan zaman yang berubah.'],
  ['Steal Like an Artist', 'Austin Kleon', 'Seni dan desain', 'Buku tipis tentang mencari ide dari karya orang lain.'],
  ['Habis Gelap Terbitlah Terang', 'R.A. Kartini', 'Biografi', 'Surat-surat tentang pendidikan dan kebebasan.'],
  ['The Psychology of Money', 'Morgan Housel', 'Bisnis', 'Cerita pendek tentang cara orang memperlakukan uang.'],
  ['On Writing Well', 'William Zinsser', 'Menulis', 'Panduan menulis nonfiksi yang jernih dan ringkas.'],
  ['Cantik Itu Luka', 'Eka Kurniawan', 'Fiksi', 'Sejarah, hantu, dan sebuah keluarga di Halimunda.'],
  ['Deep Work', 'Cal Newport', 'Pengembangan diri', 'Alasan dan cara bekerja tanpa gangguan.'],
  ['Melihat Api Bekerja', 'M. Aan Mansyur', 'Puisi', 'Puisi tentang kota, cinta, dan kesepian.'],
  ['Guns, Germs, and Steel', 'Jared Diamond', 'Sejarah', 'Kenapa sejarah tiap benua berjalan berbeda.'],
  ['The Design of Everyday Things', 'Don Norman', 'Seni dan desain', 'Kenapa benda sehari-hari gampang atau susah dipakai.'],
  ['A Brief History of Time', 'Stephen Hawking', 'Sains', 'Ruang, waktu, dan lubang hitam untuk pembaca umum.'],
  ['Meditations', 'Marcus Aurelius', 'Filsafat', 'Catatan pribadi seorang kaisar untuk dirinya sendiri.'],
  ['The Diary of a Young Girl', 'Anne Frank', 'Biografi', 'Buku harian dari tempat persembunyian di Amsterdam.'],
  ["Man's Search for Meaning", 'Viktor E. Frankl', 'Pengembangan diri', 'Mencari makna di tengah penderitaan.'],
  ['Zero to One', 'Peter Thiel dan Blake Masters', 'Bisnis', 'Tentang membuat sesuatu yang belum ada.'],
  ['Ways of Seeing', 'John Berger', 'Seni dan desain', 'Cara kita memandang gambar dan seni.'],
  ['Madilog', 'Tan Malaka', 'Filsafat', 'Materialisme, dialektika, dan logika.'],
  ['Zen in the Art of Writing', 'Ray Bradbury', 'Menulis', 'Esai tentang menulis dengan gembira.'],
];

export default function pustaka(h) {
  const F = { rak: '', kat: '', sort: 'baru', geser: 0 };
  const books = () => S.items.filter(x => x.type === 'buku' && !x.trash), at = r => books().filter(x => x.buku.rak === r);
  const get = id => { const x = h.byId(id); return x?.type === 'buku' ? x : null; };
  const persen = b => b.hal ? Math.round(b.sampai / b.hal * 100) : b.rak === 'selesai' ? 100 : 0;
  const bar = b => `<div class="bprog"><i><b style="width:${persen(b)}%"></b></i><span>${b.hal ? `${persen(b)}%` : ''}</span></div>`;
  const stars = n => `<span class="stars" role="img" aria-label="Nilai ${n} dari 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}">${icon('star')}</i>`).join('')}</span>`;
  const ganti = (id, f, msg) => h.change(id, x => ({ buku: { ...x.buku, ...f(x.buku) } }), msg);
  const latest = l => [...l].sort((a, b) => b.updated - a.updated);

  // ---------- rak ----------
  const reading = x => `<a class="card nowread rv" href="#buku-${esc(x.id)}">${pic(x)}<div><span class="tag">${esc(x.buku.kategori || 'Buku')}</span><h3>${esc(titleOf(x))}</h3><p>${esc(x.buku.penulis)}</p>${x.buku.hal ? `<small>Halaman ${x.buku.sampai} dari ${x.buku.hal}</small>${bar(x.buku)}` : '<small>Jumlah halamannya belum diisi</small>'}</div></a>`;
  const shelf = x => { const b = x.buku; return h.item(x, `<a class="book" href="#buku-${esc(x.id)}">${pic(x)}<div><h3>${esc(titleOf(x))}</h3><p>${esc(b.penulis)}</p>${b.rak === 'baca' && b.hal ? bar(b) : b.nilai ? stars(b.nilai) : `<small>${RAK[b.rak]}</small>`}</div></a>`); };
  function saran() {
    const own = new Set(S.items.filter(x => x.type === 'buku').map(x => x.title.toLowerCase().trim())), skor = {};
    for (const { buku: b } of books()) skor[b.kategori] = (skor[b.kategori] || 0) + (b.nilai >= 4 ? 3 : b.nilai && b.nilai < 3 ? -1 : b.rak === 'baca' ? 2 : 1);
    const l = SARAN.map((s, i) => ({ s, i, n: Math.max(0, skor[s[2]] || 0) })).filter(o => !own.has(o.s[0].toLowerCase())).sort((a, b) => b.n - a.n || a.i - b.i);
    // Paling banyak dua buku per kategori dalam satu giliran, supaya tidak seragam.
    const out = [], cnt = {}; for (const o of l) { const g = Math.floor((cnt[o.s[2]] = (cnt[o.s[2]] ?? -1) + 1) / 2); out.push({ ...o, g }); }
    out.sort((a, b) => a.g - b.g || b.n - a.n || a.i - b.i); const from = out.length > 4 ? F.geser * 4 % out.length : 0;
    return [...out.slice(from), ...out.slice(0, from)].slice(0, 4);
  }
  function page() {
    const all = books(), n = r => at(r).length, now = latest(at('baca')), kats = [...new Set(all.map(x => x.buku.kategori).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
    if (F.kat && !kats.includes(F.kat)) F.kat = '';
    let l = all.filter(x => (!F.rak || x.buku.rak === F.rak) && (!F.kat || x.buku.kategori === F.kat));
    l = F.sort === 'judul' ? l.sort((a, b) => titleOf(a).localeCompare(titleOf(b), 'id')) : F.sort === 'nilai' ? l.sort((a, b) => b.buku.nilai - a.buku.nilai || b.updated - a.updated) : F.sort === 'selesai' ? l.sort((a, b) => b.buku.selesai - a.buku.selesai) : l.sort((a, b) => b.created - a.created);
    const kut = all.flatMap(x => x.buku.kutip.filter(k => k.t === 'kutipan').map(k => ({ x, k }))), q = kut.length ? kut[Math.floor(Date.now() / 864e5) % kut.length] : null, hal = all.reduce((a, x) => a + x.buku.sampai, 0), rec = saran();
    return `${h.top('Perpustakaan', 'Rak bukumu sendiri: yang sedang dibaca, yang sudah selesai, lengkap dengan kutipan dan resensinya. Cuma kamu yang bisa lihat.', { act: `<button class="cta" data-act="bk-new">Tambah buku<i>${icon('plus')}</i></button>` })}
      ${all.length ? `<div class="card stats four">${[['Selesai dibaca', n('selesai')], ['Sedang dibaca', n('baca')], ['Ingin dibaca', n('ingin')], ['Halaman dibaca', hal]].map(([t, v]) => `<p><small>${t}</small><b data-n="${v}">${h.nf(v)}</b></p>`).join('')}</div>
      ${now.length ? `<section class="part">${h.sec('Sedang dibaca')}<div class="nowgrid">${now.map(reading).join('')}</div></section>` : ''}
      <section class="part">${h.sec('Rak buku')}
        <div class="filters">${[['', 'Semua', all.length], ...Object.entries(RAK).map(([k, t]) => [k, t, n(k)])].map(([k, t, c]) => h.chip('bk-rak', k, F.rak === k, `${t}<small>${c}</small>`)).join('')}<select id="bk-sort" aria-label="Urutkan buku">${[['baru', 'Baru ditambah'], ['selesai', 'Baru selesai'], ['nilai', 'Nilai tertinggi'], ['judul', 'Judul A sampai Z']].map(([v, t]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        ${kats.length ? `<div class="filters" role="group" aria-label="Kategori">${h.chip('bk-kat', '', !F.kat, 'Semua kategori')}${kats.map(k => h.chip('bk-kat', esc(k), F.kat === k, `${esc(k)}<small>${all.filter(x => x.buku.kategori === k).length}</small>`)).join('')}</div>` : ''}
        ${l.length ? `<div class="shelf">${l.map(shelf).join('')}</div>` : '<p class="none">Belum ada buku yang cocok dengan saringan ini.</p>'}</section>
      ${q ? `<section class="part"><a class="card ink bigquote rv" href="#buku-${esc(q.x.id)}">${icon('quote')}<blockquote>${esc(q.k.isi)}</blockquote><p>${esc(titleOf(q.x))}${q.x.buku.penulis ? ', ' + esc(q.x.buku.penulis) : ''}${q.k.hal ? `, hlm. ${q.k.hal}` : ''}</p></a></section>` : ''}`
      : h.none('buku', 'Raknya masih kosong', 'Tambah buku yang sedang kamu baca, atau ambil satu dari rekomendasi di bawah.', `<button class="cta" data-act="bk-new">Tambah buku<i>${icon('plus')}</i></button>`)}
      ${rec.length ? `<section class="part"><div class="sec"><h2>Rekomendasi bacaan</h2><button class="more" data-act="bk-lain">Lihat yang lain${icon('right')}</button></div><p class="under">${all.length ? 'Dipilih dari daftar bawaan situs, mengikuti kategori yang sering kamu baca.' : 'Dipilih dari daftar bawaan situs. Makin banyak bukumu, makin pas pilihannya.'}</p>
        <div class="recs">${rec.map(({ s, i, n: k }) => `<article class="card rv" data-key="r${i}"><span class="tag">${esc(s[2])}${k ? ', sesuai bacaanmu' : ''}</span><h3>${esc(s[0])}</h3><small>${esc(s[1])}</small><p>${esc(s[3])}</p><button class="line" data-act="bk-ambil" data-i="${i}">${icon('plus')}Ingin baca</button></article>`).join('')}</div></section>` : ''}`;
  }

  // ---------- satu buku ----------
  function head(x) {
    const b = x.buku, tgl = [b.mulai && `Mulai ${day(b.mulai)}`, b.selesai && `selesai ${day(b.selesai)}`].filter(Boolean).join(', ');
    return `<div class="bkpic">${pic(x)}</div><div class="bkinfo"><span class="tag">${icon('shelf')}${esc(b.kategori || 'Tanpa kategori')}</span><h1>${esc(titleOf(x))}</h1>${b.penulis ? `<p class="dek">${esc(b.penulis)}</p>` : ''}
      <div class="filters" role="group" aria-label="Status baca">${Object.entries(RAK).map(([k, t]) => h.chip('bk-status', k, b.rak === k, t)).join('')}</div>
      <div class="card bkprog">${b.hal ? `<div class="hd2"><h2>Progres baca</h2><b class="pctn" id="bk-pct">${persen(b)}%</b></div><input type="range" id="bk-range" min="0" max="${b.hal}" value="${b.sampai}" style="--v:${persen(b)}%" aria-label="Sampai halaman"><div class="pgset"><label>Halaman <input id="bk-hal" type="number" inputmode="numeric" min="0" max="${b.hal}" value="${b.sampai}"></label><span>dari ${b.hal}</span></div>` : `<div class="hd2"><h2>Progres baca</h2></div><p class="hint">Isi jumlah halamannya dulu, nanti progresnya bisa dicatat di sini.</p><button class="line" data-act="bk-edit">Isi jumlah halaman</button>`}${tgl ? `<small>${tgl[0].toUpperCase() + tgl.slice(1)}</small>` : ''}</div></div>`;
  }
  function notes(x) {
    const b = x.buku, l = [...b.kutip].sort((a, c) => c.at - a.at);
    return `<section><div class="sec"><h2>Catatan dan kutipan</h2><button class="line" data-act="bk-kutip">${icon('plus')}Tambah</button></div>
      ${l.length ? `<div class="cuts">${l.map(k => `<article class="card cut ${k.t}" data-key="${esc(k.id)}"><span class="tag">${icon(k.t === 'kutipan' ? 'quote' : 'note')}${k.t === 'kutipan' ? 'Kutipan' : 'Catatan'}${k.hal ? `, hlm. ${k.hal}` : ''}</span><p>${esc(k.isi)}</p><div class="cutft"><small>${k.at ? day(k.at) : ''}</small><button class="k" data-act="bk-kutip" data-k="${esc(k.id)}" aria-label="Edit">${icon('pen')}</button><button class="k" data-act="bk-kdel" data-k="${esc(k.id)}" aria-label="Hapus">${icon('trash')}</button></div></article>`).join('')}</div>` : '<p class="card softbox">Simpan kalimat yang berkesan atau pikiranmu sendiri selagi membaca.</p>'}</section>
    <section><div class="sec"><h2>Resensi</h2><button class="line" data-act="bk-ulas">${icon('pen')}${b.ulasan ? 'Edit' : 'Tulis'}</button></div>
      <div class="card ulas"><div class="rate" role="group" aria-label="Nilai buku">${[1, 2, 3, 4, 5].map(i => `<button data-act="bk-nilai" data-t="${i}" class="${i <= b.nilai ? 'on' : ''}" aria-pressed="${i === b.nilai}" aria-label="Nilai ${i} dari 5">${icon('star')}</button>`).join('')}</div>
      ${b.ulasan ? `<div class="isi">${b.ulasan.split(/\n{2,}/).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('')}</div><button class="line" data-act="bk-artikel">${icon('text')}Jadikan artikel</button>` : '<p class="hint">Beri nilai, lalu tulis kesanmu. Resensinya bisa dijadikan artikel untuk diterbitkan.</p>'}</div></section>`;
  }
  const docs = x => (x.media || []).map(m => kind(m.mime) === 'pdf' ? pdf.reader(m, esc) : embed.berkas(m)).join('');
  function detail(id) {
    const x = get(id); if (!x || x.trash) return `${h.top('Buku ini tidak ada')}${h.none('buku', 'Tidak ketemu', 'Mungkin sudah dipindah ke Sampah.', '<a class="line" href="#pustaka">Ke perpustakaan</a>')}`;
    return `<header class="top edtop"><div class="tl"><button class="k" data-act="back" aria-label="Kembali">${icon('back')}</button></div><div class="tools"><button class="k" data-act="trash" data-id="${esc(id)}" aria-label="Hapus" title="Hapus">${icon('trash')}</button><button class="cta" data-act="bk-edit">Edit<i>${icon('pen')}</i></button></div></header>
      <div class="bk" data-id="${esc(id)}"><div class="bkhead" id="bk-head">${head(x)}</div><div class="bkdocs" id="bk-docs" data-m="${(x.media || []).map(m => esc(m.id)).join()}">${docs(x)}</div><div class="bknotes" id="bk-notes">${notes(x)}</div></div>`;
  }
  // Perubahan kecil cuma mengganti bagiannya, supaya PDF yang sedang dibuka tidak ikut dimuat ulang.
  function patch(id) {
    const x = get(id), box = $('.bk', h.view); if (!x || x.trash || box?.dataset.id !== id || $('#bk-docs').dataset.m !== (x.media || []).map(m => m.id).join()) return false;
    $('#bk-head').innerHTML = head(x); $('#bk-notes').innerHTML = notes(x); wire(id); return true;
  }
  let slow;
  async function sampai(id, v) {
    const b = get(id)?.buku; if (!b) return; v = Math.min(b.hal, Math.max(0, Math.round(v) || 0)); if (v === b.sampai) return;
    const tamat = v >= b.hal, was = b.rak;
    if (!await ganti(id, () => ({ sampai: v, rak: tamat ? 'selesai' : 'baca', mulai: b.mulai || Date.now(), selesai: tamat ? b.selesai || Date.now() : 0 }))) return;
    if (tamat && was !== 'selesai') toast('Selesai dibaca. Mau tulis resensinya?', 'Tulis', () => h.cur().id === id && ulas(id));
  }
  function wire(id) {
    const r = $('#bk-range'), n = $('#bk-hal'); if (!r) return;
    const show = v => { const p = Math.round(v / r.max * 100); r.style.setProperty('--v', p + '%'); $('#bk-pct').textContent = p + '%'; }, save = (v, ms) => { clearTimeout(slow); slow = setTimeout(() => { if (r.isConnected) document.activeElement === r && r.blur(); sampai(id, v); }, ms); };
    r.oninput = () => { n.value = r.value; show(r.value); }; r.onchange = () => save(+r.value, 700);
    n.oninput = () => { const v = Math.min(+r.max, Math.max(0, +n.value || 0)); r.value = v; show(v); }; n.onchange = () => { const v = Math.min(+r.max, Math.max(0, +n.value || 0)); n.value = v; save(v, 0); };
    n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
  }

  // ---------- isian ----------
  function edit(x) {
    const b = x?.buku || { penulis: '', kategori: '', rak: F.rak || 'baca', hal: '', sampai: 0 }, file = x?.media?.[0];
    form({
      title: x ? 'Edit buku' : 'Tambah buku', ok: 'Simpan', html: `<label class="f">Judul buku<input name="judul" value="${esc(x?.title || '')}" maxlength="200" required autocomplete="off"></label>
        <div class="two"><label class="f">Penulis<input name="penulis" value="${esc(b.penulis)}" maxlength="120" autocomplete="off"></label><label class="f">Kategori<input name="kategori" value="${esc(b.kategori)}" maxlength="30" list="katlist" placeholder="Fiksi, Sejarah" autocomplete="off"></label></div>
        <datalist id="katlist">${[...new Set([...books().map(y => y.buku.kategori).filter(Boolean), ...KATEGORI])].map(k => `<option value="${esc(k)}">`).join('')}</datalist>
        <label class="f">Jumlah halaman<input name="hal" type="number" inputmode="numeric" min="0" max="99999" value="${b.hal || ''}"></label>
        ${x ? '' : `<div class="f">Status<div class="seg">${Object.entries(RAK).map(([k, t]) => `<label><input type="radio" name="rak" value="${k}" ${b.rak === k ? 'checked' : ''}><span>${t.replace(' dibaca', '')}</span></label>`).join('')}</div></div>`}
        <div class="two"><label class="f">Foto sampul<input name="sampul" type="file" accept="image/*"><small>${x?.cover ? 'Sudah ada. Pilih lagi untuk mengganti.' : 'Kalau kosong, sampulnya dibuatkan.'}</small></label><label class="f">Berkas buku<input name="berkas" type="file" accept=".pdf,.epub"><small>${file ? esc(file.name) : 'PDF bisa dibaca di sini. EPUB cuma disimpan.'}</small></label></div>`,
      async submit(d, say) {
        const g = k => String(d.get(k) || '').trim(), title = g('judul'), hal = Math.min(99999, Math.max(0, Math.round(+g('hal')) || 0)); if (!title) return false;
        const pick = async (k, o, t) => { const f = d.get(k); return f?.size ? upload(f, { ...o, step: p => say(`${t} ${Math.round(p * 100)}%`) }) : null; };
        const cover = await pick('sampul', { strict: true }, 'Mengunggah sampul'), doc = await pick('berkas', {}, 'Mengunggah buku'); say('Menyimpan…');
        const more = { ...(cover ? { cover } : {}), ...(doc ? { media: [doc] } : {}) };
        if (x) { const y = get(x.id); if (!y) return true; const c = y.buku; await put({ ...structuredClone(y), title, ...more, buku: { ...structuredClone(c), penulis: g('penulis'), kategori: g('kategori'), hal, sampai: c.rak === 'selesai' && hal ? hal : hal ? Math.min(hal, c.sampai) : c.sampai }, updated: Date.now() }); toast('Buku diperbarui'); }
        else { const it = baru(title, g('penulis'), g('kategori'), g('rak'), hal, more); await put(it); toast('Buku masuk rak'); h.go('buku-' + it.id); }
      },
    });
  }
  const baru = (title, penulis, kategori, rak, hal = 0, more = {}) => ed.blank('buku', { id: newId(), title, updated: Date.now(), buku: { penulis, kategori, rak, hal, sampai: rak === 'selesai' ? hal : 0, nilai: 0, mulai: rak === 'baca' ? Date.now() : 0, selesai: rak === 'selesai' ? Date.now() : 0, ulasan: '', kutip: [] }, ...more });
  function kutip(id, kid) {
    const k = kid && get(id).buku.kutip.find(y => y.id === kid), t = k?.t || 'kutipan';
    form({
      title: k ? 'Edit' : 'Catatan atau kutipan', ok: 'Simpan', draft: `kutip:${id}:${kid || 'baru'}`, html: `<div class="seg">${[['kutipan', 'Kutipan', 'quote'], ['catatan', 'Catatan', 'note']].map(([v, l, i]) => `<label><input type="radio" name="t" value="${v}" ${t === v ? 'checked' : ''}><span>${icon(i)}${l}</span></label>`).join('')}</div>
        <label class="f">Isinya<textarea name="isi" maxlength="4000" rows="5" required>${esc(k?.isi || '')}</textarea></label><label class="f">Halaman<input name="hal" type="number" inputmode="numeric" min="0" max="99999" value="${k?.hal || ''}" placeholder="Boleh dikosongkan"></label>`,
      async submit(d) {
        const isi = String(d.get('isi')).trim(); if (!isi) return false; const v = { t: d.get('t'), isi, hal: Math.max(0, Math.round(+d.get('hal')) || 0) };
        return await ganti(id, b => ({ kutip: k ? b.kutip.map(y => y.id === kid ? { ...y, ...v } : y) : [...b.kutip, { id: newId(), at: Date.now(), ...v }] }), k ? 'Diperbarui' : 'Tersimpan') || false;
      },
    });
  }
  function ulas(id) {
    const b = get(id).buku;
    form({ title: 'Resensi', ok: 'Simpan', wide: true, draft: 'resensi:' + id, html: `<label class="f">${esc(titleOf(get(id)))}<textarea name="isi" class="long" maxlength="40000" placeholder="Tentang apa bukunya, apa yang berkesan, dan cocok untuk siapa?">${esc(b.ulasan)}</textarea></label>`, submit: async d => await ganti(id, () => ({ ulasan: String(d.get('isi')).trim() }), 'Resensi tersimpan') || false });
  }

  const id = () => h.cur().id;
  return {
    page, detail, patch, wire, books,
    pintas: () => `<a class="card" href="#pustaka">${logo('buku')}<span><b>Perpustakaan</b><small>${at('baca').length} dibaca, ${books().length} buku</small></span>${icon('arrow')}</a>`,
    mount: () => { const s = $('#bk-sort'); if (s) s.onchange = () => { F.sort = s.value; s.blur(); h.again(); }; },
    brief: () => { const l = latest(at('baca')).slice(0, 2); return `<section class="card rv brief"><div class="hd2"><h2>Sedang dibaca</h2><a class="k" href="#pustaka" aria-label="Buka perpustakaan">${icon('arrow')}</a></div>${l.length ? l.map(x => `<a class="mini" href="#buku-${esc(x.id)}">${pic(x, { morph: false })}<span><b>${esc(titleOf(x))}</b><small>${x.buku.hal ? `Halaman ${x.buku.sampai} dari ${x.buku.hal}` : esc(x.buku.penulis)}</small>${x.buku.hal ? bar(x.buku) : ''}</span></a>`).join('') : `<p class="hint">Belum ada buku yang sedang dibaca.</p><button class="line" data-act="bk-new">${icon('plus')}Tambah buku</button>`}</section>`; },
    acts: {
      'bk-new': () => edit(null), 'bk-edit': () => edit(get(id())),
      'bk-rak': b => { F.rak = b.dataset.t; h.again(); }, 'bk-kat': b => { F.kat = b.dataset.t; h.again(); }, 'bk-lain': () => { F.geser++; h.again(); },
      'bk-ambil': async b => { const s = SARAN[+b.dataset.i], it = baru(s[0], s[1], s[2], 'ingin'); b.disabled = true; try { await put(it); toast('Masuk daftar ingin dibaca', 'Buka', () => h.go('buku-' + it.id)); } catch (e) { toast(why(e)); b.disabled = false; } },
      'bk-status': b => { const t = b.dataset.t, i = id(); ganti(i, c => t === c.rak ? {} : t === 'baca' ? { rak: t, mulai: c.mulai || Date.now(), selesai: 0, sampai: c.hal && c.sampai >= c.hal ? 0 : c.sampai } : t === 'selesai' ? { rak: t, selesai: Date.now(), sampai: c.hal || c.sampai } : { rak: t, selesai: 0 }); },
      'bk-nilai': b => { const n = +b.dataset.t; ganti(id(), c => ({ nilai: c.nilai === n ? 0 : n })); },
      'bk-kutip': b => kutip(id(), b.dataset.k), 'bk-ulas': () => ulas(id()),
      'bk-kdel': async b => { const i = id(), old = get(i).buku.kutip.find(k => k.id === b.dataset.k); if (old && await ganti(i, c => ({ kutip: c.kutip.filter(k => k.id !== old.id) }))) toast('Dihapus', 'Urungkan', () => ganti(i, c => ({ kutip: [...c.kutip, old] }), 'Dikembalikan')); },
      'bk-artikel': async b0 => { const x = get(id()), b = x.buku, it = ed.blank('tulisan', { id: newId(), jenis: 'artikel', title: `Resensi: ${titleOf(x)}`.slice(0, 200), dek: b.penulis ? `Buku karya ${b.penulis}${b.nilai ? `, nilai ${b.nilai} dari 5` : ''}.` : '', ops: [{ insert: b.ulasan + '\n' }], tags: ['resensi'], updated: Date.now() }); b0.disabled = true; try { await put(it); toast('Draft artikelnya siap diedit'); h.go('tulis-' + it.id); } catch (e) { toast(why(e)); b0.disabled = false; } },
    },
  };
}
