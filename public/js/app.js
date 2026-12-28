// Halaman, navigasi, unggah, pencarian, dan galeri.
import { S, start, sync, onChange, put, putSite, destroy, upload, login, setup, newPassword, logout, newId, why, esc, blob, rawUrl, kind, isDoc, mimeOf, size, MAX, html, embed, textOf, wordsOf, markdown } from './store.js';
import { icon, cover, desk, prints, gallery } from './art.js';
import { $, $$, calm, day, dkey, NAMES, titleOf, face, pic, meta, story, sliderHtml, sliders, toast, open, hd, ask, lib, LIB } from './ui.js';
import * as ed from './editor.js';

const view = $('#view'), root = document.documentElement;
const SITE = { nama: 'Ruang karya', judul: 'Tulisan, foto, dan karya di satu tempat', dek: 'Catat yang kepikiran, simpan yang sudah jadi, dan temukan lagi kapan saja.' };
const site = k => S.site[k] || SITE[k];
const live = () => S.items.filter(x => !x.trash);
const done = t => live().filter(x => x.status === 'terbit' && (!t || x.type === t));
const drafts = () => live().filter(x => x.status !== 'terbit');
const byId = id => S.items.find(x => x.id === id);
const F = { tulisan: { tag: '', sort: 'baru', show: 'semua' }, foto: { tag: '' }, karya: { tag: '' } };

const IDEAS = ['Apa satu hal kecil hari ini yang pengen kamu ingat?', 'Masalah apa yang lagi kamu hadapi, dan apa langkah terkecilnya?', 'Ceritakan foto terakhir di galeri HP kamu.', 'Apa yang kamu pelajari minggu ini?', 'Tulis surat pendek buat dirimu setahun lagi.', 'Keputusan apa yang lagi kamu tunda, dan kenapa?', 'Siapa yang bikin harimu lebih ringan belakangan ini?', 'Kalau besok libur, kamu mau bikin apa?', 'Apa yang dulu bikin takut, tapi sekarang biasa saja?', 'Jelaskan pekerjaanmu ke anak umur sepuluh tahun.', 'Tempat mana yang selalu bikin kamu tenang?', 'Karya siapa yang lagi kamu suka, dan apa yang bisa ditiru?', 'Apa yang mau kamu kurangi bulan depan?', 'Catat satu obrolan yang masih kepikiran.'];
const idea = (n = 0) => IDEAS[(Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) + n * 5) % IDEAS.length];
const ideas = n => `<div class="idea">${[0, 1, 2].slice(0, n).map(i => `<button data-act="idea" data-n="${i}">${idea(i)}${icon('right')}</button>`).join('')}</div>`;

// ---------- beranda ----------
const words = t => esc(t).split(/\s+/).map((w, i) => `<span class="w" style="--n:${i}"><span>${w}</span></span>`).join(' ');
const slideOf = it => `<a class="slide" href="#baca-${esc(it.id)}">${pic(it, { full: true })}<div class="cap"><span class="tag">${esc(it.tags?.[0] || NAMES[it.type])}</span><h2>${esc(titleOf(it))}</h2>${it.dek ? `<p>${esc(it.dek)}</p>` : `<p>${day(it.date)}</p>`}</div></a>`;
const intro = () => [[desk, 'Tulis artikel', 'Editor bersih seperti Medium, tersimpan otomatis tiap kamu berhenti mengetik.', 'write', 'Tulisan'], [prints, 'Pajang foto', 'Unggah banyak foto sekaligus, jadikan album, lalu geser layar penuh.', 'upload', 'Foto'], [gallery, 'Simpan karya', 'Desain, video, PDF, sampai potongan kode. Semua punya halaman sendiri.', 'upload', 'Karya']]
  .map(([a, t, p, act, l]) => `<${S.owner ? `button data-act="${act}"` : 'div'} class="slide"><div class="pic">${a()}</div><div class="cap"><span class="tag">${l}</span><h2>${t}</h2><p>${p}</p></div></${S.owner ? 'button' : 'div'}>`);
const invite = (i, t, p, act, b) => S.owner ? `<button class="invite rv" data-act="${act}">${icon(i)}<span><b>${t}</b><span>${p}</span></span><span class="line">${b}</span></button>` : `<p class="none">Belum ada isi di bagian ini.</p>`;
const sec = (t, href, l) => `<div class="sec"><h2 class="rl">${t}</h2>${href ? `<a class="more" href="#${href}">${l}${icon('right')}</a>` : ''}</div>`;

function streak() {
  const by = {}; for (const x of S.items) by[dkey(x.date)] = (by[dkey(x.date)] || 0) + 1;
  const d = new Date(); d.setHours(12, 0, 0, 0); let n = 0; const c = new Date(d); if (!by[dkey(c)]) c.setDate(c.getDate() - 1);
  while (by[dkey(c)]) { n++; c.setDate(c.getDate() - 1); }
  const cells = [], s = new Date(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7) - 7 * 15);
  for (let i = 0; i < 112; i++) { const k = dkey(s), v = by[k] || 0; cells.push(`<i class="${s > d ? 'z' : v > 1 ? 'b' : v ? 'a' : ''}" title="${day(s)}: ${v} catatan"></i>`); s.setDate(s.getDate() + 1); }
  return { n, cells: cells.join('') };
}

