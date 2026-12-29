// Halaman, navigasi, unggah karya, pencarian, dan galeri.
import { S, start, sync, onChange, put, putSite, destroy, upload, login, setup, newPassword, logout, accounts, block, closeAccount, ns, newId, why, esc, blob, rawUrl, kind, isDoc, mimeOf, size, MAX, html, embed, textOf, wordsOf, markdown } from './store.js';
import { icon, cover, obj } from './art.js';
import { $, $$, calm, day, dkey, ago, scr, titleOf, mediaOf, face, pic, meta, mins, story, sliderHtml, sliders, toast, open, hd, ask, lib, LIB } from './ui.js';
import { BENTUK, KARYA, jenisOf, info, isPoem, guess } from './jenis.js';
import { logo } from './logo.js';
import { arrive, logos, nav, shift, sweep, pop, typed } from './gerak.js';
import * as ed from './editor.js';
import * as pdf from './pdf.js';
import pustaka from './pustaka.js';
import rencana from './rencana.js';
import * as aplikasi from './aplikasi.js';

const view = $('#view'), root = document.documentElement;
const SITE = { nama: 'Ruang Tulis', judul: 'Jurnal, puisi, dan karya', dek: 'Catatan sehari-hari, puisi, cerita, dan karya yang sudah jadi, dikumpulkan di satu tempat.', penulis: '', peran: 'Penulis' };
const site = k => S.site[k] || (k === 'penulis' && S.owner && S.name) || SITE[k];
// Tulisan, album, dan karya. Buku, ide, dan target diurus halamannya sendiri.
const live = () => S.items.filter(x => !x.trash && !['buku', 'ide', 'target'].includes(x.type));
const done = t => live().filter(x => x.status === 'terbit' && (!t || x.type === t));
const drafts = () => live().filter(x => x.status !== 'terbit');
const byId = id => S.items.find(x => x.id === id);
const F = { tulisan: { tag: '', sort: 'baru', show: 'semua', jenis: '' }, galeri: { tag: '', show: '' }, karya: { tag: '', jenis: '' } };
const nf = n => n.toLocaleString('id-ID');

const IDEAS = ['Apa satu hal kecil hari ini yang ingin kamu ingat?', 'Masalah apa yang lagi kamu hadapi, dan apa langkah terkecilnya?', 'Ceritakan foto terakhir di galeri HP kamu.', 'Apa yang kamu pelajari minggu ini?', 'Tulis surat pendek untuk dirimu setahun lagi.', 'Keputusan apa yang lagi kamu tunda, dan kenapa?', 'Siapa yang bikin harimu lebih ringan belakangan ini?', 'Kalau besok libur, kamu mau bikin apa?', 'Apa yang dulu bikin takut, tapi sekarang biasa saja?', 'Jelaskan pekerjaanmu ke anak umur sepuluh tahun.', 'Tempat mana yang selalu bikin kamu tenang?', 'Karya siapa yang lagi kamu suka, dan apa yang bisa ditiru?', 'Apa yang mau kamu kurangi bulan depan?', 'Catat satu obrolan yang masih kepikiran.'];
const idea = (n = 0) => IDEAS[(Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) + n * 5) % IDEAS.length];

// ---------- potongan bersama ----------
const words = t => esc(t).split(/\s+/).map((w, i) => `<span class="w" style="--n:${i}"><span>${w}</span></span>`).join(' ');
const ava = (cls = '') => S.site.foto ? `<img class="face ${cls}" src="${blob(S.site.foto.thumb || S.site.foto.id)}" alt="">` : `<span class="face ${cls}">${site('penulis') ? esc(site('penulis').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()) : icon('user')}</span>`;
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const tools = () => `<div class="tools"><span class="pill date"><i class="k dark">${icon('cal')}</i>${DAYS[new Date().getDay()]}, ${day(Date.now()).replace(/ \d+$/, '')}</span>
  <button class="pill find" data-act="search" id="b-search"><i class="k dark">${icon('search')}</i><span>Cari tulisan</span><kbd>/</kbd></button>
  <button class="k" data-act="theme" id="b-theme" aria-label="Ganti mode terang atau gelap">${icon(root.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
  <button class="cta own" data-act="add" id="b-write">Tulis<i>${icon('arrow')}</i></button></div>`;
const top = (t, d = '', { act = '', big = false } = {}) => `<header class="top${big ? ' big' : ''}"><div class="tl"><h1>${words(t)}</h1></div>${tools()}</header>${d || act ? `<div class="lead">${d ? `<p>${d}</p>` : ''}${act}</div>` : ''}`;
const sec = (t, href, l) => `<div class="sec"><h2>${t}</h2>${href ? `<a class="more" href="#${href}">${l}${icon('right')}</a>` : ''}</div>`;
const none = (l, t, p, btn = '') => `<div class="empty card">${logo(l, 'xl')}<div><h2>${t}</h2><p>${p}</p>${btn}</div></div>`;
// Tombol hapus di atas kartu. Kartunya sendiri tautan, jadi tombolnya duduk di sampingnya.
const del = x => `<button class="k del own" data-act="toss" data-id="${esc(x.id)}" title="Hapus" aria-label="Hapus ${esc(titleOf(x))}">${icon('trash')}</button>`;
const item = (x, card) => `<div class="item rv" data-key="${esc(x.id)}">${card}${del(x)}</div>`;
const tileOf = x => `<span class="tile">${icon(info(x).i)}</span>`;

// ---------- beranda ----------
const C = { files: [], jenis: 'jurnal' };
const slideOf = it => `<a class="slide" href="#baca-${esc(it.id)}">${pic(it, { full: true })}<div class="cap"><span class="tag">${icon(info(it).i)}${info(it).n}</span><h2>${esc(titleOf(it))}</h2><p>${esc(it.dek || day(it.date))}</p></div></a>`;

function streak() {
  const by = new Set(live().map(x => dkey(x.date))), c = new Date(); c.setHours(12, 0, 0, 0); let n = 0;
  if (!by.has(dkey(c))) c.setDate(c.getDate() - 1); while (by.has(dkey(c))) { n++; c.setDate(c.getDate() - 1); } return n;
}
// Kata per minggu selama delapan minggu, dari tanggal tulisannya.
function weeks() {
  const m = new Date(); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - (m.getDay() + 6) % 7); const out = [];
  for (let i = 7; i >= 0; i--) { const a = new Date(m); a.setDate(a.getDate() - 7 * i); const b = new Date(a); b.setDate(b.getDate() + 7); out.push({ a, n: live().filter(x => x.type === 'tulisan' && x.date >= +a && x.date < +b).reduce((s, x) => s + wordsOf(x), 0) }); }
  return out;
}
function chart(w) {
  const max = Math.max(1, ...w.map(x => x.n)), X = i => 6 + i * (228 / 7), Y = n => 84 - n / max * 70, p = w.map((x, i) => [X(i), Y(x.n)]);
  const d = p.map(([x, y], i) => i ? `C${(p[i - 1][0] + x) / 2},${p[i - 1][1]} ${(p[i - 1][0] + x) / 2},${y} ${x},${y}` : `M${x},${y}`).join(' '), lab = w.map(x => `Minggu ${day(x.a).replace(/ \d+$/, '')}: ${nf(x.n)} kata`);
  return `<div class="chart" role="img" aria-label="Kata per minggu. ${lab.join('. ')}"><svg viewBox="0 0 240 92" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="M6 84H234"/><path class="ln" d="${d}"/></svg><i class="dot" style="left:${X(7) / 2.4}%;top:${Y(w[7].n) / .92}%"></i>${w.map((x, i) => `<b class="hit" style="left:${i * 12.5}%" data-tip="${lab[i]}"><i style="left:${(X(i) / 2.4 - i * 12.5) * 8}%;top:${Y(x.n) / .92}%"></i></b>`).join('')}</div>`;
}
function composerCard() {
  return `<form class="card compose" id="quick"><div class="hd2"><h2>Mau nulis apa?</h2><button type="button" class="link" data-act="ideafill">${icon('bulb')}Beri ide</button></div>
    <div class="kinds" role="radiogroup" aria-label="Bentuk tulisan">${Object.entries(BENTUK).map(([v, o]) => `<label title="${o.d}"><input type="radio" name="q-jenis" value="${v}" ${C.jenis === v ? 'checked' : ''}><span>${icon(o.i)}${o.n}</span></label>`).join('')}</div>
    <div class="qbox"><textarea id="q-text" aria-label="Tulisan baru"></textarea><div class="qmedia" id="q-media"></div>
      <div class="qft"><label class="line pick">${icon('image')}Foto / video<input type="file" id="q-in" multiple accept="image/*,video/*"></label><p id="q-st" role="status"></p><button class="line" value="draft" id="q-save">Simpan draft</button><button class="cta" value="lanjut" aria-label="Lanjut menulis di editor">Lanjut<i>${icon('arrow')}</i></button></div></div></form>`;
}
const round = x => { const f = face(x); return `<span class="rd">${f ? `<img src="${blob(f.thumb || f.id)}" alt="">` : icon(info(x).i)}</span>`; };
function dash() {
  const w = weeks(), t = live().filter(x => x.type === 'tulisan'), k = live().filter(x => x.type === 'karya'), by = {}; for (const x of t) by[jenisOf(x) || 'lain'] = (by[jenisOf(x) || 'lain'] || 0) + 1;
  const topk = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3), sh = gallery(live()), vid = sh.filter(s => kind(s.m.mime) === 'video').length, dr = drafts().slice(0, 4), last = k[0], lf = last && face(last), st = streak(), tot = t.reduce((a, x) => a + wordsOf(x), 0);
  const bar = (a, b, l) => `<div class="prog"><span>${l}</span><i><b style="width:${b ? Math.round(a / b * 100) : 0}%"></b></i></div>`;
  const col = (h, name, d, l, foot) => `<a class="col" href="#${h}"><h3>${name}</h3><p>${d}</p><div class="rds">${l.length ? l.slice(0, 3).map(round).join('') : `<span class="rd nil">${icon('plus')}</span>`}</div>${foot}</a>`;
  return `<div class="dash">
    ${composerCard()}
    <section class="card act"><div class="hd2"><h2>Aktivitas</h2></div><p class="num" data-n="${w[7].n}">${nf(w[7].n)}<small>kata minggu ini</small></p>${chart(w)}
      <ul class="pct">${topk.length ? topk.map(([j, n]) => `<li>${BENTUK[j]?.n || 'Lainnya'}<b>${Math.round(n / t.length * 100)}%</b></li>`).join('') : '<li>Grafiknya jalan begitu kamu menulis.</li>'}</ul></section>
    <section class="card ink last"><div class="hd2"><h2>Karya</h2><button class="k" data-act="upload" aria-label="Unggah karya">${icon('plus')}</button></div>
      <a href="#${last ? 'baca-' + esc(last.id) : 'karya'}"><div class="ring">${obj('pilin')}${lf ? `<img class="in" src="${blob(lf.thumb || lf.id)}" alt="">` : ''}</div><b>${last ? esc(titleOf(last)) : 'Pajang hasil jadimu'}</b><p>${last ? `${info(last).n}, ${ago(last.date)}` : 'Desain, naskah PDF, video, atau audio.'}</p></a></section>
    <section class="card draf"><div class="hd2"><h2>${dr.length ? 'Lanjutkan draft' : 'Butuh ide?'}</h2><button class="k dark" data-act="add" aria-label="Tulisan baru">${icon('plus')}</button></div>
      <ul class="files">${dr.length ? dr.map(x => `<li><a href="#tulis-${esc(x.id)}">${tileOf(x)}<span><b>${esc(titleOf(x))}</b><small>${info(x).n}, ${ago(x.updated || x.date)}</small></span></a>${del(x)}</li>`).join('') : [0, 1, 2].map(i => `<li><button data-act="idea" data-n="${i}"><span class="tile">${icon('bulb')}</span><span><b>${idea(i + 1)}</b></span></button></li>`).join('')}</ul></section>
    <section class="broad"><div class="card stats"><h2>Koleksimu</h2>${[['Tulisan', t.length], ['Kata', tot], ['Foto & video', sh.length], ['Hari beruntun', st]].map(([l, n]) => `<p><small>${l}</small><b data-n="${n}">${nf(n)}</b></p>`).join('')}</div>
      <div class="card ink cols">${col('tulisan', 'Tulisan', 'Diketik di sini: jurnal, puisi, sajak, cerpen.', t, bar(t.filter(x => x.status === 'terbit').length, t.length, `${t.filter(x => x.status === 'terbit').length} dari ${t.length} terbit`))}
      ${col('galeri', 'Galeri', 'Foto dan video dari tulisan, terkumpul sendiri.', live().filter(x => x.type !== 'karya' && mediaOf(x).length), bar(sh.length - vid, sh.length, `${sh.length - vid} foto, ${vid} video`))}
      ${col('karya', 'Karya', 'Hasil jadi yang diunggah: desain, naskah PDF.', k, bar(k.filter(x => x.vis === 'publik').length, k.length, `${k.filter(x => x.vis === 'publik').length} dari ${k.length} publik`))}</div></section></div>`;
}
const hello = () => { const h = new Date().getHours(), n = site('penulis').split(/\s+/)[0]; return `Selamat ${h < 4 ? 'malam' : h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18.5 ? 'sore' : 'malam'}${n ? ', ' + n : ''}`; };

