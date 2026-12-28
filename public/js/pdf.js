// Pembaca PDF: halaman digambar satu per satu saat mendekati layar, supaya PDF tebal tetap ringan.
import { rawUrl } from './store.js';
import { $, $$ } from './ui.js';
import { icon } from './art.js';

let lib;
const load = () => lib ??= import('/vendor/pdf/pdf.js').then(p => { p.GlobalWorkerOptions.workerSrc = '/vendor/pdf/worker.js'; return p; }).catch(e => { lib = null; throw e; });
const OPT = { isEvalSupported: false, standardFontDataUrl: '/vendor/pdf/fonts/' };

// Halaman pertama jadi sampul.
export async function first(file, max = 1000) {
  const p = await load(), task = p.getDocument({ data: await file.arrayBuffer(), ...OPT });
  try {
    const pg = await (await task.promise).getPage(1), a = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: max / Math.max(a.width, a.height) }), c = document.createElement('canvas');
    c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise; return c;
  } finally { task.destroy(); }
}

let live = [];
export const close = () => { live.forEach(f => f()); live = []; };
export const reader = (m, esc) => `<section class="pdf" data-pdf="${esc(m.id)}" aria-label="Pembaca ${esc(m.name)}"><div class="pdfbar"><b>${esc(m.name)}</b><span role="status">Memuat…</span><button class="k" data-z="-" aria-label="Perkecil">${icon('minus')}</button><button class="k" data-z="+" aria-label="Perbesar">${icon('plus')}</button><button class="k" data-z="f" aria-label="Layar penuh">${icon('expand')}</button><a class="k" href="${rawUrl(m.id, m.name)}" download="${esc(m.name)}" aria-label="Unduh PDF">${icon('down')}</a></div><div class="pages" tabindex="0"></div></section>`;

export async function mount(box) {
  const pages = $('.pages', box), say = $('[role=status]', box); let task, io, ro, z = 1, gone = false;
  live.push(() => { gone = true; io?.disconnect(); ro?.disconnect(); task?.destroy(); });
  try {
    const p = await load(); if (gone) return;
    task = p.getDocument({ url: rawUrl(box.dataset.pdf), ...OPT }); task.onProgress = ({ loaded, total }) => { if (total > 1e6) say.textContent = `Memuat ${Math.min(100, Math.round(loaded / total * 100))}%`; };
    const doc = await task.promise, v1 = (await doc.getPage(1)).getViewport({ scale: 1 }); if (gone) return;
    pages.innerHTML = Array.from({ length: doc.numPages }, (_, i) => `<div class="pg" data-n="${i + 1}" style="aspect-ratio:${v1.width}/${v1.height}"></div>`).join('');
    const width = () => Math.max(240, Math.min(pages.clientWidth - 24, 860) * z), count = () => { const mid = pages.scrollTop + pages.clientHeight / 3, l = $$('.pg', pages), n = l.findLastIndex(e => e.offsetTop <= mid); say.textContent = `${Math.max(0, n) + 1} dari ${doc.numPages}`; };
    const paint = async el => {
      const w = Math.round(width()); if (el.dataset.w === String(w)) return; el.dataset.w = w;
      const pg = await doc.getPage(+el.dataset.n), a = pg.getViewport({ scale: 1 }), k = w / a.width, v = pg.getViewport({ scale: k * Math.min(2, devicePixelRatio || 1) }), c = document.createElement('canvas');
      c.width = v.width; c.height = v.height; el.style.aspectRatio = `${a.width}/${a.height}`;
      try { await pg.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise; if (el.dataset.w === String(w)) el.replaceChildren(c); } catch { el.dataset.w = ''; }
    };
    const near = new Set(), size = () => { pages.style.setProperty('--w', width() + 'px'); near.forEach(paint); count(); };
    io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { near.add(e.target); paint(e.target); } else { near.delete(e.target); e.target.dataset.w = ''; e.target.replaceChildren(); } }), { root: pages, rootMargin: '900px 0px' });
    size(); $$('.pg', pages).forEach(e => io.observe(e));
    let t; ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(size, 120); }); ro.observe(pages);
    pages.addEventListener('scroll', count, { passive: true });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-z]'); if (!b) return;
      if (b.dataset.z === 'f') return document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen?.();
      const at = pages.scrollTop / pages.scrollHeight; z = Math.min(2.5, Math.max(.6, z * (b.dataset.z === '+' ? 1.25 : .8))); size(); pages.scrollTop = at * pages.scrollHeight;
    });
    if (!box.requestFullscreen) $('[data-z=f]', box).hidden = true;
  } catch { if (!gone) { say.textContent = ''; pages.innerHTML = '<p class="none">PDF ini belum bisa ditampilkan di sini. Unduh dulu untuk membacanya.</p>'; } }
}