function home() {
  const all = done(), fav = all.filter(x => x.fav), feat = (fav.length ? fav : all).slice(0, 5), t = done('tulisan').slice(0, 6), k = done('karya').slice(0, 6), dr = drafts().slice(0, 3);
  const photos = done('foto').flatMap(x => (x.media || []).filter(m => kind(m.mime) === 'foto').map(m => ({ x, m }))).slice(0, 16);
  const tags = [...new Set(all.flatMap(x => x.tags || []))].slice(0, 14), st = streak(), mos = t.length > 3 && t.length < 6 ? t.slice(0, t.length === 5 ? 5 : 3) : t;
  const side = !S.owner ? '' : dr.length ? `<aside class="side"><h2>Lanjut nulis</h2><ul>${dr.map(x => `<li><a href="#tulis-${esc(x.id)}">${pic(x, { morph: false })}<div><h3>${esc(titleOf(x))}</h3><p class="meta">Draft, ${wordsOf(x)} kata</p></div></a></li>`).join('')}</ul>${dr.length < 3 ? ideas(3 - dr.length) : ''}</aside>`
    : `<aside class="side"><h2>Butuh ide?</h2>${ideas(3)}</aside>`;
  const tick = (tags.length ? [...tags, ...tags].slice(0, Math.max(8, tags.length)) : ['Tulisan', 'Foto', 'Karya', 'Catatan', 'Video', 'Desain', 'Dokumen', 'Cerita']).map(x => tags.length ? `<a href="#tulisan" data-act="tag" data-tag="${esc(x)}">${esc(x)}</a>` : `<span>${x}</span>`).join('');
  return `<section class="hero band${S.owner ? '' : ' duo'}"><div class="copy"><h1>${words(site('judul'))}</h1><p class="dek">${esc(site('dek'))}</p><div class="row own"><button class="solid" data-act="write">${icon('pen')}Mulai nulis</button><button class="line" data-act="upload">${icon('up')}Unggah</button></div></div>
    ${feat.length ? sliderHtml(feat.map(slideOf), { auto: true, key: 'home' }) : sliderHtml(intro(), { auto: true, key: 'intro' })}${side}</section>
  <div class="ticker" aria-hidden="${!tags.length}"><div>${tick}</div><div aria-hidden="true" inert>${tick}</div></div>
  <section class="band">${sec('Tulisan terbaru', t.length ? 'tulisan' : '', 'Semua tulisan')}${mos.length ? `<div class="mosaic n${mos.length}">${mos.map(story).join('')}</div>` : invite('text', 'Tulisan pertama kamu muncul di sini', 'Mulai dari nol, atau unggah berkas Word dan Markdown yang sudah ada.', 'write', 'Mulai nulis')}</section>
  <section class="band night">${sec('Galeri foto', photos.length ? 'foto' : '', 'Semua foto')}${photos.length ? `<div class="track strip">${photos.map(({ x, m }, i) => `<button data-act="light" data-from="home" data-i="${i}" aria-label="Buka foto ${esc(m.cap || titleOf(x))}" style="aspect-ratio:${Math.min(1.7, Math.max(.66, (m.w || 4) / (m.h || 3)))}"><div class="pic"><img src="${blob(m.thumb || m.id)}" alt="${esc(m.cap || '')}" loading="lazy" draggable="false" data-seed="${esc(m.id)}"></div></button>`).join('')}</div>` : invite('image', 'Dinding fotonya masih kosong', 'Tarik foto ke halaman ini, atau pilih dari galeri HP.', 'upload', 'Unggah foto')}</section>
  <section class="band">${sec('Karya pilihan', k.length ? 'karya' : '', 'Semua karya')}${k.length ? `<div class="works">${k.map(work).join('')}</div>` : invite('frame', 'Belum ada karya yang dipajang', 'Bisa desain, video, PDF, slide, atau dokumen apa pun.', 'upload', 'Unggah karya')}</section>
  <section class="band sage own"><form id="quick"><h2 class="rl">Catat cepat</h2><textarea id="q-text" aria-label="Catatan cepat" placeholder="${esc(idea())}"></textarea><div class="row"><p>Masuk sebagai draft privat. Baris pertama jadi judulnya.</p><button class="solid">Simpan catatan</button></div></form>
    <div class="rr"><div class="nums"><div><b>${st.n}</b>hari berturut-turut</div><div><b>${S.items.filter(x => !x.trash && x.type === 'tulisan').reduce((a, x) => a + wordsOf(x), 0).toLocaleString('id-ID')}</b>kata ditulis</div></div><div class="heat" role="img" aria-label="Hari kamu mencatat selama 16 minggu terakhir">${st.cells}</div></div></section>`;
}
const work = x => `<a class="work rv" href="#baca-${esc(x.id)}">${pic(x, { badge: (x.media || []).some(m => kind(m.mime) === 'video') ? `<span class="badge">${icon('play')}Video</span>` : (x.media || []).some(m => m.mime === 'application/pdf') ? `<span class="badge">${icon('file')}PDF</span>` : '' })}<div><h3>${esc(titleOf(x))}</h3>${x.dek ? `<p>${esc(x.dek)}</p>` : ''}</div>${meta(x)}</a>`;

// ---------- daftar ----------
const chips = (type, list) => { const tags = [...new Set(list.flatMap(x => x.tags || []))]; if (F[type].tag && !tags.includes(F[type].tag)) F[type].tag = ''; return tags.length ? `<div class="filters" role="group" aria-label="Saring topik"><button class="chip" data-act="ftag" data-t="" aria-pressed="${!F[type].tag}">Semua topik</button>${tags.map(t => `<button class="chip" data-act="ftag" data-t="${esc(t)}" aria-pressed="${F[type].tag === t}">${esc(t)}</button>`).join('')}</div>` : ''; };
const head = (t, n, act, b) => `<div class="head"><div class="sec" style="margin:0"><h1>${t}</h1><button class="solid own" data-act="${act}">${b}</button></div>${n}</div>`;
const tagged = (type, l) => F[type].tag ? l.filter(x => x.tags?.includes(F[type].tag)) : l;