function home() {
  if (S.lost) return `${top('Halaman ini tidak ada')}${none('tulisan', 'Tidak ketemu', 'Mungkin akunnya sudah dihapus atau linknya salah ketik.', '<a class="line" href="/">Ke halaman utama</a>')}`;
  const all = done(), fav = all.filter(x => x.fav), feat = (fav.length ? fav : all).slice(0, 5), t = done('tulisan'), k = done('karya').slice(0, 3), ph = gallery(all).slice(0, 14), by = [...new Set(t.map(jenisOf).filter(Boolean))];
  const about = `<section class="card ink about">${obj('pena')}<div class="who">${ava()}<p><b>${esc(site('penulis') || site('nama'))}</b><small>${esc(site('peran'))}</small></p></div><p>${esc(site('dek'))}</p>${t.length ? `<a class="cta inv" href="#tulisan">Baca tulisan<i>${icon('arrow')}</i></a>` : ''}</section>`;
  const front = S.owner ? dash() : `<div class="front">${feat.length ? sliderHtml(feat.map(slideOf), { auto: true, key: 'home' }) : `<section class="card soon">${obj('halaman')}<h2>Belum ada tulisan yang dibuka untuk umum</h2><p>Begitu ada yang terbit, tulisannya muncul di sini.</p></section>`}${about}</div>`;
  return `${top(S.owner ? hello() : site('judul'), '', { big: true })}${S.owner ? `<nav class="pintas" aria-label="Pintasan">${R.pintas()}${P.pintas()}</nav>` : ''}${front}
    ${S.owner ? `<section class="part">${sec('Kalender rencana', 'rencana', 'Buka rencana')}<div class="calrow">${R.calendar()}<div class="calside">${R.brief()}${P.brief()}</div></div></section>` : ''}
    ${S.owner && feat.length ? `<section class="part">${sec(fav.length ? 'Pilihanmu' : 'Baru terbit')}${sliderHtml(feat.map(slideOf), { auto: true, key: 'home' })}</section>` : ''}
    ${t.length ? `<section class="part">${sec('Tulisan terbaru', 'tulisan', 'Semua tulisan')}${by.length > 1 ? `<div class="filters">${by.map(j => `<button class="chip" data-act="gojenis" data-t="${j}">${icon(BENTUK[j].i)}${BENTUK[j].n}</button>`).join('')}</div>` : ''}<div class="grid3">${t.slice(0, 6).map(story).join('')}</div></section>` : ''}
    ${ph.length ? `<section class="part">${sec('Galeri', 'galeri', 'Semua foto')}<div class="track strip">${ph.map(({ x, m }, i) => `<button data-act="light" data-from="home" data-i="${i}" aria-label="Buka ${esc(m.cap || titleOf(x))}" style="aspect-ratio:${Math.min(1.7, Math.max(.66, (m.w || 4) / (m.h || 3)))}"><div class="pic">${shot(m)}</div></button>`).join('')}</div></section>` : ''}
    ${k.length ? `<section class="part">${sec('Karya', 'karya', 'Semua karya')}<div class="works">${k.map(work).join('')}</div></section>` : ''}`;
}
const shot = m => `${m.thumb || kind(m.mime) === 'foto' ? `<img src="${blob(m.thumb || m.id)}" alt="${esc(m.cap || '')}" loading="lazy" draggable="false" data-seed="${esc(m.id)}">` : cover(m.id)}${kind(m.mime) === 'video' ? `<span class="badge">${icon('play')}Video</span>` : ''}`;
const work = x => { const o = info(x), m = (x.media || [])[0]; return item(x, `<a class="work" href="#baca-${esc(x.id)}">${face(x) ? pic(x) : `<div class="pic objpic" data-cover="${esc(x.id)}">${logo(jenisOf(x), 'xl')}</div>`}<div><span class="tag">${icon(o.i)}${o.n}</span><h3>${esc(titleOf(x))}</h3>${x.dek ? `<p>${esc(x.dek)}</p>` : ''}<div class="meta"><time>${day(x.date)}</time>${m ? `<span>${size(m.size)}</span>` : ''}</div></div></a>`); };

