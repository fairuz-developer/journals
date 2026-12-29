// Komponen umum: slider, dialog, pesan singkat, potongan tampilan.
import { icon, cover } from './art.js';
import { esc, blob, kind, wordsOf, textOf, why, ns } from './store.js';
import { info } from './jenis.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const day = t => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
export const dkey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const clock = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; };

export const NAMES = { tulisan: 'Tulisan', foto: 'Album foto', karya: 'Karya' };
const cut = t => t.length > 70 ? t.slice(0, 66).replace(/\s+\S*$/, '') + '…' : t;
export const titleOf = it => it.title || (it.type === 'foto' ? 'Foto ' + day(it.date) : cut(textOf(it).split('\n')[0]) || 'Tanpa judul');
export const ago = t => { const n = Math.floor((new Date(dkey(Date.now())) - new Date(dkey(t))) / 864e5); return n <= 0 ? 'hari ini' : n === 1 ? 'kemarin' : n < 7 ? n + ' hari lalu' : day(t); };

// Bagian yang digulir: panel di layar lebar, halaman biasa di HP.
export const scr = () => { const m = $('#main'); return /auto|scroll/.test(getComputedStyle(m).overflowY) ? m : document.scrollingElement; };

// Semua foto dan video sebuah item: lampiran dulu, lalu yang disisipkan di dalam tulisan.
export const mediaOf = it => [...(it.media || []), ...(it.ops || []).flatMap(o => o.insert?.foto ? [{ mime: 'image/webp', name: 'foto.webp', ...o.insert.foto }] : o.insert?.klip ? [{ mime: 'video/mp4', name: 'video.mp4', ...o.insert.klip }] : [])].filter(m => ['foto', 'video'].includes(kind(m.mime)));

// Gambar utama: sampul pilihan, foto atau video pertama, halaman depan PDF. Kalau tidak ada: kutipan atau gambar 3D.
export function face(it) {
  return it.cover || (it.media || []).find(m => m.thumb || kind(m.mime) === 'foto') || mediaOf(it).find(m => m.thumb || kind(m.mime) === 'foto') || null;
}
// Buku tanpa foto sampul dibuatkan sampul dari judulnya.
const jacket = it => `<span class="jk j${[...it.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 4}"><b>${esc(it.title)}</b><small>${esc(it.buku?.penulis || '')}</small></span>`;
const QUOTE = new Set(['puisi', 'sajak', 'surat', 'catatan']);
export function pic(it, { full = false, badge = '', morph = true, tiny = false } = {}) {
  const f = face(it), src = f && (full && kind(f.mime) === 'foto' ? f.id : f.thumb || f.id), t = !src && QUOTE.has(it.jenis) && textOf(it).slice(0, 150);
  const inner = it.type === 'buku' && !src && !tiny ? jacket(it) : src ? `<img src="${blob(src)}" alt="" loading="lazy" data-seed="${esc(it.id)}">` : tiny ? `<span class="tile">${icon(info(it).i)}</span>` : t ? `<span class="qt">${t.split('\n').filter(Boolean).slice(0, 4).map(esc).join('<br>')}</span>` : cover(it.id);
  return `<div class="pic${tiny ? ' tiny' : ''}${f && kind(f.mime) === 'pdf' ? ' sheetpic' : ''}"${morph ? ` data-cover="${esc(it.id)}"` : ''}>${inner}${badge}</div>`;
}
export const mins = it => Math.max(1, Math.round(wordsOf(it) / 200)) + ' menit baca';
export const meta = it => {
  const n = mediaOf(it).length, w = it.type === 'tulisan' ? `<span>${mins(it)}</span>` : (it.media || []).length > 1 ? `<span>${it.media.length} berkas</span>` : '';
  return `<div class="meta"><time>${day(it.date)}</time>${w}${it.type === 'tulisan' && n ? `<span>${icon('image')}${n}</span>` : ''}${it.vis === 'publik' ? `<span title="Publik">${icon('globe')}</span>` : ''}</div>`;
};
export const story = it => `<a class="story rv" href="#baca-${esc(it.id)}">${pic(it)}<div class="in"><span class="tag">${icon(info(it).i)}${info(it).n}</span><h3>${esc(titleOf(it))}</h3>${meta(it)}</div></a>`;