function writings() {
  const f = F.tulisan; let l = live().filter(x => x.type === 'tulisan'); if (!S.owner) l = l.filter(x => x.status === 'terbit');
  const bar = chips('tulisan', l), n = { semua: l.length, draft: l.filter(x => x.status !== 'terbit').length, favorit: l.filter(x => x.fav).length };
  l = tagged('tulisan', l); if (f.show === 'draft') l = l.filter(x => x.status !== 'terbit'); if (f.show === 'favorit') l = l.filter(x => x.fav);
  if (f.sort === 'lama') l = [...l].reverse(); if (f.sort === 'panjang') l = [...l].sort((a, b) => wordsOf(b) - wordsOf(a)); if (f.sort === 'edit') l = [...l].sort((a, b) => b.updated - a.updated);
  return `<section class="band page">${head('Tulisan', `<div class="filters">${[['semua', 'Semua'], ['draft', 'Draft'], ['favorit', 'Favorit']].filter(([k]) => S.owner || k !== 'draft').map(([k, t]) => `<button class="chip" data-act="fshow" data-t="${k}" aria-pressed="${f.show === k}">${t} ${n[k]}</button>`).join('')}<select id="f-sort" aria-label="Urutkan" style="width:auto;min-height:42px;padding:6px 10px">${[['baru', 'Terbaru'], ['lama', 'Terlama'], ['edit', 'Terakhir diedit'], ['panjang', 'Terpanjang']].map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>${bar}`, 'write', 'Tulis baru')}
    ${l.length ? `<div class="rows">${l.map(x => `<a class="rowitem rv" href="#${x.status === 'terbit' ? 'baca' : 'tulis'}-${esc(x.id)}"><div class="txt">${x.status !== 'terbit' ? '<span class="tag draft">Draft</span>' : x.tags?.[0] ? `<span class="tag">${esc(x.tags[0])}</span>` : ''}<h2>${esc(titleOf(x))}</h2><p>${esc(x.dek || textOf(x).slice(0, 220))}</p>${meta(x)}</div>${pic(x)}</a>`).join('')}</div>` : n.semua ? '<p class="none">Tidak ada tulisan yang cocok dengan saringan ini.</p>' : invite('text', 'Belum ada tulisan', 'Mulai dari nol, atau unggah berkas Word dan Markdown.', 'write', 'Mulai nulis')}</section>`;
}
const shots = l => l.flatMap(x => (x.media || []).filter(m => ['foto', 'video'].includes(kind(m.mime))).map(m => ({ x, m })));
function photos() {
  const base = S.owner ? live().filter(x => x.type === 'foto') : done('foto'), l = shots(tagged('foto', base));
  return `<section class="band page">${head('Foto', chips('foto', base), 'upload', 'Unggah foto')}${l.length ? `<div class="wall">${l.map(({ x, m }, i) => `<button data-act="light" data-from="foto" data-i="${i}" class="rv" aria-label="Buka ${esc(m.cap || titleOf(x))}"><div class="pic" style="aspect-ratio:${m.w || 4}/${m.h || 3}">${m.thumb || kind(m.mime) === 'foto' ? `<img src="${blob(m.thumb || m.id)}" alt="${esc(m.cap || '')}" loading="lazy" data-seed="${esc(m.id)}">` : cover(m.id)}${kind(m.mime) === 'video' ? `<span class="badge">${icon('play')}Video</span>` : ''}</div></button>`).join('')}</div>` : invite('image', 'Belum ada foto', 'Pilih banyak sekaligus. Lokasi di dalam foto ikut dihapus saat diunggah.', 'upload', 'Unggah foto')}</section>`;
}
function works() {
  const base = S.owner ? live().filter(x => x.type === 'karya') : done('karya'), l = tagged('karya', base);
  return `<section class="band page">${head('Karya', chips('karya', base), 'upload', 'Unggah karya')}${l.length ? `<div class="works">${l.map(work).join('')}</div>` : invite('frame', 'Belum ada karya', 'Bisa desain, video, PDF, slide, atau dokumen apa pun.', 'upload', 'Unggah karya')}</section>`;
}
function bin() {
  const l = S.items.filter(x => x.trash).sort((a, b) => b.trash - a.trash);
  return `<section class="band page"><div class="head"><h1>Sampah</h1><p class="dek">Item di sini masih bisa dikembalikan sampai kamu hapus permanen.</p></div>${l.length ? `<div class="rows">${l.map(x => `<div class="rowitem"><div class="txt"><span class="tag draft">${NAMES[x.type]}</span><h2>${esc(titleOf(x))}</h2><p>Dibuang ${day(x.trash)}</p><div class="tags"><button class="line" data-act="restore" data-id="${esc(x.id)}">Kembalikan</button><button class="line danger" data-act="destroy" data-id="${esc(x.id)}">Hapus permanen</button></div></div>${pic(x, { morph: false })}</div>`).join('')}</div>` : '<p class="none">Sampahnya kosong.</p>'}</section>`;
}

// ---------- baca ----------
const open1 = x => x.vis === 'publik' && x.status === 'terbit' && !x.trash;
function read(id) {
  const x = byId(id); if (!x || (x.trash && !S.owner)) return `<section class="band page"><div class="head"><h1>Halaman ini tidak ada</h1><p class="dek">Mungkin sudah dihapus, atau masih privat.</p></div><a class="solid" href="#beranda">Ke beranda</a></section>`;
  const vis = (x.media || []).filter(m => ['foto', 'video'].includes(kind(m.mime))), docs = (x.media || []).filter(m => !vis.includes(m)), same = done(x.type), i = same.findIndex(y => y.id === id), near = same.length > 1 && i >= 0 ? [...new Set([same[(i + 1) % same.length], same[(i - 1 + same.length) % same.length]])].filter(y => y.id !== id) : [];
  const solo = vis.length > 0, body = html(x.ops);
  const text = `<div class="txt"><span class="tag${x.status === 'terbit' ? '' : ' draft'}">${x.status === 'terbit' ? NAMES[x.type] : 'Draft'}</span><h1>${esc(titleOf(x))}</h1>${x.dek ? `<p class="dek">${esc(x.dek)}</p>` : ''}${meta(x)}${x.tags?.length ? `<div class="tags">${x.tags.map(t => `<a class="chip" href="#tulisan" data-act="tag" data-tag="${esc(t)}">${esc(t)}</a>`).join('')}</div>` : ''}</div>`;
  return `<div class="bar"></div><div class="actions"><button class="icon" data-act="back" aria-label="Kembali">${icon('back')}</button><span class="gap"></span>
    ${open1(x) ? `<button class="icon" data-act="share" data-id="${esc(id)}" aria-label="Bagikan link">${icon('link')}</button>` : ''}<button class="icon own" data-act="fav" data-id="${esc(id)}" aria-pressed="${!!x.fav}" aria-label="Favorit" ${x.fav ? 'style="color:var(--accent)"' : ''}>${icon('heart').replace('<path', x.fav ? '<path fill="currentColor"' : '<path')}</button>
    <button class="line own" data-act="vis" data-id="${esc(id)}">${icon(x.vis === 'publik' ? 'globe' : 'lock')}${x.vis === 'publik' ? 'Publik' : 'Privat'}</button><button class="icon own" data-act="trash" data-id="${esc(id)}" aria-label="Buang ke sampah">${icon('trash')}</button><a class="solid own" href="#tulis-${esc(id)}">${icon('pen')}Edit</a></div>
  <article>${solo ? `<div class="band art-top solo">${text}</div>${sliderHtml(vis.map((m, j) => `<div class="slide">${kind(m.mime) === 'video' ? `<video src="${blob(m.id)}" controls playsinline preload="metadata" ${m.thumb ? `poster="${blob(m.thumb)}"` : ''}></video>` : `<img src="${blob(m.id)}" alt="${esc(m.cap || '')}" data-act="light" data-from="item" data-i="${j}" data-seed="${esc(m.id)}" style="cursor:zoom-in">`}${m.cap ? `<p class="note">${esc(m.cap)}</p>` : ''}</div>`), { cls: 'show', key: 'i' + id }).replace('class="slider', `data-cover="${esc(id)}" class="slider`)}` : `<div class="band art-top">${text}${pic(x, { full: true })}</div>`}
  ${docs.length ? `<div class="files">${docs.map(m => embed.berkas(m) + (kind(m.mime) === 'teks' ? `<pre class="peek" data-peek="${esc(m.id)}">Memuat isi…</pre>` : '')).join('')}</div>` : ''}
  ${body ? `<div class="body">${body}</div>` : ''}</article>
  ${near.length ? `<nav class="next" aria-label="Berikutnya">${near.map(story).join('')}</nav>` : ''}`;
}
const grab = async id => { const r = await fetch(rawUrl(id)); if (!r.ok) throw r.status; return r; };
async function peeks() { for (const p of $$('[data-peek]')) try { const t = await (await grab(p.dataset.peek)).text(); p.textContent = t.slice(0, 20000) + (t.length > 20000 ? '\n…' : ''); } catch { p.textContent = 'Isinya belum bisa ditampilkan. Unduh berkasnya untuk membaca.'; } }

// ---------- navigasi ----------
const parse = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'beranda', m = /^(baca|tulis)-(.+)$/.exec(h); return m ? { p: m[1], id: m[2], h } : { p: ['tulisan', 'foto', 'karya', 'sampah'].includes(h) ? h : 'beranda', h }; };
let cur = null, sig = '', fresh = null, stack = [], pos = {};
history.scrollRestoration = 'manual';
const markup = r => ({ beranda: home, tulisan: writings, foto: photos, karya: works, sampah: bin, baca: () => read(r.id), tulis: () => { const x = r.x; return x ? ed.editorHtml(x) : read(r.id); } })[r.p]();

