// Komponen umum: slider, dialog, pesan singkat, potongan tampilan.
import { icon, cover } from './art.js';
import { esc, blob, kind, wordsOf } from './store.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const day = t => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
export const dkey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const clock = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; };

export const NAMES = { tulisan: 'Tulisan', foto: 'Foto', karya: 'Karya' };
export const titleOf = it => it.title || (it.type === 'foto' ? 'Foto ' + day(it.date) : 'Tanpa judul');

// Gambar utama sebuah item: sampul pilihan, foto pertama, atau gambar otomatis.
export function face(it) {
  if (it.cover) return it.cover;
  const m = (it.media || []).find(m => m.thumb || kind(m.mime) === 'foto'); if (m) return m;
  for (const o of it.ops || []) { const v = o.insert?.foto; if (v) return v; }
  return null;
}
export function pic(it, { full = false, badge = '', morph = true } = {}) {
  const f = face(it), src = f && (full ? (f.thumb && f.mime?.startsWith('video/') ? f.thumb : f.id) : f.thumb || f.id);
  return `<div class="pic"${morph ? ` data-cover="${esc(it.id)}"` : ''}>${src ? `<img src="${blob(src)}" alt="" loading="lazy" data-seed="${esc(it.id)}">` : cover(it.id)}${badge}</div>`;
}
export const meta = it => {
  const w = it.type === 'tulisan' ? `<span>${Math.max(1, Math.round(wordsOf(it) / 200))} menit baca</span>` : (it.media || []).length > 1 ? `<span>${it.media.length} berkas</span>` : '';
  return `<div class="meta"><time>${day(it.date)}</time>${w}${it.vis === 'publik' ? `<span>${icon('globe')}</span>` : ''}</div>`;
};
export const story = it => `<a class="story rv" href="#baca-${esc(it.id)}">${pic(it)}<div class="in"><span class="tag">${esc(it.tags?.[0] || NAMES[it.type])}</span><h3>${esc(titleOf(it))}</h3>${meta(it)}</div></a>`;

// ---------- slider: geser asli browser, tombol, papan ketik, putar otomatis ----------
export const sliderHtml = (slides, { cls = '', auto = false, key = '' } = {}) => `<div class="slider ${cls}" data-slider="${key}" ${auto && slides.length > 1 ? 'data-auto' : ''} role="region" aria-roledescription="slider" aria-label="Slider">
  <div class="track" tabindex="0">${slides.join('')}</div>
  ${slides.length > 1 ? `<div class="ctl"><div class="dots">${slides.length < 9 ? slides.map((_, i) => `<button data-go="${i}" aria-label="Slide ${i + 1}"><i></i></button>`).join('') : '<span class="count"></span>'}</div>
  ${auto ? `<button class="icon" data-act="hold" aria-label="Jeda slider">${icon('pause')}</button>` : ''}
  <button class="icon" data-go="-" aria-label="Sebelumnya">${icon('left')}</button><button class="icon" data-go="+" aria-label="Berikutnya">${icon('right')}</button></div>` : ''}</div>`;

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
export const hd = t => `<div class="hd"><h2>${esc(t)}</h2><button class="icon" data-act="close" aria-label="Tutup">${icon('x')}</button></div>`;
export function open(sel, html) { const d = $(sel); if (html != null) d.innerHTML = html; if (!d.open) d.showModal(); return d; }
for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-act=close]')) d.close(); });

// Tanya: isi berupa teks atau satu kolom isian. Hasil null kalau dibatalkan.
export function ask({ title, text = '', ok = 'Oke', danger = false, field, value = '', extra = '' }) {
  return new Promise(res => {
    const d = open('#d-ask', `<form method="dialog">${hd(title)}<div class="bd">${text ? `<p>${esc(text)}</p>` : ''}${field ? `<label class="f">${esc(field)}<input id="ask-in" value="${esc(value)}" autocomplete="off"></label>` : ''}<div class="ft">${extra ? `<button type="button" class="line danger" id="ask-extra">${esc(extra)}</button>` : '<button type="button" class="line" data-act="close">Batal</button>'}<button class="solid" id="ask-ok">${esc(ok)}</button></div></div></form>`);
    let out = null; if (danger) $('#ask-ok').style.background = 'var(--accent)', $('#ask-ok').style.color = 'var(--on-accent)';
    $('form', d).onsubmit = () => { out = field ? $('#ask-in').value.trim() : true; };
    if (extra) $('#ask-extra').onclick = () => { out = 'extra'; d.close(); };
    d.addEventListener('close', () => res(out), { once: true });
    (field ? $('#ask-in') : $('#ask-ok')).focus();
  });
}

const libs = {};
export const lib = src => libs[src] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete libs[src]; s.remove(); no({ code: 'lib' }); }; document.head.append(s); });
export const LIB = {
  quill: '/vendor/quill.js',
  quillCss: '/vendor/quill.core.css',
  mammoth: '/vendor/mammoth.browser.min.js',
  zip: '/vendor/jszip.min.js',
};