// ---------- slider: geser asli browser, tombol, papan ketik, putar otomatis ----------
export const sliderHtml = (slides, { cls = '', auto = false, key = '' } = {}) => `<div class="slider ${cls}" data-slider="${key}" ${auto && slides.length > 1 ? 'data-auto' : ''} role="region" aria-roledescription="slider" aria-label="Slider">
  <div class="track" tabindex="0">${slides.join('')}</div>
  ${slides.length > 1 ? `<div class="ctl"><div class="dots">${slides.length < 9 ? slides.map((_, i) => `<button data-go="${i}" aria-label="Slide ${i + 1}"><i></i></button>`).join('') : '<span class="count"></span>'}</div>
  ${auto ? `<button class="k" data-act="hold" aria-label="Jeda slider">${icon('pause')}</button>` : ''}
  <button class="k" data-go="-" aria-label="Sebelumnya">${icon('left')}</button><button class="k" data-go="+" aria-label="Berikutnya">${icon('right')}</button></div>` : ''}</div>`;

const at = {};
export function sliders(root) {
  for (const s of $$('[data-slider]', root)) {
    const track = $('.track', s), slides = [...track.children], dots = $$('.dots [data-go]', s), count = $('.count', s), key = s.dataset.slider; let cur = -1;
    const mark = i => {
      if (i === cur || !slides[i]) return; cur = i; if (key) at[key] = i;
      slides.forEach((x, j) => { x.classList.toggle('on', j === i); x.inert = j !== i; if (j !== i) $$('video', x).forEach(v => v.pause()); });
      dots.forEach((d, j) => j === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
      if (count) count.textContent = `${i + 1} dari ${slides.length}`;
    };
    const go = i => track.scrollTo({ left: ((i + slides.length) % slides.length) * track.clientWidth, behavior: calm() ? 'auto' : 'smooth' });
    s.go = go; s.at = () => cur;
    track.addEventListener('scroll', () => mark(Math.round(track.scrollLeft / (track.clientWidth || 1))), { passive: true });
    s.addEventListener('click', e => { const g = e.target.closest('[data-go]')?.dataset.go; if (g) go(g === '+' ? cur + 1 : g === '-' ? cur - 1 : +g); });
    s.addEventListener('keydown', e => { if (e.target.matches('video,input')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(cur + (e.key === 'ArrowRight' ? 1 : -1)); } });
    s.addEventListener('animationend', e => { if (e.animationName === 'fill') go(cur + 1); });
    for (const [a, b] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout'], ['touchstart', 'touchend']]) { s.addEventListener(a, () => s.classList.add('hold'), { passive: true }); s.addEventListener(b, () => s.classList.remove('hold'), { passive: true }); }
    const start = Math.min(key ? at[key] || 0 : 0, slides.length - 1);
    if (start) track.scrollLeft = start * track.clientWidth;
    mark(start);
  }
  for (const t of $$('.strip', root)) {
    let x = null, moved = 0;
    t.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) { x = e.clientX; moved = 0; } });
    t.addEventListener('pointermove', e => { if (x == null) return; const d = e.clientX - x; moved += Math.abs(d); x = e.clientX; if (moved > 6) { t.classList.add('drag'); t.scrollLeft -= d; } });
    for (const n of ['pointerup', 'pointerleave']) t.addEventListener(n, () => { x = null; setTimeout(() => t.classList.remove('drag')); });
    t.addEventListener('dragstart', e => e.preventDefault());
    t.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
  }
}