function paint(r, enter) {
  if (S.phase !== 'ready') return waiting();
  if (r.p === 'tulis') r.x = S.owner ? byId(r.id) || (fresh?.id === r.id ? fresh : ed.blank('tulisan', { id: r.id })) : null;
  document.body.classList.toggle('writing', r.p === 'tulis' && !!r.x);
  view.className = enter ? 'go' : ''; view.innerHTML = markup(r);
  const now = r.id && byId(r.id); document.title = (now ? titleOf(now) + ' | ' : r.p === 'beranda' ? '' : r.p[0].toUpperCase() + r.p.slice(1) + ' | ') + site('nama');
  $('#nav').querySelectorAll('a').forEach(mark); $('#tabs').querySelectorAll('a').forEach(mark);
  function mark(a) { const on = a.hash === '#' + (r.p === 'baca' || r.p === 'tulis' ? byId(r.id)?.type || 'tulisan' : r.p); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  sliders(view); chrome(); peeks();
  if (r.p === 'tulis' && r.x) { ed.mount(r.x, { focus: enter && !r.x.updated && !r.x.title }); fresh = null; }
  try { const n = $('#q-text'); if (n) { n.value = localStorage.getItem('rk:cepat') || ''; n.oninput = () => { try { localStorage.setItem('rk:cepat', n.value); } catch { /* abaikan */ } }; } } catch { /* penyimpanan lokal diblokir */ }
}
function waiting() {
  const msg = S.late ? 'Koleksi belum bisa dijangkau. Halaman ini terus mencoba.' : 'Membuka koleksi…';
  if (!$('.hero .dek', view)) view.innerHTML = `<section class="hero band"><div class="copy"><h1>${esc(site('judul'))}</h1><p class="dek"></p></div><div class="slider wait"></div></section>`;
  $('.dek', view).textContent = msg;
}
const seen = el => { const b = el.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
const coverEl = id => $$(`[data-cover="${CSS.escape(id)}"]`, view).find(seen);

function route() {
  const r = parse(); if (cur?.h === r.h) return;
  const from = cur, back = stack.length > 1 && stack[stack.length - 2] === r.h;
  if (from) pos[from.h] = scrollY;
  if (from?.p === 'tulis') ed.unmount();
  if (back) stack.pop(); else stack.push(r.h);
  cur = r; $$('dialog[open]').forEach(d => d.close());
  const swap = () => { paint(r, true); scrollTo(0, back ? pos[r.h] || 0 : 0); sig = signature(); };
  root.dataset.dir = back ? 'back' : 'fwd';
  if (!from || !document.startViewTransition || calm() || document.hidden) swap();
  else {
    const id = r.p === 'baca' ? r.id : from.p === 'baca' ? from.id : null, a = id && coverEl(id); if (a) a.style.viewTransitionName = 'cover';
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
  $('#brand').textContent = site('nama');
  $('#foot').innerHTML = `<div><b>${esc(site('nama'))}</b><p>${S.phase === 'ready' ? `${done('tulisan').length} tulisan, ${shots(done('foto')).length} foto, dan ${done('karya').length} karya.` : ''}</p></div><nav aria-label="Menu kaki"><button class="own" data-act="site">Kelola situs</button><button class="own" data-act="backup">Cadangkan semua</button><a class="own" href="#sampah">Sampah</a><button class="own" data-act="out">Keluar</button><button class="guest" data-act="login">Masuk</button></nav>`;
}
const signature = () => JSON.stringify([S.phase, S.late, S.owner, S.setup, S.site, S.items.map(x => [x.id, x.updated, x.vis])]);
let waitBlur = false, rescued = false, asked = false;
function refresh() {
  if (S.phase === 'ready' && !rescued && S.owner) { rescued = true; setTimeout(ed.rescue, 1500); }
  if (S.phase === 'ready' && S.setup && !asked) { asked = true; setTimeout(gate); }
  const s = signature(); if (s === sig) return;
  if (!cur) return;
  if (cur.p === 'tulis' && cur.x) { chrome(); return; }
  if (view.contains(document.activeElement) && document.activeElement.matches('input,textarea,select')) { if (!waitBlur) { waitBlur = true; document.activeElement.addEventListener('blur', () => { waitBlur = false; setTimeout(refresh, 60); }, { once: true }); } return; }
  const first = !sig || JSON.parse(sig)[0] !== 'ready'; sig = s; paint(cur, first);
}

// ---------- tambah & unggah ----------
const write = (more = {}) => { fresh = ed.blank('tulisan', { id: newId(), ...more }); $$('dialog[open]').forEach(d => d.close()); go('tulis-' + fresh.id); };
const U = { files: [], type: 'foto', album: true, busy: false };
function composer(files = []) {
  Object.assign(U, { files: [], album: true, busy: false });
  open('#d-up', `${hd('Unggah')}<div class="bd"><label class="dropbox">${icon('up')}<b>Pilih atau tarik berkas ke sini</b><span>Foto, video, audio, PDF, Word, PowerPoint, Excel, sampai ZIP. Maksimal 100 MB per berkas.</span><input type="file" id="u-in" multiple></label><div id="u-list"></div>
    <div id="u-form" hidden style="display:contents"></div></div>`);
  $('#u-in').onchange = e => { add([...e.target.files]); e.target.value = ''; };
  add(files);
}
function add(files) {
  for (const f of files) U.files.push({ f, cap: '', url: f.type.startsWith('image/') ? URL.createObjectURL(f) : '', st: f.size > MAX ? why({ code: 'too_large' }) : f.size ? '' : why({ code: 'empty_file' }) });
  if (files.length) { const g = U.files.filter(x => !x.st); U.type = g.length && g.every(x => isDoc(x.f)) ? 'tulisan' : g.every(x => ['foto', 'video'].includes(kind(mimeOf(x.f)))) ? 'foto' : 'karya'; }
  form();
}
function form() {
  const keep = { t: $('#u-title')?.value || '', d: $('#u-dek')?.value || '', g: $('#u-tags')?.value || '' }, ok = U.files.filter(x => !x.st), many = ok.length > 1, doc = ok.some(x => isDoc(x.f));
  $('#u-list').innerHTML = U.files.length ? `<div class="media" style="margin:0">${U.files.map((x, i) => `<div class="mitem"><div class="pic">${x.url ? `<img src="${x.url}" alt="">` : `<span class="ftype">${esc(x.f.name.split('.').pop().slice(0, 5))}</span>`}<button class="icon" data-act="u-del" data-i="${i}" aria-label="Lepas ${esc(x.f.name)}">${icon('x')}</button></div>${x.st ? `<p class="err">${esc(x.st)}</p>` : `<small class="meta" style="overflow-wrap:anywhere">${esc(x.f.name.slice(0, 40))}, ${size(x.f.size)}</small>`}</div>`).join('')}</div>` : '';
  const F0 = $('#u-form'); F0.hidden = !ok.length; if (!ok.length) { F0.innerHTML = ''; return; }
  F0.innerHTML = `<div class="f">Simpan sebagai<div class="seg">${[['foto', 'Foto', 'image'], ['karya', 'Karya', 'frame'], ['tulisan', 'Tulisan', 'text']].filter(([v]) => v !== 'tulisan' || doc).map(([v, l, i]) => `<label><input type="radio" name="u-type" value="${v}" ${U.type === v ? 'checked' : ''}><span>${icon(i)}${l}</span></label>`).join('')}</div>${U.type === 'tulisan' ? '<small>Isi Word, Markdown, atau teks diubah jadi artikel yang bisa kamu edit.</small>' : ''}</div>
    ${U.type === 'foto' && many ? `<label class="tick1"><input type="checkbox" id="u-album" ${U.album ? 'checked' : ''}>Gabungkan jadi satu album</label>` : ''}
    ${U.type === 'tulisan' ? '' : `<label class="f">Judul<input id="u-title" value="${esc(keep.t)}" placeholder="${U.type === 'karya' ? 'Nama karyanya' : 'Boleh dikosongkan'}" autocomplete="off"></label><label class="f">Cerita di baliknya<textarea id="u-dek" placeholder="Boleh dikosongkan">${esc(keep.d)}</textarea></label>`}
    <label class="f">Topik<input id="u-tags" value="${esc(keep.g)}" placeholder="perjalanan, kerjaan, ide" list="taglist" autocomplete="off"><small>Pisahkan dengan koma.</small></label>
    <div class="ft"><p id="u-st" role="status" class="meta" style="flex:1"></p><button class="solid" data-act="u-go">Simpan ${ok.length > 1 ? ok.length + ' berkas' : ''}</button></div>`;
  $$('[name=u-type]').forEach(r => r.onchange = () => { U.type = r.value; form(); }); const al = $('#u-album'); if (al) al.onchange = () => { U.album = al.checked; };
}
async function send() {
  if (U.busy) return; U.busy = true; const btn = $('[data-act=u-go]'), say = t => { const e = $('#u-st'); if (e) e.textContent = t; }; btn.disabled = true;
  const list = U.files.filter(x => !x.st), title = $('#u-title')?.value.trim() || '', dek = $('#u-dek')?.value.trim() || '', tags = [...new Set($('#u-tags').value.split(',').map(s => s.trim().slice(0, 30)).filter(Boolean))], type = U.type, album = U.album;
  const made = [], got = []; let bad = 0, i = 0;
  const save = async o => { const it = ed.blank(type, { id: newId(), tags, status: 'terbit', updated: Date.now(), ...o }); await put(it); made.push(it.id); };
  for (const x of list) {
    const n = ++i; say(`Berkas ${n} dari ${list.length}…`); const step = p => say(`Berkas ${n} dari ${list.length}, ${Math.round(p * 100)}%`);
    try {
      if (type === 'tulisan') { if (!isDoc(x.f)) throw { code: 'not_doc' }; await save({ ...await ed.importDoc(x.f), status: 'draft' }); }
      else if (/\.docx$/i.test(x.f.name)) { const d = await ed.importDoc(x.f); await save({ title: title || d.title, dek, ops: d.ops }); }
      else { x.m ??= await upload(x.f, { step }); got.push(x); }
      if (type === 'tulisan') x.ok = true;
    } catch (e) { bad++; x.st = why(e); }
  }
  try {
    if (type === 'foto' && !(album && got.length > 1)) for (const x of got) { await save({ title: got.length > 1 ? '' : title, dek, media: [x.m] }); x.ok = true; }
    else if (got.length) { await save({ title: title || (type === 'karya' ? got[0].m.name.replace(/\.[^.]+$/, '') : ''), dek, media: got.map(x => x.m) }); got.forEach(x => { x.ok = true; }); }
  } catch (e) { say(why(e)); U.busy = false; btn.disabled = false; return; }
  U.busy = false; U.files = U.files.filter(x => !x.ok && (x.st || x.m));
  if (bad) { form(); say(''); toast(`${list.length - bad} tersimpan, ${bad} gagal`); return; }
  $('#d-up').close(); toast(list.length > 1 ? `${list.length} berkas tersimpan` : 'Tersimpan');
  go(made.length === 1 ? (type === 'tulisan' ? 'tulis-' : 'baca-') + made[0] : type);
}

// ---------- galeri layar penuh ----------
function light(from, i) {
  const l = from === 'item' ? shots([byId(cur.id)]) : from === 'home' ? shots(done('foto')).filter(s => kind(s.m.mime) === 'foto').slice(0, 16) : shots(tagged('foto', S.owner ? live().filter(x => x.type === 'foto') : done('foto')));
  const d = open('#d-light', `<div class="slider" data-slider="" style="position:static;background:none;min-height:0;height:100%"><div class="lt"><p class="count" id="l-n"></p><button class="icon" data-act="l-save" aria-label="Unduh">${icon('down')}</button><button class="icon" data-act="close" aria-label="Tutup">${icon('x')}</button></div>
    <div class="track" tabindex="0" style="position:static">${l.map(({ m }, j) => `<div class="slide">${kind(m.mime) === 'video' ? `<video src="${blob(m.id)}" controls playsinline preload="none" ${m.thumb ? `poster="${blob(m.thumb)}"` : ''}></video>` : `<img src="${blob(m.id)}" alt="${esc(m.cap || '')}" ${Math.abs(j - i) > 1 ? 'loading="lazy"' : ''}>`}</div>`).join('')}</div>
    ${l.length > 1 ? `<button class="icon side-b" style="left:14px" data-go="-" aria-label="Sebelumnya">${icon('left')}</button><button class="icon side-b" style="right:14px" data-go="+" aria-label="Berikutnya">${icon('right')}</button>` : ''}<div class="lb"><p id="l-t"></p><a class="line" id="l-a" ${from === 'item' ? 'hidden' : ''}>Lihat detail</a></div></div>`);
  sliders(d); const tr = $('.track', d), s = $('.slider', d); tr.scrollTo({ left: i * tr.clientWidth, behavior: 'instant' });
  const label = () => { const n = Math.min(l.length - 1, Math.round(tr.scrollLeft / (tr.clientWidth || 1))), c = l[n]; $('#l-n').textContent = `${n + 1} dari ${l.length}`; $('#l-t').textContent = c.m.cap || titleOf(c.x); $('#l-a').href = '#baca-' + c.x.id; d.m = c.m; };
  tr.addEventListener('scroll', label, { passive: true }); label(); tr.focus({ preventScroll: true });
  $('#l-a').onclick = () => d.close(); d.addEventListener('close', () => { d.innerHTML = ''; }, { once: true }); void s;
}

// ---------- cari ----------
function search() {
  open('#d-search', `${hd('Cari')}<div class="bd"><input id="s-in" type="search" placeholder="Judul, isi, topik, atau nama berkas" aria-label="Kata kunci" autocomplete="off"><div class="hits" id="s-hits"></div></div>`);
  const inp = $('#s-in'), box = $('#s-hits'), pool = live().filter(x => S.owner || x.status === 'terbit');
  const hl = (t, q) => { const i = t.toLowerCase().indexOf(q[0]); if (i < 0) return esc(t.slice(0, 110)); const a = Math.max(0, i - 40); return (a ? '…' : '') + esc(t.slice(a, i)) + `<mark>${esc(t.slice(i, i + q[0].length))}</mark>` + esc(t.slice(i + q[0].length, i + 90)); };
  const run = () => {
    const q = inp.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const r = pool.map(x => { const t = titleOf(x).toLowerCase(), all = [t, x.dek, (x.tags || []).join(' '), textOf(x), (x.media || []).map(m => m.name + ' ' + (m.cap || '')).join(' ')].join(' ').toLowerCase(); return { x, s: q.every(w => all.includes(w)) ? 1 + q.filter(w => t.includes(w)).length * 5 : 0 }; }).filter(o => o.s).sort((a, b) => b.s - a.s).slice(0, 30);
    box.innerHTML = r.length ? r.map(({ x }) => `<a href="#${x.status === 'terbit' ? 'baca' : 'tulis'}-${esc(x.id)}">${pic(x, { morph: false })}<div><b>${esc(titleOf(x))}</b><p>${q.length ? hl([x.dek, textOf(x)].filter(Boolean).join(' ') || (x.tags || []).join(', ') || NAMES[x.type], q) : `${NAMES[x.type]}, ${day(x.date)}`}</p></div></a>`).join('') : `<p class="none" style="padding:18px 0">${pool.length ? 'Tidak ketemu. Coba kata lain.' : 'Belum ada yang bisa dicari.'}</p>`;
  };
  inp.oninput = run; run(); inp.focus();
  inp.onkeydown = e => { if (e.key === 'Enter') $('a', box)?.click(); };
  box.onclick = e => { if (e.target.closest('a')) $('#d-search').close(); };
}

// ---------- kelola & cadangan ----------
function manage() {
  const u = S.use;
  open('#d-site', `${hd('Kelola situs')}<form class="bd" id="site-f"><label class="f">Nama situs<input id="p-nama" value="${esc(site('nama'))}" maxlength="40"></label><label class="f">Judul besar di beranda<input id="p-judul" value="${esc(site('judul'))}" maxlength="90"></label><label class="f">Kalimat di bawahnya<textarea id="p-dek" maxlength="240">${esc(site('dek'))}</textarea></label>${u ? `<div class="f">Penyimpanan berkas<div class="meter"><i style="width:${Math.min(100, u.bytes / u.maxBytes * 100)}%"></i></div><small>Sekitar ${u.bytes ? size(u.bytes) : '0 KB'} terpakai dari 1 GB, ${u.files} berkas.</small></div><div class="f">Kuota simpan 30 hari terakhir<div class="meter"><i style="width:${Math.min(100, u.ops / u.maxOps * 100)}%"></i></div><small>${u.ops.toLocaleString('id-ID')} dari ${u.maxOps.toLocaleString('id-ID')} kali. Pengiriman ditahan sebelum mentok, supaya akses ke penyimpanan tidak dikunci Vercel.</small></div>` : ''}<div class="ft"><button type="button" class="line" data-act="newpass">Ganti kata sandi</button><button class="solid">Simpan</button></div></form>`);
  $('#site-f').onsubmit = async e => { e.preventDefault(); const v = { nama: $('#p-nama').value.trim(), judul: $('#p-judul').value.trim(), dek: $('#p-dek').value.trim() }; $('#d-site').close(); try { await putSite(v); toast('Situs diperbarui'); } catch (x) { toast(why(x)); } };
}
let packing = false;
async function backup() {
  if (packing) return;
  packing = true; toast('Menyiapkan cadangan…');
  try {
    await lib(LIB.zip); const z = new window.JSZip(), done = {}, slug = x => (titleOf(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'item') + '-' + x.id.slice(-4); let miss = 0;
    const EX = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
    const path = m => { const e = EX[m.mime] || (m.name || '').split('.').pop() || 'webp'; return done[m.id] ??= `berkas/${(m.name || 'gambar').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40)}-${m.id.slice(0, 6)}.${e}`; };
    for (const x of S.items) z.file(`${x.type}/${slug(x)}.md`, markdown(x, m => '../' + path(m)));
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
let code = '';
function gate() {
  const first = S.setup, d = open('#d-in', `<form method="post">${hd(first ? 'Buat kata sandi kamu' : 'Masuk')}<div class="bd"><p>${first ? 'Situs ini cuma punya satu pemilik. Kata sandi ini dipakai buat masuk dari HP atau laptop mana pun.' : 'Khusus pemilik situs ini.'}</p><input type="text" name="username" value="pemilik" autocomplete="username" hidden>
    ${first ? `<label class="f">Kode pemilik<input id="in-code" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>` : ''}<label class="f">Kata sandi<input id="in-pw" type="password" autocomplete="${first ? 'new-password' : 'current-password'}" ${first ? 'minlength="10"' : ''} maxlength="200" required>${first ? '<small>Minimal 10 karakter. Simpan baik-baik, ya.</small>' : ''}</label>${first ? '<label class="f">Ulangi kata sandi<input id="in-pw2" type="password" autocomplete="new-password" maxlength="200" required></label>' : ''}
    <p class="err" id="in-err" role="alert"></p><div class="ft"><button class="solid">${first ? 'Simpan dan masuk' : 'Masuk'}</button></div></div></form>`), f = $('form', d);
  (first && !code ? $('#in-code') : $('#in-pw')).focus();
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('.solid', f), pw = $('#in-pw').value, bad = t => { $('#in-err').textContent = t; }; bad('');
    if (first && pw !== $('#in-pw2').value) return bad('Dua kata sandinya belum sama.');
    b.disabled = true;
    try { await (first ? setup($('#in-code').value, pw) : login(pw)); code = ''; d.close(); toast(S.owner ? 'Kamu sudah masuk' : 'Belum berhasil masuk. Coba lagi.'); if (S.owner) ed.rescue(); if (ed.editing()) ed.flush(); }
    catch (x) { if (['already', 'no_owner'].includes(x.code)) { await sync(true); d.close(); gate(); $('#in-err').textContent = why(x); } else { bad(x.code === 'server' ? 'Servernya belum menjawab. Coba lagi.' : why(x)); $('#in-pw').select(); } } finally { b.disabled = false; }
  };
}
function changePass() {
  $('#d-site').close(); const d = open('#d-in', `<form method="post">${hd('Ganti kata sandi')}<div class="bd"><p>Perangkat lain otomatis keluar setelah ini.</p><input type="text" name="username" value="pemilik" autocomplete="username" hidden><label class="f">Kata sandi sekarang<input id="in-old" type="password" autocomplete="current-password" maxlength="200" required></label><label class="f">Kata sandi baru<input id="in-pw" type="password" autocomplete="new-password" minlength="10" maxlength="200" required><small>Minimal 10 karakter.</small></label><p class="err" id="in-err" role="alert"></p><div class="ft"><button class="solid">Ganti</button></div></div></form>`), f = $('form', d);
  $('#in-old').focus(); f.onsubmit = async e => { e.preventDefault(); const b = $('.solid', f); b.disabled = true; try { await newPassword($('#in-old').value, $('#in-pw').value); d.close(); toast('Kata sandi diganti'); } catch (x) { $('#in-err').textContent = x.code === 'server' ? 'Servernya belum menjawab. Coba lagi.' : why(x); } finally { b.disabled = false; } };
}
S.onLogin = () => { if (!$('#d-in').open) { toast(why({ code: 'login' })); gate(); } };
S.onFork = () => toast('Item ini juga diubah di perangkat lain. Versi satunya disimpan sebagai draft terpisah.');
async function share(id) {
  const url = `${location.origin}/#baca-${id}`; if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: titleOf(byId(id)), url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); toast('Link tersalin'); } catch { ask({ title: 'Link item ini', field: 'Salin alamat ini', value: url, ok: 'Selesai' }); }
}
const change = async (id, f, msg) => { const x = byId(id); if (!x) return; try { await put({ ...structuredClone(x), ...f(x), updated: Date.now() }); if (msg) toast(msg); return true; } catch (e) { toast(why(e)); } };

// ---------- aksi ----------
const A = {
  login: gate, newpass: changePass, share: b => share(b.dataset.id), out: async () => { if (await ask({ title: 'Keluar?', text: 'Kamu perlu kata sandi buat masuk lagi di perangkat ini.', ok: 'Keluar' })) try { await logout(); go('beranda'); toast('Kamu sudah keluar'); } catch (x) { toast(why(x)); } },
  write: () => write(), idea: b => write({ title: idea(+b.dataset.n) }), search, site: manage, backup,
  upload: () => composer(),
  add: () => open('#d-add', `${hd('Tambah')}<div class="bd">${[['write', 'pen', 'Tulis artikel', 'Mulai dari halaman kosong'], ['upload', 'image', 'Unggah foto atau karya', 'Foto, video, PDF, desain, dokumen'], ['upload', 'file', 'Ubah dokumen jadi tulisan', 'Dari Word, Markdown, atau teks']].map(([a, i, t, p]) => `<button class="opt" data-act="${a}">${icon(i)}<span><b>${t}</b><small>${p}</small></span></button>`).join('')}</div>`),
  hold: b => { const s = b.closest('.slider'), p = s.classList.toggle('paused'); b.innerHTML = icon(p ? 'play' : 'pause'); b.setAttribute('aria-label', p ? 'Putar slider' : 'Jeda slider'); },
  light: b => light(b.dataset.from, +b.dataset.i), 'l-save': () => { const m = $('#d-light').m; saveFile(m.id, m.name.replace(/\.[^.]+$/, '') + '.' + ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[m.mime] || m.name.split('.').pop())); },
  back: goBack,
  tag: b => { const t = b.dataset.tag, n = k => done(k).filter(x => x.tags?.includes(t)).length, k = ['tulisan', 'karya', 'foto'].sort((a, c) => n(c) - n(a))[0]; F[k].tag = t; if (k === 'tulisan') F[k].show = 'semua'; return k; },
  ftag: b => { F[cur.p].tag = b.dataset.t; paint(cur); }, fshow: b => { F.tulisan.show = b.dataset.t; paint(cur); },
  fav: b => change(b.dataset.id, x => ({ fav: !x.fav }), byId(b.dataset.id).fav ? 'Dilepas dari favorit' : 'Masuk favorit, tampil di slider beranda'),
  vis: async b => { const x = byId(b.dataset.id), pub = x.vis === 'publik'; if (await ask({ title: pub ? 'Jadikan privat?' : 'Jadikan publik?', text: pub ? 'Cuma kamu yang bisa melihat ini.' : 'Siapa pun yang membuka situs ini bisa membacanya. Item lain tetap privat.', ok: pub ? 'Jadikan privat' : 'Jadikan publik' })) change(x.id, () => ({ vis: pub ? 'privat' : 'publik' }), pub ? 'Sekarang privat' : 'Sekarang publik'); },
  trash: async b => { const id = b.dataset.id; if (await change(id, () => ({ trash: Date.now() }))) { goBack(); toast('Dibuang ke sampah', 'Urungkan', () => change(id, () => ({ trash: 0 }), 'Dikembalikan')); } },
  restore: b => change(b.dataset.id, () => ({ trash: 0 }), 'Dikembalikan'),
  destroy: async b => { const x = byId(b.dataset.id); if (await ask({ title: 'Hapus permanen?', text: `"${titleOf(x)}" dan berkasnya hilang selamanya.`, ok: 'Hapus permanen', danger: true })) try { await destroy(x); toast('Terhapus'); } catch (e) { toast(why(e)); } },
  'u-del': b => { const [x] = U.files.splice(+b.dataset.i, 1); if (x.url) URL.revokeObjectURL(x.url); form(); }, 'u-go': send,
  'ed-back': goBack, 'ed-done': async () => { const id = await ed.publish(); if (id) { toast('Tersimpan'); stack = stack.filter(h => h !== 'baca-' + id); go('baca-' + id); stack = stack.filter(h => h !== 'tulis-' + id); } },
  ...ed.acts,
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || !A[b.dataset.act]) return;
  if (b.closest('#d-add')) $('#d-add').close();
  const r = A[b.dataset.act](b); if (b.dataset.act === 'tag') { e.preventDefault(); cur.h === r ? paint(cur) : go(r); }
});
document.addEventListener('change', e => { if (e.target.id === 'f-sort') { F.tulisan.sort = e.target.value; e.target.blur(); paint(cur); } });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'quick') return; e.preventDefault(); const n = $('#q-text'), t = n.value.trim(); if (!t) return n.focus();
  const [first, ...rest] = t.split('\n'), long = first.length > 90, title = long ? first.slice(0, 80).replace(/\s+\S*$/, '') + '…' : first, body = (long ? t : rest.join('\n')).trim();
  const keep = v => { try { v ? localStorage.setItem('rk:cepat', v) : localStorage.removeItem('rk:cepat'); } catch { /* abaikan */ } };
  n.value = ''; keep(''); n.blur();
  try { const it = ed.blank('tulisan', { id: newId(), title, ops: body ? [{ insert: body + '\n' }] : [], updated: Date.now() }); await put(it); toast('Catatan tersimpan', 'Buka', () => go('tulis-' + it.id)); } catch (x) { keep(t); const m = $('#q-text'); if (m && !m.value) m.value = t; toast(why(x)); }
});
document.addEventListener('keydown', e => {
  const typing = e.target.matches('input,textarea,select,[contenteditable=true]') || e.target.isContentEditable;
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !typing) || (e.key === '/' && !typing)) { e.preventDefault(); if (S.phase === 'ready' && !$('dialog[open]')) search(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && ed.editing()) { e.preventDefault(); ed.flush(); }
});
// Tarik berkas ke mana saja.
let depth = 0; const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files'), can = () => S.owner && S.phase === 'ready';
document.addEventListener('dragenter', e => { if (hasFiles(e) && can() && !e.target.closest?.('.ql-editor')) { depth++; if (!$('dialog[open]')) $('#drop').classList.add('on'); } });
document.addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('#drop').classList.remove('on'); } });
document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', e => { if (!hasFiles(e)) return; depth = 0; $('#drop').classList.remove('on'); if (e.defaultPrevented || e.target.closest?.('.ql-editor')) return; e.preventDefault(); if (!can() || U.busy) return; const f = [...e.dataTransfer.files]; if ($('#d-up').open) add(f); else if (!ed.editing()) composer(f); });
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && can() && !ed.editing() && !e.target.matches('input,textarea') && !U.busy) { e.preventDefault(); $('#d-up').open ? add(f) : composer(f); } });
// Gambar yang gagal dimuat diganti gambar otomatis.
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.seed && i.closest('.pic')) { const t = document.createElement('template'); t.innerHTML = cover(i.dataset.seed); i.replaceWith(t.content); } }, true);

$('#b-search').innerHTML = icon('search'); $$('#tabs [data-i]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.i)));
document.body.append(Object.assign(document.createElement('datalist'), { id: 'taglist' }));
onChange(() => { $('#taglist').innerHTML = [...new Set(S.items.flatMap(x => x.tags || []))].map(t => `<option value="${esc(t)}">`).join(''); refresh(); });
addEventListener('hashchange', route); void face;
// Link pertama kali (#siap-KODE) mengisi kode pemilik, lalu kodenya dibuang dari alamat.
const seed = /^#siap-([\w-]{12,60})$/.exec(location.hash); if (seed) { code = seed[1]; S.first = true; history.replaceState(null, '', location.pathname); }
route(); start();