// ---------- daftar ----------
const tagsOf = (key, list) => { const tags = [...new Set(list.flatMap(x => x.tags || []))]; if (F[key].tag && !tags.includes(F[key].tag)) F[key].tag = ''; return tags.length ? `<select id="f-tag" data-k="${key}" aria-label="Topik"><option value="">Semua topik</option>${tags.map(t => `<option ${F[key].tag === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''; };
const tagged = (key, l) => F[key].tag ? l.filter(x => x.tags?.includes(F[key].tag)) : l;
const chip = (act, v, on, t) => `<button class="chip" data-act="${act}" data-t="${v}" aria-pressed="${on}">${t}</button>`;

function writings() {
  const f = F.tulisan, all = live().filter(x => x.type === 'tulisan' && (S.owner || x.status === 'terbit')); let l = tagged('tulisan', all);
  const n = { semua: l.length, draft: l.filter(x => x.status !== 'terbit').length, favorit: l.filter(x => x.fav).length }, cnt = {}; for (const x of l) cnt[jenisOf(x)] = (cnt[jenisOf(x)] || 0) + 1; if (f.jenis && !cnt[f.jenis]) f.jenis = '';
  if (f.show === 'draft') l = l.filter(x => x.status !== 'terbit'); if (f.show === 'favorit') l = l.filter(x => x.fav); if (f.jenis) l = l.filter(x => jenisOf(x) === f.jenis);
  if (f.sort === 'lama') l = [...l].reverse(); if (f.sort === 'panjang') l = [...l].sort((a, b) => wordsOf(b) - wordsOf(a)); if (f.sort === 'edit') l = [...l].sort((a, b) => b.updated - a.updated);
  return `${top('Tulisan', S.owner ? 'Semua yang kamu ketik di sini, lengkap dengan foto dan videonya.' : `Kumpulan tulisan ${esc(site('penulis') || site('nama'))}.`)}
    ${all.length ? `<div class="filters">${chip('fjenis', '', !f.jenis, 'Semua bentuk')}${Object.entries(BENTUK).filter(([j]) => cnt[j]).map(([j, o]) => chip('fjenis', j, f.jenis === j, `${icon(o.i)}${o.n}<small>${cnt[j]}</small>`)).join('')}</div>
    <div class="filters">${[['semua', 'Semua'], ['draft', 'Draft'], ['favorit', 'Favorit']].filter(([k]) => S.owner || (k === 'favorit' && n.favorit)).map(([k, t]) => chip('fshow', k, f.show === k, `${t}<small>${n[k]}</small>`)).join('')}<select id="f-sort" aria-label="Urutkan">${[['baru', 'Terbaru'], ['lama', 'Terlama'], ['edit', 'Terakhir diedit'], ['panjang', 'Terpanjang']].map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${tagsOf('tulisan', all)}</div>` : ''}
    ${l.length ? `<div class="rows">${l.map(x => item(x, `<a class="rowitem card" href="#${x.status === 'terbit' ? 'baca' : 'tulis'}-${esc(x.id)}"><div class="txt"><span class="tag">${icon(info(x).i)}${info(x).n}${x.status !== 'terbit' ? ', draft' : ''}</span><h2>${esc(titleOf(x))}</h2>${x.title || x.dek ? `<p${isPoem(x) ? ' class="pm"' : ''}>${esc((x.dek || textOf(x)).slice(0, 220))}</p>` : ''}${meta(x)}</div>${pic(x)}</a>`)).join('')}</div>`
      : all.length ? '<p class="none">Tidak ada tulisan yang cocok dengan saringan ini.</p>' : S.owner ? none('tulisan', 'Belum ada tulisan', 'Pilih bentuknya, lalu mulai ketik. Foto dan video bisa langsung dimasukkan ke dalamnya.', forms()) : none('tulisan', 'Belum ada tulisan', 'Tulisan yang sudah terbit akan muncul di sini.')}`;
}
const forms = () => `<div class="forms">${Object.entries(BENTUK).map(([j, o]) => `<button data-act="write" data-j="${j}"><span class="tile">${icon(o.i)}</span><span><b>${o.n}</b><small>${o.d}</small></span></button>`).join('')}</div>`;

// Galeri terisi sendiri dari foto dan video di dalam tulisan (dan album lama).
const gallery = l => l.filter(x => x.type !== 'karya').flatMap(x => mediaOf(x).map(m => ({ x, m })));
const gal = () => gallery(tagged('galeri', S.owner ? live() : done())).filter(s => !F.galeri.show || kind(s.m.mime) === F.galeri.show);
function photos() {
  const base = S.owner ? live() : done(), all = gallery(base), f = F.galeri, l = gal(), n = k => all.filter(s => kind(s.m.mime) === k).length;
  return `${top('Galeri', S.owner ? 'Foto dan video dari semua tulisanmu berkumpul di sini sendiri. Untuk menambah, masukkan fotonya saat menulis.' : 'Foto dan video dari semua tulisan.')}
    ${all.length ? `<div class="filters">${[['', 'Semua', all.length], ['foto', 'Foto', n('foto')], ['video', 'Video', n('video')]].map(([k, t, c]) => chip('gshow', k, f.show === k, `${t}<small>${c}</small>`)).join('')}${tagsOf('galeri', all.map(s => s.x))}</div>` : ''}
    ${l.length ? `<div class="wall">${l.map(({ x, m }, i) => `<button data-act="light" data-from="galeri" data-i="${i}" data-key="${esc(m.id)}" class="rv" aria-label="Buka ${esc(m.cap || titleOf(x))}"><div class="pic" style="aspect-ratio:${m.w || 4}/${m.h || 3}">${shot(m)}<span class="lbl">${icon(info(x).i)}<b>${esc(titleOf(x))}</b></span></div></button>`).join('')}</div>`
      : all.length ? '<p class="none">Belum ada yang cocok dengan saringan ini.</p>' : S.owner ? none('foto', 'Belum ada foto atau video', 'Saat menulis jurnal, puisi, atau bentuk lain, tekan Foto / video. Hasilnya tampil di dalam tulisan dan ikut masuk ke sini.', `<button class="cta" data-act="add">Tulis dengan foto<i>${icon('arrow')}</i></button>`) : none('foto', 'Belum ada foto', 'Foto dari tulisan yang terbit akan muncul di sini.')}`;
}

function works() {
  const all = S.owner ? live().filter(x => x.type === 'karya') : done('karya'), f = F.karya, base = tagged('karya', all), n = {}; for (const x of all) n[jenisOf(x)] = (n[jenisOf(x)] || 0) + 1; if (f.jenis && !n[f.jenis]) f.jenis = '';
  const l = f.jenis ? base.filter(x => jenisOf(x) === f.jenis) : base, cats = Object.entries(KARYA).filter(([j]) => S.owner || (n[j] && Object.keys(n).length > 1));
  return `${top('Karya', S.owner ? 'Tempat memajang hasil yang <b>sudah jadi</b> dalam bentuk berkas, seperti desain atau naskah PDF. Kalau masih mau diketik, pakai <a href="#tulisan">Tulisan</a>.' : `Desain, naskah, dan rekaman yang sudah selesai dari ${esc(site('penulis') || site('nama'))}.`, { act: S.owner ? `<button class="cta" data-act="upload">Unggah karya<i>${icon('up')}</i></button>` : '' })}
    ${cats.length ? `<div class="cats">${cats.map(([j, o]) => `<article class="card cat rv${f.jenis === j ? ' on' : ''}">${logo(j)}<h2>${o.n}</h2><p>${o.d}</p><div class="cf">${n[j] ? `<button class="chip" data-act="kjenis" data-t="${j}" aria-pressed="${f.jenis === j}" aria-label="Tampilkan ${n[j]} ${o.n}">${n[j]} karya</button>` : `<small>${o.f}</small>`}<button class="k dark own" data-act="upload" data-j="${j}" aria-label="Unggah ${o.n}">${icon('plus')}</button></div></article>`).join('')}</div>` : ''}
    ${all.length ? `<div class="sec"><h2>${f.jenis ? KARYA[f.jenis].n : 'Semua karya'}</h2>${tagsOf('karya', all)}</div><div class="works">${l.map(work).join('')}</div>` : S.owner ? `<button class="card landing rv" data-act="upload">${logo('unggah')}<span><b>Belum ada karya</b><small>Tarik berkasnya ke halaman ini, atau tekan untuk memilih.</small></span></button>` : none('karya', 'Belum ada karya', 'Karya yang sudah dibuka untuk umum akan muncul di sini.')}`;
}

function guide() {
  const G = [['menulis', 'Menulis', 'Tekan <b>Tulis</b>, pilih bentuknya: jurnal, puisi, sajak, cerpen, dan lainnya. Tampilan halamannya menyesuaikan. Tulisan tersimpan sendiri selagi kamu mengetik.', 'add', 'Mulai menulis'],
    ['foto', 'Foto dan video', 'Masukkan langsung di dalam tulisan. Tekan <b>Foto / video</b>, tarik berkasnya ke halaman, atau tempel. Beberapa foto berurutan otomatis dijejer rapi.', '', ''],
    ['galeri', 'Galeri', 'Kamu tidak perlu mengunggah ke sini. Semua foto dan video dari tulisanmu terkumpul sendiri, dan bisa dibuka layar penuh.', '#galeri', 'Buka galeri'],
    ['karya', 'Karya', 'Untuk hasil yang sudah jadi: desain, naskah PDF, video, atau audio. PDF bisa dibaca langsung tanpa diunduh.', '#karya', 'Buka karya'],
    ['rencana', 'Rencana', 'Jumlah tulisan, target bulanan, kalender editorial, dan catatan ide ada di satu halaman. Tekan tanggal di kalender untuk menjadwalkan.', '#rencana', 'Buka rencana'],
    ['buku', 'Perpustakaan', 'Catat buku yang sedang dan sudah dibaca, sampai halaman berapa, kutipannya, lalu resensinya. PDF bukunya bisa dibaca di situ juga.', '#pustaka', 'Buka perpustakaan'],
    ['privat', 'Privat atau publik', 'Semua tulisan privat dulu. Saat menerbitkan, kamu pilih: untuk kamu sendiri, atau untuk semua orang. Bisa diubah lagi kapan saja.', '', ''],
    ['sampah', 'Menghapus', 'Tekan ikon tempat sampah di draft, tulisan, atau karya. Isinya pindah ke <b>Sampah</b> dulu, jadi masih bisa dikembalikan.', '#sampah', 'Buka sampah'],
    ['cari', 'Cari dan cadangkan', 'Tekan <b>/</b> untuk mencari di semua isi. Di Pengaturan ada tombol untuk mengunduh seluruh koleksimu dalam satu ZIP.', 'site', 'Buka pengaturan'],
    ['aplikasi', 'Unduh aplikasi', 'Pasang Ruang Tulis di HP atau komputer. Ikonnya muncul seperti aplikasi lain dan terbuka di jendela sendiri.', 'app', 'Lihat caranya']];
  return `${top('Panduan', 'Sepuluh hal yang perlu kamu tahu. Cukup dibaca sekali.')}<div class="guide">${G.map(([g, t, p, a, l]) => `<article class="card rv">${logo(g)}<h2>${t}</h2><p>${p}</p>${!a ? '' : a[0] === '#' ? `<a class="line" href="${a}">${l}</a>` : `<button class="line" data-act="${a}">${l}</button>`}</article>`).join('')}</div>`;
}
function bin() {
  const l = S.items.filter(x => x.trash && x.type !== 'target').sort((a, b) => b.trash - a.trash);
  return `${top('Sampah', 'Isinya masih bisa dikembalikan sampai kamu hapus permanen.')}${l.length ? `<div class="rows">${l.map(x => `<div class="rowitem card"><div class="txt"><span class="tag">${icon(info(x).i)}${info(x).n}</span><h2>${esc(titleOf(x))}</h2><p>Dibuang ${day(x.trash)}</p><div class="tags"><button class="line" data-act="restore" data-id="${esc(x.id)}">Kembalikan</button><button class="line" data-act="destroy" data-id="${esc(x.id)}">Hapus permanen</button></div></div>${pic(x, { morph: false })}</div>`).join('')}</div>` : none('sampah', 'Sampahnya kosong', 'Tulisan dan karya yang kamu buang akan muncul di sini.')}`;
}

// ---------- baca ----------
const open1 = x => x.vis === 'publik' && x.status === 'terbit' && !x.trash;
function read(id) {
  const x = byId(id); if (!x || (x.trash && !S.owner)) return `${top('Halaman ini tidak ada')}${none('cari', 'Tidak ketemu', 'Mungkin sudah dihapus, atau masih privat.', '<a class="line" href="#beranda">Ke beranda</a>')}`;
  const att = (x.media || []).filter(m => ['foto', 'video'].includes(kind(m.mime))), docs = (x.media || []).filter(m => !att.includes(m)), same = done(x.type), i = same.findIndex(y => y.id === id), near = same.length > 1 && i >= 0 ? [...new Set([same[(i + 1) % same.length], same[(i - 1 + same.length) % same.length]])].filter(y => y.id !== id) : [];
  const o = info(x), body = html(x.ops, isPoem(x)), hero = x.cover || (!att.length && !docs.length && !mediaOf(x).length && !['puisi', 'sajak', 'surat', 'catatan'].includes(x.jenis)), who = esc(site('penulis') || site('nama'));
  return `<div class="bar"></div><header class="top edtop"><div class="tl"><button class="k" data-act="back" aria-label="Kembali">${icon('back')}</button></div><div class="tools">
    ${open1(x) ? `<button class="k" data-act="share" data-id="${esc(id)}" aria-label="Bagikan link">${icon('link')}</button>` : ''}<button class="k own" data-act="fav" data-id="${esc(id)}" aria-pressed="${!!x.fav}" aria-label="Favorit">${icon('heart')}</button>
    <button class="line own" data-act="vis" data-id="${esc(id)}" title="Ubah siapa yang bisa lihat">${icon(x.vis === 'publik' ? 'globe' : 'lock')}<span>${x.vis === 'publik' ? 'Publik' : 'Privat'}</span></button><button class="k own" data-act="trash" data-id="${esc(id)}" aria-label="Hapus" title="Hapus">${icon('trash')}</button><a class="cta own" href="#tulis-${esc(id)}"><span>Edit</span><i>${icon('pen')}</i></a></div></header>
  <article class="paper read" data-jenis="${jenisOf(x)}" data-type="${x.type}">${hero ? pic(x, { full: true }) : ''}
    <div class="arthead"><span class="tag">${icon(o.i)}${o.n}${x.status === 'terbit' ? '' : ', draft'}</span><h1>${esc(titleOf(x))}</h1>${x.dek ? `<p class="dek">${esc(x.dek)}</p>` : ''}<div class="by">${ava()}<p><b>${who}</b><span>${day(x.date)}${x.type === 'tulisan' ? ', ' + mins(x) : ''}</span></p></div></div>
    ${att.length ? sliderHtml(att.map((m, j) => `<div class="slide">${kind(m.mime) === 'video' ? `<video src="${blob(m.id)}" controls playsinline preload="metadata" ${m.thumb ? `poster="${blob(m.thumb)}"` : ''}></video>` : `<img src="${blob(m.id)}" alt="${esc(m.cap || '')}" data-act="light" data-from="item" data-i="${j}" data-seed="${esc(m.id)}">`}${m.cap ? `<p class="note">${esc(m.cap)}</p>` : ''}</div>`), { cls: 'show', key: 'i' + id }) : ''}
    ${docs.length ? `<div class="docs">${docs.map(m => kind(m.mime) === 'pdf' ? pdf.reader(m, esc) : embed.berkas(m) + (kind(m.mime) === 'teks' ? `<pre class="peek" data-peek="${esc(m.id)}">Memuat isi…</pre>` : '')).join('')}</div>` : ''}
    ${body ? `<div class="body" data-from="${att.length}">${body}</div>` : ''}
    ${x.tags?.length ? `<div class="tags end">${x.tags.map(t => `<a class="chip" href="#tulisan" data-act="tag" data-tag="${esc(t)}">${esc(t)}</a>`).join('')}</div>` : ''}</article>
  ${near.length ? `<nav class="next" aria-label="Berikutnya">${near.map(story).join('')}</nav>` : ''}`;
}
const grab = async id => { const r = await fetch(rawUrl(id)); if (!r.ok) throw r.status; return r; };
async function peeks() { for (const p of $$('[data-peek]')) try { const t = await (await grab(p.dataset.peek)).text(); p.textContent = t.slice(0, 20000) + (t.length > 20000 ? '\n…' : ''); } catch { p.textContent = 'Isinya belum bisa ditampilkan. Unduh berkasnya untuk membaca.'; } }
// Foto di dalam tulisan bisa dibuka layar penuh, PDF dibaca di tempat.
function dress() {
  const b = $('.body', view); if (b) $$('.ph img, .ph video', b).forEach((e, i) => { if (e.tagName === 'IMG') Object.assign(e.dataset, { act: 'light', from: 'item', i: +b.dataset.from + i }); });
  $$('.body .filecard', view).forEach(c => { const a = $('a[href^="/f/"]:not([download])', c); if (a) c.after(Object.assign(document.createElement('template'), { innerHTML: pdf.reader({ id: decodeURIComponent(a.pathname.slice(3)), name: $('b', c).textContent }, esc) }).content), c.remove(); });
  $$('[data-pdf]', view).forEach(pdf.mount);
}

// ---------- navigasi ----------
const parse = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'beranda', m = /^(baca|tulis|buku)-(.+)$/.exec(h); return m ? { p: m[1], id: m[2], h } : { p: h === 'foto' ? 'galeri' : ['tulisan', 'rencana', 'galeri', 'karya', 'pustaka', 'sampah', 'panduan'].includes(h) ? h : 'beranda', h }; };
let cur = null, sig = '', fresh = null, stack = [], pos = {};
history.scrollRestoration = 'manual';
const markup = r => ({ beranda: home, tulisan: writings, galeri: photos, karya: works, sampah: bin, panduan: guide, rencana: () => S.owner ? R.page() : gated('Rencana'), pustaka: () => S.owner ? P.page() : gated('Perpustakaan'), buku: () => S.owner ? P.detail(r.id) : gated('Perpustakaan'), baca: () => read(r.id), tulis: () => { const x = r.x; return x ? ed.editorHtml(x) : read(r.id); } })[r.p]();

function paint(r, enter) {
  if (S.phase !== 'ready') return waiting();
  if (r.p === 'tulis') r.x = S.owner ? byId(r.id) || (fresh?.id === r.id ? fresh : ed.blank('tulisan', { id: r.id })) : null;
  if (!enter && r.p === 'buku' && S.owner && P.patch(r.id)) return chrome();
  document.body.classList.toggle('writing', r.p === 'tulis' && !!r.x);
  pdf.close(); view.className = enter ? 'go' : ''; view.dataset.p = r.p; view.innerHTML = markup(r);
  const now = r.id && byId(r.id); document.title = (now ? titleOf(now) + ' | ' : r.p === 'beranda' ? '' : (r.p === 'pustaka' ? 'Perpustakaan' : r.p[0].toUpperCase() + r.p.slice(1)) + ' | ') + site('nama');
  $('#nav').querySelectorAll('a').forEach(mark); $('#tabs').querySelectorAll('a').forEach(mark);
  function mark(a) { const t = byId(r.id)?.type || 'tulisan', on = a.hash === '#' + (r.p === 'buku' ? 'pustaka' : r.p === 'baca' || r.p === 'tulis' ? t === 'foto' ? 'galeri' : t : r.p); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  sliders(view); chrome(); nav(); backdrop(r.p); peeks(); dress(); arrive(view, enter);
  if (r.p === 'tulis' && r.x) { ed.mount(r.x, { focus: enter && !r.x.updated && !r.x.title }); fresh = null; }
  if (S.owner) { if (r.p === 'rencana') R.mount(); if (r.p === 'pustaka') P.mount(); if (r.p === 'buku') P.wire(r.id); }
  quick(enter);
}
// Halaman fitur memakai logo halamannya sendiri di latar, halaman lain objek 3D.
const LATAR = { karya: 'frame', panduan: 'help', rencana: 'cal', pustaka: 'shelf', buku: 'book' };
function backdrop(p) {
  const l = LATAR[p], b = $('#bg'); b.classList.toggle('logos', !!l); if (!l || b.dataset.l === l) return;
  b.dataset.l = l; $$('.mk', b).forEach(e => { e.innerHTML = icon(l); });
}
function waiting() {
  view.innerHTML = `<p class="wait">${S.late ? 'Koleksi belum bisa dijangkau. Halaman ini terus mencoba.' : 'Membuka…'}</p>`;
}
// Kotak tulis di beranda: teks tersimpan di perangkat, foto menunggu dikirim.
function quick(enter) {
  const n = $('#q-text'); if (!n) return; const st = () => typed(n, BENTUK[C.jenis].ph);
  try { n.value = localStorage.getItem(ns('cepat')) || ''; } catch { /* penyimpanan lokal diblokir */ }
  n.oninput = () => { try { localStorage.setItem(ns('cepat'), n.value); } catch { /* abaikan */ } }; enter ? st() : n.placeholder = BENTUK[C.jenis].ph; qmedia();
  $$('[name=q-jenis]').forEach(r => r.onchange = () => { C.jenis = r.value; st(); }); $('#q-in').onchange = e => { attach([...e.target.files]); e.target.value = ''; };
}
const attach = files => { for (const f of files) { if (f.size > MAX) { toast(why({ code: 'too_large' })); continue; } C.files.push({ f, url: ['foto', 'video'].includes(kind(mimeOf(f))) ? URL.createObjectURL(f) : '' }); } qmedia(); };
const qmedia = () => { const b = $('#q-media'); if (b) b.innerHTML = C.files.map((x, i) => `<span>${kind(mimeOf(x.f)) === 'video' ? `<video src="${x.url}" muted preload="metadata"></video>` : `<img src="${x.url}" alt="">`}<button type="button" class="k dark" data-act="q-del" data-i="${i}" aria-label="Lepas ${esc(x.f.name)}">${icon('x')}</button></span>`).join(''); };
const split = t => { const [first, ...rest] = t.split('\n'), long = first.length > 90; return { title: long ? first.slice(0, 80).replace(/\s+\S*$/, '') + '…' : first, body: (long ? t : rest.join('\n')).trim() }; };
const seen = el => { const b = el.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
const coverEl = id => $$(`[data-cover="${CSS.escape(id)}"]`, view).find(seen);

function route() {
  const r = parse(); if (cur?.h === r.h) return;
  const from = cur, back = stack.length > 1 && stack[stack.length - 2] === r.h;
  if (from) pos[from.h] = scr().scrollTop;
  if (from?.p === 'tulis') ed.unmount();
  if (back) stack.pop(); else stack.push(r.h);
  cur = r; $$('dialog[open]').forEach(d => d.close());
  const swap = () => { paint(r, true); scr().scrollTop = back ? pos[r.h] || 0 : 0; sig = signature(); };
  root.dataset.dir = back ? 'back' : 'fwd';
  if (!from || !document.startViewTransition || calm() || document.hidden) swap();
  else {
    const hal = p => p === 'baca' || p === 'buku', id = hal(r.p) ? r.id : hal(from.p) ? from.id : null, a = id && coverEl(id); if (a) a.style.viewTransitionName = 'cover';
    const t = document.startViewTransition(() => { swap(); const b = id && coverEl(id); if (a && b) b.style.viewTransitionName = 'cover'; });
    t.ready.catch(() => {}); t.updateCallbackDone.catch(e => console.error(e));
    t.finished.finally(() => $$('[data-cover]', view).forEach(e => { e.style.viewTransitionName = ''; }));
  }
  if (from) view.focus({ preventScroll: true });
  if (r.p === 'tulis' && r.x && !r.x.updated) $('#e-title')?.focus();
}
const go = h => { if (location.hash === '#' + h) return; location.hash = h; };
const goBack = () => { if (stack.length > 1) go(stack[stack.length - 2]); else go('beranda'); };

function chrome() {
  document.body.classList.toggle('owner', S.owner && S.phase === 'ready'); document.body.classList.toggle('visitor', !S.owner && S.phase === 'ready');
  $$('[data-nama]').forEach(e => { e.textContent = site('nama'); }); $('#b-menu').innerHTML = ava();
  $('#me').innerHTML = S.phase !== 'ready' ? '' : S.owner ? `<button class="me" data-act="menu">${ava('big')}<b>${esc(site('penulis') || 'Lengkapi profil')}</b><small>${esc(site('peran'))}</small>${icon('chev')}</button>` : `<div class="me">${ava('big')}<b>${esc(site('penulis') || site('nama'))}</b><small>${esc(site('peran'))}</small>${S.me ? '<a class="line" href="/">Ke ruangku</a>' : `<button class="line" data-act="login" id="b-login">${S.google ? 'Masuk / daftar' : 'Masuk'}</button>`}</div>`;
}
const menu = () => open('#d-menu', `${hd('Menu')}<div class="bd menu">${[...(S.owner ? [['#rencana', 'cal', 'Rencana'], ['#pustaka', 'shelf', 'Perpustakaan'], ['site', 'gear', 'Profil dan pengaturan'], ['#panduan', 'help', 'Panduan'], ['#sampah', 'trash', 'Sampah'], ['backup', 'zip', 'Unduh cadangan']] : []), ...(aplikasi.terpasang() ? [] : [['app', 'app', 'Unduh aplikasi']]), ['theme', root.dataset.theme === 'dark' ? 'sun' : 'moon', root.dataset.theme === 'dark' ? 'Mode terang' : 'Mode gelap'], S.owner ? ['out', 'out', 'Keluar'] : S.me ? ['/', 'home', 'Ke ruangku'] : ['login', 'lock', S.google ? 'Masuk atau buat akun' : 'Masuk sebagai pemilik']].map(([a, i, t]) => /^[#/]/.test(a) ? `<a class="mi" href="${a}">${icon(i)}${t}</a>` : `<button class="mi" data-act="${a}">${icon(i)}${t}</button>`).join('')}</div>`);
function theme(btn) {
  const d = root.dataset.theme !== 'dark'; try { localStorage.setItem('rk:tema', d ? 'gelap' : 'terang'); } catch { /* abaikan */ }
  sweep(btn, () => { root.dataset.theme = d ? 'dark' : 'light'; tint(); $$('#b-theme').forEach(b => { b.innerHTML = icon(d ? 'sun' : 'moon'); b.classList.add('spun'); }); });
}
const tint = () => { $('meta[name=theme-color]').content = root.dataset.theme === 'dark' ? '#101011' : '#ececee'; };
const signature = () => JSON.stringify([S.phase, S.late, S.owner, S.me, S.setup, S.site, S.items.map(x => [x.id, x.updated, x.vis])]);
let waitBlur = false, rescued = false, asked = false;
function refresh() {
  if (S.phase === 'ready' && !rescued && S.owner) { rescued = true; setTimeout(ed.rescue, 1500); }
  if (S.phase === 'ready' && S.setup && !asked) { asked = true; setTimeout(gate); }
  const s = signature(); if (s === sig) return;
  if (!cur) return;
  if (cur.p === 'tulis' && cur.x) { chrome(); return; }
  if (view.contains(document.activeElement) && document.activeElement.matches('input,textarea,select')) { if (!waitBlur) { waitBlur = true; document.activeElement.addEventListener('blur', () => { waitBlur = false; setTimeout(refresh, 60); }, { once: true }); } return; }
  const first = !sig || JSON.parse(sig)[0] !== 'ready'; sig = s; first ? paint(cur, true) : again();
}

// ---------- menulis ----------
const write = (more = {}, files = []) => { fresh = ed.blank('tulisan', { id: newId(), jenis: 'jurnal', ...more }); ed.later(files); $$('dialog[open]').forEach(d => d.close()); go('tulis-' + fresh.id); };
const picker = () => open('#d-add', `${hd('Mau nulis apa?')}<div class="bd">${forms()}<div class="more2"><label class="opt pick"><span class="k dark">${icon('file')}</span><span><b>Lanjutkan dari dokumen</b><small>Word, Markdown, atau teks jadi tulisan yang bisa diedit</small></span><input type="file" id="a-doc" accept=".docx,.md,.txt" multiple></label><button class="opt" data-act="upload"><span class="k dark">${icon('frame')}</span><span><b>Unggah karya jadi</b><small>Desain, naskah PDF, video, atau audio</small></span></button></div></div>`);
async function docs(files) {
  $$('dialog[open]').forEach(d => d.close()); const made = []; let bad = 0;
  for (const f of files) { toast(`Membuka ${f.name}…`); try { if (!isDoc(f)) throw { code: 'not_doc' }; const it = ed.blank('tulisan', { id: newId(), jenis: 'artikel', updated: Date.now(), ...await ed.importDoc(f) }); await put(it); made.push(it.id); } catch (e) { bad++; toast(why(e)); } }
  if (made.length) { if (!bad) toast(made.length > 1 ? `${made.length} dokumen jadi draft` : 'Dokumennya siap diedit'); go(made.length === 1 ? 'tulis-' + made[0] : 'tulisan'); }
}
// Berkas yang dilepas atau ditempel di mana saja: foto dan video jadi tulisan, sisanya jadi karya.
const isShot = f => ['foto', 'video'].includes(kind(mimeOf(f)));
function sortOut(files) {
  if (!files.length) return; if (cur.p === 'karya') return composer(files);
  if (files.every(isShot)) { if (cur.p === 'beranda' && $('#q-media')) { attach(files); $('#quick').scrollIntoView({ block: 'nearest' }); return; } return write({}, files); }
  files.every(isDoc) ? docs(files) : composer(files);
}

// ---------- unggah karya ----------
const U = { files: [], jenis: '', auto: true, busy: false };
function composer(files = [], jenis = '') {
  $$('dialog[open]').forEach(d => d.close()); Object.assign(U, { files: [], jenis: jenis || F.karya.jenis || 'desain', auto: !jenis, busy: false });
  open('#d-up', `${hd('Unggah karya')}<div class="bd"><p class="hint">Karya adalah hasil yang sudah jadi. Pilih jenisnya, lalu masukkan berkasnya.</p><div class="kpick" id="u-kind"></div>
    <label class="dropbox"><span class="k dark">${icon('up')}</span><b>Pilih atau tarik berkas ke sini</b><span id="u-hint"></span><input type="file" id="u-in" multiple></label><div id="u-list"></div><div id="u-form" hidden></div></div>`);
  $('#u-in').onchange = e => { add([...e.target.files]); e.target.value = ''; }; kinds(); add(files);
}
function kinds() {
  $('#u-kind').innerHTML = Object.entries(KARYA).map(([j, o]) => `<label><input type="radio" name="u-kind" value="${j}" ${U.jenis === j ? 'checked' : ''}><span>${logo(j)}${o.n}</span></label>`).join(''); logos($('#u-kind'));
  const o = KARYA[U.jenis]; $('#u-hint').textContent = `${o.f}. Maksimal 100 MB per berkas.`; o.a ? $('#u-in').accept = o.a : $('#u-in').removeAttribute('accept');
  $$('[name=u-kind]').forEach(r => r.onchange = () => { U.jenis = r.value; U.auto = false; kinds(); $(`[name=u-kind][value=${U.jenis}]`).focus(); });
}
function add(files) {
  for (const f of files) U.files.push({ f, cap: '', url: f.type.startsWith('image/') ? URL.createObjectURL(f) : '', st: f.size > MAX ? why({ code: 'too_large' }) : f.size ? '' : why({ code: 'empty_file' }) });
  const g = U.files.find(x => !x.st); if (files.length && g && U.auto) { U.jenis = guess(mimeOf(g.f), g.f.name); kinds(); }
  form();
}
function form() {
  const keep = { t: $('#u-title')?.value || '', d: $('#u-dek')?.value || '', g: $('#u-tags')?.value || '', v: $('[name=u-vis]:checked')?.value || 'privat' }, ok = U.files.filter(x => !x.st);
  $('#u-list').innerHTML = U.files.length ? `<div class="media">${U.files.map((x, i) => `<div class="mitem"><div class="pic">${x.url ? `<img src="${x.url}" alt="">` : `<span class="ftype">${esc(x.f.name.split('.').pop().slice(0, 5))}</span>`}<button class="k" data-act="u-del" data-i="${i}" aria-label="Lepas ${esc(x.f.name)}">${icon('x')}</button></div>${x.st ? `<p class="err">${esc(x.st)}</p>` : `<small>${esc(x.f.name.slice(0, 40))}, ${size(x.f.size)}</small>`}</div>`).join('')}</div>` : '';
  const F0 = $('#u-form'); F0.hidden = !ok.length; if (!ok.length) { F0.innerHTML = ''; return; }
  F0.innerHTML = `<label class="f">Nama karya<input id="u-title" value="${esc(keep.t)}" placeholder="${esc(ok[0].f.name.replace(/\.[^.]+$/, '').slice(0, 60))}" maxlength="200" autocomplete="off"></label><label class="f">Cerita di baliknya<textarea id="u-dek" placeholder="Boleh dikosongkan" maxlength="1200">${esc(keep.d)}</textarea></label>
    <label class="f">Topik<input id="u-tags" value="${esc(keep.g)}" placeholder="poster, kumpulan puisi" list="taglist" autocomplete="off"><small>Pisahkan dengan koma.</small></label>
    <div class="f">Siapa yang bisa lihat<div class="seg">${[['privat', 'Hanya kamu', 'lock'], ['publik', 'Siapa pun', 'globe']].map(([v, l, i]) => `<label><input type="radio" name="u-vis" value="${v}" ${keep.v === v ? 'checked' : ''}><span>${icon(i)}${l}</span></label>`).join('')}</div></div>
    <div class="ft"><p id="u-st" role="status" class="hint"></p><button class="cta" data-act="u-go">Pajang karya<i>${icon('arrow')}</i></button></div>`;
}
async function send() {
  if (U.busy) return; U.busy = true; const btn = $('[data-act=u-go]'), say = t => { const e = $('#u-st'); if (e) e.textContent = t; }; btn.disabled = true;
  const list = U.files.filter(x => !x.st), title = $('#u-title').value.trim() || list[0].f.name.replace(/\.[^.]+$/, ''), dek = $('#u-dek').value.trim(), vis = $('[name=u-vis]:checked').value, tags = [...new Set($('#u-tags').value.split(',').map(s => s.trim().slice(0, 30)).filter(Boolean))].slice(0, 12); let bad = 0;
  for (const [i, x] of list.entries()) {
    const step = p => say(`Berkas ${i + 1} dari ${list.length}, ${Math.round(p * 100)}%`); step(0);
    try { x.m ??= await upload(x.f, { step }); } catch (e) { bad++; x.st = why(e); }
  }
  U.busy = false; if (bad) { form(); toast(`${bad} berkas gagal diunggah. Lepas atau coba lagi.`); U.files.forEach(x => { if (x.st && x.f.size <= MAX && x.f.size) x.st = ''; }); form(); return; }
  try { say('Menyimpan…'); const it = ed.blank('karya', { id: newId(), jenis: U.jenis, title, dek, tags, vis, status: 'terbit', first: Date.now(), updated: Date.now(), media: list.map(x => x.m) }); await put(it); $('#d-up').close(); toast('Karya sudah dipajang'); go('baca-' + it.id); }
  catch (e) { say(''); toast(why(e)); btn.disabled = false; }
}

// ---------- galeri layar penuh ----------
function light(from, i) {
  const l = from === 'item' ? mediaOf(byId(cur.id)).map(m => ({ x: byId(cur.id), m })) : from === 'home' ? gallery(done()).slice(0, 14) : gal();
  const d = open('#d-light', `<div class="slider" data-slider="" style="position:static;background:none;min-height:0;height:100%"><div class="lt"><p class="count" id="l-n"></p><button class="k" data-act="l-save" aria-label="Unduh">${icon('down')}</button><button class="k" data-act="close" aria-label="Tutup">${icon('x')}</button></div>
    <div class="track" tabindex="0" style="position:static">${l.map(({ m }, j) => `<div class="slide">${kind(m.mime) === 'video' ? `<video src="${blob(m.id)}" controls playsinline preload="none" ${m.thumb ? `poster="${blob(m.thumb)}"` : ''}></video>` : `<img src="${blob(m.id)}" alt="${esc(m.cap || '')}" ${Math.abs(j - i) > 1 ? 'loading="lazy"' : ''}>`}</div>`).join('')}</div>
    ${l.length > 1 ? `<button class="k side-b" style="left:14px" data-go="-" aria-label="Sebelumnya">${icon('left')}</button><button class="k side-b" style="right:14px" data-go="+" aria-label="Berikutnya">${icon('right')}</button>` : ''}<div class="lb"><p id="l-t"></p><a class="line" id="l-a" ${from === 'item' ? 'hidden' : ''}>Buka tulisannya</a></div></div>`);
  sliders(d); const tr = $('.track', d), s = $('.slider', d); tr.scrollTo({ left: i * tr.clientWidth, behavior: 'instant' });
  const label = () => { const n = Math.min(l.length - 1, Math.round(tr.scrollLeft / (tr.clientWidth || 1))), c = l[n]; $('#l-n').textContent = `${n + 1} dari ${l.length}`; $('#l-t').textContent = c.m.cap || titleOf(c.x); $('#l-a').href = '#baca-' + c.x.id; d.m = c.m; };
  tr.addEventListener('scroll', label, { passive: true }); label(); tr.focus({ preventScroll: true });
  $('#l-a').onclick = () => d.close(); d.addEventListener('close', () => { d.innerHTML = ''; }, { once: true }); void s;
}

// ---------- cari ----------
function search() {
  open('#d-search', `${hd('Cari')}<div class="bd"><input id="s-in" type="search" placeholder="Judul, isi, topik, atau buku" aria-label="Kata kunci" autocomplete="off"><div class="hits" id="s-hits"></div></div>`);
  const inp = $('#s-in'), box = $('#s-hits'), pool = [...live().filter(x => S.owner || x.status === 'terbit'), ...(S.owner ? [...P.books(), ...R.ideas()] : [])], buku = x => x.buku ? [x.buku.penulis, x.buku.kategori, x.buku.ulasan, ...x.buku.kutip.map(k => k.isi)].join(' ') : '';
  const hl = (t, q) => { const i = t.toLowerCase().indexOf(q[0]); if (i < 0) return esc(t.slice(0, 110)); const a = Math.max(0, i - 40); return (a ? '…' : '') + esc(t.slice(a, i)) + `<mark>${esc(t.slice(i, i + q[0].length))}</mark>` + esc(t.slice(i + q[0].length, i + 90)); };
  const run = () => {
    const q = inp.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const r = pool.map(x => { const t = titleOf(x).toLowerCase(), all = [t, x.dek, (x.tags || []).join(' '), textOf(x), buku(x), info(x).n, (x.media || []).map(m => m.name + ' ' + (m.cap || '')).join(' ')].join(' ').toLowerCase(); return { x, s: q.every(w => all.includes(w)) ? 1 + q.filter(w => t.includes(w)).length * 5 : 0 }; }).filter(o => o.s).sort((a, b) => b.s - a.s).slice(0, 30);
    box.innerHTML = r.length ? r.map(({ x }) => `<a href="${x.type === 'buku' ? '#buku-' + esc(x.id) : R.href(x)}">${pic(x, { morph: false, tiny: true })}<div><b>${esc(titleOf(x))}</b><p>${q.length ? hl([x.dek, textOf(x), buku(x)].filter(Boolean).join(' ') || (x.tags || []).join(', ') || info(x).n, q) : `${info(x).n}, ${day(x.date)}`}</p></div></a>`).join('') : `<p class="none" style="padding:18px 0">${pool.length ? 'Tidak ketemu. Coba kata lain.' : 'Belum ada yang bisa dicari.'}</p>`;
  };
  inp.oninput = run; run(); inp.focus();
  inp.onkeydown = e => { if (e.key === 'Enter') $('a', box)?.click(); };
  box.onclick = e => { if (e.target.closest('a')) $('#d-search').close(); };
}

// ---------- kelola & cadangan ----------
function manage() {
  const u = S.use; let foto = S.site.foto || null;
  open('#d-site', `${hd('Pengaturan')}<form class="bd" id="site-f"><h3>Profil penulis</h3><div class="prof"><label class="pick" title="Ganti foto"><span id="p-ava"></span><input type="file" id="p-foto" accept="image/*" aria-label="Foto profil"></label><div><label class="f">Nama penulis<input id="p-penulis" value="${esc(site('penulis'))}" maxlength="40" placeholder="Nama atau nama pena" autocomplete="off"></label><label class="f">Sebutan<input id="p-peran" value="${esc(site('peran'))}" maxlength="40" autocomplete="off"></label></div></div>
    <h3>Halaman depan untuk pengunjung</h3><label class="f">Nama situs<input id="p-nama" value="${esc(site('nama'))}" maxlength="40"></label><label class="f">Judul besar<input id="p-judul" value="${esc(site('judul'))}" maxlength="90"></label><label class="f">Tentang kamu<textarea id="p-dek" maxlength="240">${esc(site('dek'))}</textarea></label>
    <div class="ft"><button class="cta">Simpan<i>${icon('check')}</i></button></div>${u ? `<h3>Penyimpanan</h3><div class="f">Berkas<div class="meter"><i style="width:${Math.min(100, u.bytes / u.maxBytes * 100)}%"></i></div><small>Sekitar ${u.bytes ? size(u.bytes) : '0 KB'} terpakai dari ${u.maxBytes >= 1e9 ? '1 GB' : Math.round(u.maxBytes / 1e6) + ' MB'}, ${u.files} berkas.</small></div><div class="f">Kuota simpan 30 hari terakhir<div class="meter"><i style="width:${Math.min(100, u.ops / u.maxOps * 100)}%"></i></div><small>${nf(u.ops)} dari ${nf(u.maxOps)} kali. Pengiriman ditahan sebelum mentok, supaya akses ke penyimpanan tidak dikunci Vercel.${S.admin && S.google ? ' Jatah kamu berkurang kalau akun lain sedang aktif.' : ''}</small></div>` : ''}
    <h3>Akun</h3><div class="ft start"><button type="button" class="line" data-act="backup">${icon('zip')}Unduh cadangan</button><button type="button" class="line web" data-act="app">${icon('app')}Unduh aplikasi</button>${S.sandi ? `<button type="button" class="line" data-act="newpass">${icon('lock')}Ganti kata sandi</button>` : ''}<button type="button" class="line" data-act="out">${icon('out')}Keluar</button>${S.google ? `<button type="button" class="line" data-act="mypage">${icon('link')}Salin link halamanku</button>` : ''}${S.admin && S.google ? `<button type="button" class="line" data-act="akun">${icon('lock')}Kelola akun</button>` : ''}${S.uid ? `<button type="button" class="line" data-act="tutup">${icon('trash')}Hapus akun</button>` : ''}</div></form>`);
  const face = () => { $('#p-ava').innerHTML = foto ? `<img class="face big" src="${blob(foto.thumb || foto.id)}" alt="">` : `<span class="face big">${icon('image')}</span>`; }; face();
  $('#p-foto').onchange = async e => { const f = e.target.files[0]; if (!f) return; toast('Mengunggah foto profil…'); try { foto = await upload(f, { strict: true }); face(); toast('Foto siap. Tekan Simpan.'); } catch (x) { toast(why(x)); } };
  $('#site-f').onsubmit = async e => { e.preventDefault(); const g = k => $('#p-' + k).value.trim(), v = { nama: g('nama'), judul: g('judul'), dek: g('dek'), penulis: g('penulis'), peran: g('peran'), ...(foto ? { foto } : {}) }; $('#d-site').close(); try { await putSite(v); toast('Profil diperbarui'); } catch (x) { toast(why(x)); } };
}
let packing = false;
async function backup() {
  if (packing) return;
  packing = true; toast('Menyiapkan cadangan…');
  try {
    await lib(LIB.zip); const z = new window.JSZip(), done = {}, slug = x => (titleOf(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'item') + '-' + x.id.slice(-4); let miss = 0;
    const EX = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
    const path = m => { const e = EX[m.mime] || (m.name || '').split('.').pop() || 'webp'; return done[m.id] ??= `berkas/${(m.name || 'gambar').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40)}-${m.id.slice(0, 6)}.${e}`; };
    for (const x of S.items) if (x.type !== 'target') z.file(`${x.type}/${slug(x)}.md`, markdown(x, m => '../' + path(m)));
    for (const x of S.items) if (x.cover) path(x.cover);
    for (const [id, p] of Object.entries(done)) try { z.file(p, await (await grab(id)).blob()); } catch { miss++; }
    z.file('data.json', JSON.stringify({ situs: S.site, item: S.items }, null, 1));
    const url = URL.createObjectURL(await z.generateAsync({ type: 'blob' })); give(url, `cadangan-${dkey(Date.now())}.zip`); setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(miss ? `Cadangan jadi, ${miss} berkas tidak ikut` : 'Cadangan tersimpan');
  } catch { toast('Cadangan belum jadi. Coba lagi.'); } finally { packing = false; }
}
function give(href, download) { const a = Object.assign(document.createElement('a'), { href, download }); document.body.append(a); a.click(); a.remove(); }
const saveFile = (id, name) => give(rawUrl(id, name), name);

// ---------- masuk ----------
let code = '', salah = '';
const MASUK = { penuh: 'Pendaftaran akun baru lagi penuh. Coba lagi lain waktu.', blokir: 'Akun ini sedang dinonaktifkan oleh pemilik situs.', batal: 'Login Google-nya belum selesai. Coba sekali lagi.', gagal: 'Google atau servernya belum menjawab. Coba lagi sebentar.' };
function gate(sandi) {
  if (S.google && sandi !== true) {
    open('#d-in', `${hd('Masuk atau buat akun')}<div class="bd"><p>Cukup pakai akun Google. Kalau baru pertama kali, ruang tulismu langsung dibuatkan dan isinya privat sampai kamu menerbitkannya.</p><p class="err" id="in-err" role="alert">${salah}</p><button class="gbtn" data-act="google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.27-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Masuk dengan Google</span></button>${S.sandi ? '<button class="line" data-act="sandi">Pakai kata sandi lama</button>' : ''}<small><a href="/privasi.html" target="_blank">Data apa yang disimpan</a></small></div>`);
    salah = ''; return $('.gbtn').focus();
  }
  const first = S.setup, d = open('#d-in', `<form method="post">${hd(first ? 'Buat kata sandi kamu' : 'Masuk')}<div class="bd"><p>${first ? 'Situs ini cuma punya satu pemilik. Kata sandi ini dipakai buat masuk dari HP atau laptop mana pun.' : 'Khusus pemilik situs ini.'}</p><input type="text" name="username" value="pemilik" autocomplete="username" hidden>
    ${first ? `<label class="f">Kode pemilik<input id="in-code" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>` : ''}<label class="f">Kata sandi<input id="in-pw" type="password" autocomplete="${first ? 'new-password' : 'current-password'}" ${first ? 'minlength="10"' : ''} maxlength="200" required>${first ? '<small>Minimal 10 karakter. Simpan baik-baik, ya.</small>' : ''}</label>${first ? '<label class="f">Ulangi kata sandi<input id="in-pw2" type="password" autocomplete="new-password" maxlength="200" required></label>' : ''}
    <p class="err" id="in-err" role="alert"></p><div class="ft"><button class="solid">${first ? 'Simpan dan masuk' : 'Masuk'}</button></div></div></form>`), f = $('form', d);
  (first && !code ? $('#in-code') : $('#in-pw')).focus();
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('.solid', f), pw = $('#in-pw').value, bad = t => { $('#in-err').textContent = t; }; bad('');
    if (first && pw !== $('#in-pw2').value) return bad('Dua kata sandinya belum sama.');
    b.disabled = true;
    try { await (first ? setup($('#in-code').value, pw) : login(pw)); code = ''; d.close(); toast(S.owner ? 'Kamu sudah masuk' : 'Belum berhasil masuk. Coba lagi.'); if (S.owner) ed.rescue(); if (ed.editing()) ed.flush(); }
    catch (x) { if (['already', 'no_owner', 'use_google'].includes(x.code)) { await sync(true); d.close(); gate(); $('#in-err').textContent = why(x); } else { bad(x.code === 'server' ? 'Servernya belum menjawab. Coba lagi.' : why(x)); $('#in-pw').select(); } } finally { b.disabled = false; }
  };
}
function changePass() {
  $('#d-site').close(); const d = open('#d-in', `<form method="post">${hd('Ganti kata sandi')}<div class="bd"><p>Perangkat lain otomatis keluar setelah ini.</p><input type="text" name="username" value="pemilik" autocomplete="username" hidden><label class="f">Kata sandi sekarang<input id="in-old" type="password" autocomplete="current-password" maxlength="200" required></label><label class="f">Kata sandi baru<input id="in-pw" type="password" autocomplete="new-password" minlength="10" maxlength="200" required><small>Minimal 10 karakter.</small></label><p class="err" id="in-err" role="alert"></p><div class="ft"><button class="solid">Ganti</button></div></div></form>`), f = $('form', d);
  $('#in-old').focus(); f.onsubmit = async e => { e.preventDefault(); const b = $('.solid', f); b.disabled = true; try { await newPassword($('#in-old').value, $('#in-pw').value); d.close(); toast('Kata sandi diganti'); } catch (x) { $('#in-err').textContent = x.code === 'server' ? 'Servernya belum menjawab. Coba lagi.' : why(x); } finally { b.disabled = false; } };
}
S.onLogin = () => { if (!$('#d-in').open) { toast(why({ code: 'login' })); gate(); } };
S.onFork = () => toast('Item ini juga diubah di perangkat lain. Versi satunya disimpan sebagai draft terpisah.');
async function share(id) {
  const p = S.space || S.uid, url = `${location.origin}/${p ? '?p=' + p : ''}#baca-${id}`; if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: titleOf(byId(id)), url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); toast('Link tersalin'); } catch { ask({ title: 'Link item ini', field: 'Salin alamat ini', value: url, ok: 'Selesai' }); }
}
const change = async (id, f, msg) => { const x = byId(id); if (!x) return; try { await put({ ...structuredClone(x), ...f(x), updated: Date.now() }); if (msg) toast(msg); return true; } catch (e) { toast(why(e)); } };

// ---------- aksi ----------
const thrown = id => toast('Dipindah ke Sampah', 'Urungkan', () => change(id, () => ({ trash: 0 }), 'Dikembalikan'));
const again = () => shift(view, () => paint(cur));
// Halaman yang cuma untuk pemilik.
// Daftar akun yang mendaftar. Isi ruang mereka tidak ditampilkan di sini.
async function members() {
  $('#d-site').close(); try {
    const { list, max } = await accounts();
    open('#d-form', `${hd('Kelola akun')}<div class="bd"><p class="hint">${list.length} dari ${max} akun. Akun yang diblokir tidak bisa masuk dan halaman publiknya ditutup, tapi isinya tidak dihapus.</p>${list.length ? `<ul class="akun">${list.map(x => `<li><span><b>${esc(x.name || x.email)}</b><small>${esc(x.email)}, sejak ${day(x.at)}</small></span>${x.off ? '' : `<a class="k" href="/?p=${esc(x.uid)}" target="_blank" aria-label="Buka halaman publiknya">${icon('arrow')}</a>`}<button class="line" data-act="blokir" data-id="${esc(x.uid)}" data-off="${x.off ? 0 : 1}">${x.off ? 'Buka blokir' : 'Blokir'}</button></li>`).join('')}</ul>` : '<p>Belum ada yang mendaftar.</p>'}</div>`);
  } catch (x) { toast(why(x)); }
}
const gated = t => `${top(t)}${none('privat', 'Halaman ini privat', 'Masuk dulu untuk membukanya.', '<button class="cta" data-act="login">Masuk<i>' + icon('arrow') + '</i></button>')}`;
const bantu = { view, top, none, sec, chip, item, del, nf, live, byId, change, again, go, split, cur: () => cur }, R = rencana(bantu), P = pustaka(bantu);
const A = {
  login: () => { $('#d-menu').close(); gate(); }, sandi: () => gate(true),
  google: b => { b.disabled = true; try { if (!S.space) sessionStorage.setItem('rk:balik', location.hash); } catch { /* kembali ke beranda saja */ } location.href = '/api/google'; }, newpass: changePass, akun: members,
  mypage: async () => { const url = location.origin + '/' + (S.uid ? '?p=' + S.uid : ''); try { await navigator.clipboard.writeText(url); toast('Link halamanmu disalin'); } catch { toast(url); } },
  tutup: async () => { $('#d-site').close(); if (!await ask({ title: 'Hapus akun?', text: 'Semua tulisan, foto, dan bukumu di sini terhapus permanen dan tidak bisa dikembalikan. Unduh cadangan dulu kalau masih perlu.', ok: 'Hapus akun' })) return; try { await closeAccount(); location.href = '/'; } catch (x) { toast(why(x)); } },
  blokir: async b => { b.disabled = true; try { await block(b.dataset.id, b.dataset.off === '1'); await members(); } catch (x) { toast(why(x)); b.disabled = false; } }, share: b => share(b.dataset.id), out: async () => { $('#d-menu').close(); $('#d-site').close(); if (await ask({ title: 'Keluar?', text: S.google ? 'Buat masuk lagi, tinggal pilih akun Google kamu.' : 'Kamu perlu kata sandi buat masuk lagi di perangkat ini.', ok: 'Keluar' })) try { await logout(); go('beranda'); toast('Kamu sudah keluar'); } catch (x) { toast(why(x)); } },
  write: b => write({ jenis: b.dataset.j || 'jurnal' }), idea: b => write({ title: idea(+b.dataset.n + 1) }), search: () => { $('#d-menu').close(); search(); }, site: () => { $('#d-menu').close(); manage(); }, backup, menu, theme: b => { theme(b); if (b.closest('#d-menu')) $('#d-menu').close(); },
  upload: b => composer([], b.dataset.j || ''), add: picker,
  ideafill: () => { const n = $('#q-text'); C.idea = (C.idea ?? -1) + 1; n.value = idea(C.idea) + '\n'; n.dispatchEvent(new Event('input')); n.focus(); },
  'q-del': b => { const [x] = C.files.splice(+b.dataset.i, 1); URL.revokeObjectURL(x.url); qmedia(); },
  hold: b => { const s = b.closest('.slider'), p = s.classList.toggle('paused'); b.innerHTML = icon(p ? 'play' : 'pause'); b.setAttribute('aria-label', p ? 'Putar slider' : 'Jeda slider'); },
  light: b => light(b.dataset.from, +b.dataset.i), 'l-save': () => { const m = $('#d-light').m; saveFile(m.id, m.name.replace(/\.[^.]+$/, '') + '.' + ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[m.mime] || m.name.split('.').pop())); },
  back: goBack,
  tag: b => { const t = b.dataset.tag, n = k => done(k).filter(x => x.tags?.includes(t)).length, k = n('karya') > n('tulisan') ? 'karya' : 'tulisan'; F[k].tag = t; F[k].jenis = ''; F.tulisan.show = 'semua'; return k; },
  fjenis: b => { F.tulisan.jenis = b.dataset.t; again(); }, fshow: b => { F.tulisan.show = b.dataset.t; again(); }, gshow: b => { F.galeri.show = b.dataset.t; again(); }, kjenis: b => { F.karya.jenis = F.karya.jenis === b.dataset.t ? '' : b.dataset.t; again(); },
  gojenis: b => { F.tulisan.jenis = b.dataset.t; F.tulisan.show = 'semua'; go('tulisan'); },
  fav: async b => { const was = byId(b.dataset.id).fav; if (await change(b.dataset.id, x => ({ fav: !x.fav }), was ? 'Dilepas dari favorit' : 'Masuk favorit, tampil di slider beranda')) pop($('[data-act=fav] .i', view)); },
  vis: async b => { const x = byId(b.dataset.id), pub = x.vis === 'publik'; if (await ask({ title: pub ? 'Jadikan privat?' : 'Jadikan publik?', text: pub ? 'Cuma kamu yang bisa melihat ini.' : 'Siapa pun yang membuka situs ini bisa membacanya. Item lain tetap privat.', ok: pub ? 'Jadikan privat' : 'Jadikan publik' })) change(x.id, () => ({ vis: pub ? 'privat' : 'publik' }), pub ? 'Sekarang privat' : 'Sekarang publik'); },
  trash: async b => { const id = b.dataset.id; if (await change(id, () => ({ trash: Date.now() }))) { goBack(); thrown(id); } },
  // Hapus dari daftar: tetap di halaman yang sama, dan bisa diurungkan.
  toss: async b => {
    const id = b.dataset.id, box = b.closest('.item,li'); if (box.classList.contains('going')) return; box.classList.add('going');
    if (await change(id, () => ({ trash: Date.now() }))) thrown(id); else box.classList.remove('going');
  },
  'ed-trash': async b => {
    b.disabled = true; const id = cur.id, r = await ed.toss(); if (r === false) { b.disabled = false; return toast('Belum berhasil dihapus. Coba lagi.'); }
    stack = stack.filter(h => h !== 'baca-' + id); goBack(); r ? thrown(id) : toast('Tulisan kosongnya dibuang');
  },
  restore: b => change(b.dataset.id, () => ({ trash: 0 }), 'Dikembalikan'),
  destroy: async b => { const x = byId(b.dataset.id); if (await ask({ title: 'Hapus permanen?', text: `"${titleOf(x)}" dan berkasnya hilang selamanya.`, ok: 'Hapus permanen', danger: true })) try { await destroy(x); toast('Terhapus'); } catch (e) { toast(why(e)); } },
  'u-del': b => { const [x] = U.files.splice(+b.dataset.i, 1); if (x.url) URL.revokeObjectURL(x.url); form(); }, 'u-go': send,
  'ed-back': goBack, 'ed-done': async () => { const id = await ed.publish(); if (id) { toast('Tersimpan'); stack = stack.filter(h => h !== 'baca-' + id); go('baca-' + id); stack = stack.filter(h => h !== 'tulis-' + id); } },
  ...ed.acts, ...R.acts, ...P.acts, ...aplikasi.acts,
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || !A[b.dataset.act]) return;
  if (b.dataset.act === 'r-ide') e.preventDefault();
  const r = A[b.dataset.act](b); if (b.dataset.act === 'tag') { e.preventDefault(); cur.h === r ? again() : go(r); }
});
document.addEventListener('change', e => { const t = e.target; if (t.id === 'f-sort') { F.tulisan.sort = t.value; t.blur(); again(); } if (t.id === 'f-tag') { F[t.dataset.k].tag = t.value; t.blur(); again(); } if (t.id === 'a-doc') { const f = [...t.files]; t.value = ''; docs(f); } });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'quick') return; e.preventDefault(); const n = $('#q-text'), t = n.value.trim(), more = e.submitter?.value !== 'draft', files = C.files.map(x => x.f), b = $('#q-save');
  if (!more && !t && !files.length) return n.focus();
  const { title, body } = split(t), keep = v => { try { v ? localStorage.setItem(ns('cepat'), v) : localStorage.removeItem(ns('cepat')); } catch { /* abaikan */ } }, ops = body ? [{ insert: body + '\n' }] : [], clear = () => { C.files.forEach(x => URL.revokeObjectURL(x.url)); C.files = []; keep(''); };
  if (more) { clear(); return write({ jenis: C.jenis, title, ops, ...(t ? { updated: Date.now() } : {}) }, files); }
  if (b.disabled) return; b.disabled = true;
  try {
    const say = s => { const p = $('#q-st'); if (p) p.textContent = s; }, em = files.length ? await ed.embeds(files, (i, p) => say(`Mengirim ${i + 1} dari ${files.length}, ${Math.round(p * 100)}%`)) : [];
    n.value = ''; clear(); n.blur(); const it = ed.blank('tulisan', { id: newId(), jenis: C.jenis, title, ops: [...ops, ...em], updated: Date.now() });
    try { await put(it); toast('Draft tersimpan', 'Buka', () => go('tulis-' + it.id)); } catch (x) { keep(t); const m = $('#q-text'); if (m && !m.value) m.value = t; throw x; }
  } catch (x) { toast(why(x)); } finally { b.disabled = false; qmedia(); }
});
document.addEventListener('keydown', e => {
  const typing = e.target.matches('input,textarea,select,[contenteditable=true]') || e.target.isContentEditable;
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !typing) || (e.key === '/' && !typing)) { e.preventDefault(); if (S.phase === 'ready' && !$('dialog[open]')) search(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && ed.editing()) { e.preventDefault(); ed.flush(); }
  if (e.key === 'Escape' && document.body.classList.contains('fokus') && !$('dialog[open]')) $('[data-act=ed-fokus]').click();
});
// Tarik berkas ke mana saja.
let depth = 0; const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files'), can = () => S.owner && S.phase === 'ready';
document.addEventListener('dragenter', e => { if (hasFiles(e) && can()) { depth++; if (!$('dialog[open]')) { $('#drop p').textContent = ed.editing() ? 'Lepas, langsung masuk ke tulisan' : cur.p === 'karya' ? 'Lepas untuk mengunggah karya' : 'Lepas foto atau video untuk mulai menulis'; $('#drop').classList.add('on'); } } });
document.addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('#drop').classList.remove('on'); } });
document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', e => { if (!hasFiles(e)) return; depth = 0; $('#drop').classList.remove('on'); if (e.defaultPrevented || e.target.closest?.('.ql-editor')) return; e.preventDefault(); if (!can() || U.busy) return; const f = [...e.dataTransfer.files]; if ($('#d-up').open) add(f); else if (!ed.editing()) sortOut(f); });
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && can() && !ed.editing() && (!e.target.matches('input,textarea') || e.target.id === 'q-text') && !U.busy) { e.preventDefault(); $('#d-up').open ? add(f) : sortOut(f); } });
// Gambar yang gagal dimuat diganti gambar otomatis.
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.seed && i.closest('.pic,.rd,.slide,.hits')) { const t = document.createElement('template'); t.innerHTML = cover(i.dataset.seed); i.replaceWith(t.content); } }, true);