// ---------- pesan ----------
let tt;
export function toast(msg, label, fn) {
  const t = $('#toast'); clearTimeout(tt); t.textContent = '';
  t.append(Object.assign(document.createElement('span'), { textContent: msg }));
  if (label) { const b = Object.assign(document.createElement('button'), { textContent: label }); b.onclick = () => { t.classList.remove('on'); fn(); }; t.append(b); }
  try { t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch { /* browser lama: tetap tampil sebagai elemen biasa */ }
  void t.offsetWidth; t.classList.add('on'); tt = setTimeout(() => t.classList.remove('on'), label ? 7000 : 3800);
}

// ---------- dialog ----------
export const hd = t => `<div class="hd"><h2>${esc(t)}</h2><button class="k" data-act="close" aria-label="Tutup">${icon('x')}</button></div>`;
// Dialog yang ditutup meninggalkan salinan sebentar supaya hilangnya halus.
function leave(d) {
  if (!d.open || calm() || !d.matches('.sheet')) return; const r = d.getBoundingClientRect(), g = Object.assign(document.createElement('div'), { className: d.className + ' ghost', inert: true });
  g.append(...[...d.childNodes].map(n => n.cloneNode(true))); $$('[id],[name],[for]', g).forEach(e => { for (const a of ['id', 'name', 'for']) e.removeAttribute(a); }); g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(g); g.scrollTop = d.scrollTop;
  g.animate([{}, { opacity: 0, transform: 'translateY(26px) scale(.985)' }], { duration: 230, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.finally(() => g.remove());
}
export function open(sel, html) { const d = $(sel); if (html != null) d.innerHTML = html; if (!d.open) d.showModal(); return d; }
for (const d of $$('dialog')) { const shut = d.close.bind(d); d.close = v => { leave(d); shut(v); }; d.addEventListener('cancel', () => leave(d)); }
for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-act=close]')) d.close(); });

// Tanya: isi berupa teks atau satu kolom isian. Hasil null kalau dibatalkan.
export function ask({ title, text = '', ok = 'Oke', danger = false, field, value = '', extra = '' }) {
  return new Promise(res => {
    const d = open('#d-ask', `<form method="dialog">${hd(title)}<div class="bd">${text ? `<p>${esc(text)}</p>` : ''}${field ? `<label class="f">${esc(field)}<input id="ask-in" value="${esc(value)}" autocomplete="off"></label>` : ''}<div class="ft">${extra ? `<button type="button" class="line danger" id="ask-extra">${esc(extra)}</button>` : '<button type="button" class="line" data-act="close">Batal</button>'}<button class="solid" id="ask-ok">${esc(ok)}</button></div></div></form>`);
    let out = null; void danger;
    $('form', d).onsubmit = () => { out = field ? $('#ask-in').value.trim() : true; };
    if (extra) $('#ask-extra').onclick = () => { out = 'extra'; d.close(); };
    d.addEventListener('close', () => res(out), { once: true });
    (field ? $('#ask-in') : $('#ask-ok')).focus();
  });
}

// Isian umum di dalam dialog. submit mengembalikan false kalau dialognya harus tetap terbuka.
// Dengan `draft`, ketikan panjang ikut tersimpan di perangkat kalau dialognya tertutup tanpa sengaja.
export function form({ title, html, ok = 'Simpan', submit, draft = '', wide = false }) {
  const d = $('#d-form'); d.classList.toggle('wide', wide);
  open('#d-form', `<form>${hd(title)}<div class="bd">${html}<div class="ft"><p class="hint" role="status"></p><button class="cta">${esc(ok)}<i>${icon('check')}</i></button></div></div></form>`);
  const f = $('form', d), t = draft && $('textarea', f), key = ns('isi:' + draft), say = s => { $('[role=status]', f).textContent = s; };
  if (t) { try { const v = localStorage.getItem(key); if (v && v !== t.value) { t.value = v; say('Ketikan terakhirmu dipulihkan'); } } catch { /* penyimpanan lokal diblokir */ } t.addEventListener('input', () => { try { localStorage.setItem(key, t.value); } catch { /* abaikan */ } }); }
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('.ft .cta', f); if (b.disabled) return; b.disabled = true;
    try { if (await submit(new FormData(f), say) !== false) { if (t) try { localStorage.removeItem(key); } catch { /* abaikan */ } if (f.isConnected && d.open) d.close(); } }
    catch (x) { say(''); toast(why(x)); } finally { b.disabled = false; }
  };
  $('.bd :is(input:not([type=radio],[type=file],[type=hidden]),textarea)', f)?.focus(); return d;
}

const libs = {};
export const lib = src => libs[src] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete libs[src]; s.remove(); no({ code: 'lib' }); }; document.head.append(s); });
export const LIB = {
  quill: '/vendor/quill.js',
  quillCss: '/vendor/quill.core.css',
  mammoth: '/vendor/mammoth.browser.min.js',
  zip: '/vendor/jszip.min.js',
};