$$('#side [data-i], #tabs [data-i], #top [data-i]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.i))); $$('.mark').forEach(e => { e.innerHTML = icon('feather'); }); tint();
document.body.append(Object.assign(document.createElement('datalist'), { id: 'taglist' }));
onChange(() => { $('#taglist').innerHTML = [...new Set(S.items.flatMap(x => x.tags || []))].map(t => `<option value="${esc(t)}">`).join(''); refresh(); });
addEventListener('hashchange', route);
// Link pertama kali (#siap-KODE) mengisi kode pemilik, lalu kodenya dibuang dari alamat.
const seed = /^#siap-([\w-]{12,60})$/.exec(location.hash); if (seed) { code = seed[1]; S.first = true; history.replaceState(null, '', location.pathname); }
// Pulang dari Google: kembali ke halaman semula, lalu beri tahu hasilnya.
const pulang = /^#masuk-(ok|baru|penuh|blokir|batal|gagal)$/.exec(location.hash)?.[1];
if (pulang) { let ke = ''; try { ke = sessionStorage.getItem('rk:balik') || ''; sessionStorage.removeItem('rk:balik'); } catch { /* beranda */ } history.replaceState(null, '', location.pathname + ke); }
addEventListener('pageshow', e => { if (e.persisted) { const b = $('.gbtn'); if (b) b.disabled = false; sync(true); } });
route(); start().then(() => {
  // Link tulisan pemilik yang dibuka oleh akun lain: tampilkan di halaman pemilik.
  const baca = /^#baca-([\w-]+)$/.exec(location.hash)?.[1]; if (S.owner && S.uid && baca && !byId(baca)) return location.replace('/?p=utama' + location.hash);
  if (pulang === 'baru' && S.owner) toast('Akunmu jadi. Selamat menulis!'); else if (['ok', 'baru'].includes(pulang)) toast(S.owner ? 'Kamu sudah masuk' : 'Belum berhasil masuk. Coba lagi.'); else if (pulang && !S.owner) { salah = MASUK[pulang]; gate(); } });
