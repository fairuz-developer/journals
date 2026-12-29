// Gerak: muncul saat digulir, penanda menu, angka berjalan, saringan yang meluncur, ganti tema.
import { $, $$, calm } from './ui.js';

const EASE = 'cubic-bezier(.2,.75,.2,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)', root = document.documentElement;
const mouse = matchMedia('(hover:hover) and (pointer:fine)');

// ---------- muncul saat terlihat, dan logo berhenti kalau di luar layar ----------
const show = 'IntersectionObserver' in window ? new IntersectionObserver(l => {
  let i = 0;
  for (const e of l) if (e.isIntersecting) { show.unobserve(e.target); e.target.style.setProperty('--rd', Math.min(i++, 7) * 75 + 'ms'); e.target.classList.add('in'); }
}, { rootMargin: '0px 0px -5% 0px' }) : null;
const play = show && new IntersectionObserver(l => { for (const e of l) e.target.classList.toggle('on', e.isIntersecting); });
document.addEventListener('animationend', e => { if (e.animationName === 'reveal') { e.target.classList.remove('hid', 'in'); e.target.style.removeProperty('--rd'); } });

const PARTS = '.rv,.part>.sec,.part>.slider,.part>.strip,.part>.filters,.body>.phs,.body>blockquote,.next>*';
export function arrive(view, enter) {
  show?.disconnect(); play?.disconnect(); logos(view);
  if (!enter || calm() || !show) return;
  for (const e of $$(PARTS, view)) { e.classList.add('hid'); show.observe(e); }
  for (const e of $$('[data-n]', view)) count(e, +e.dataset.n);
}
export const logos = r => $$('.logo', r).forEach(e => play ? play.observe(e) : e.classList.add('on'));

function count(el, n) {
  const node = el.firstChild, f = v => v.toLocaleString('id-ID'), t0 = performance.now() + 250, ms = 1100; if (!node || !n) return;
  node.nodeValue = '0'; const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); node.nodeValue = f(Math.round(n * (1 - (1 - k) ** 4))); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step); setTimeout(() => { node.nodeValue = f(n); }, 1500);
}

// ---------- penanda menu yang meluncur ----------
export function nav() {
  for (const box of [$('#nav'), $('#tabs')]) {
    const a = $('[aria-current]', box), ok = a && a.offsetWidth; box.classList.toggle('has', !!ok); if (!ok) continue;
    for (const [k, v] of [['x', a.offsetLeft], ['y', a.offsetTop], ['w', a.offsetWidth], ['h', a.offsetHeight]]) box.style.setProperty('--' + k, v + 'px');
    if (!box.classList.contains('slide-on')) requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('slide-on')));
  }
}

// ---------- isi daftar berpindah dengan halus saat disaring atau diurutkan ----------
const ITEMS = '.item,.files>li,.rows>.rowitem,.wall>*', keyOf = e => e.dataset.key || e.querySelector('[data-id]')?.dataset.id;
export function shift(view, paint) {
  const rows = $$('.filters,.cats', view).map(e => e.scrollLeft), act = view.contains(document.activeElement) ? document.activeElement : null, sel = act?.id ? '#' + act.id : act?.dataset.act ? `[data-act="${act.dataset.act}"]` + (act.dataset.t != null ? `[data-t="${act.dataset.t}"]` : '') : '';
  const old = new Map(calm() ? [] : $$(ITEMS, view).map(e => [keyOf(e), e.getBoundingClientRect()])); paint();
  $$('.filters,.cats', view).forEach((e, i) => { e.scrollLeft = rows[i] || 0; }); if (sel) $(sel, view)?.focus({ preventScroll: true });
  if (calm()) return; let n = 0;
  for (const e of $$(ITEMS, view)) {
    const r = e.getBoundingClientRect(), o = old.get(keyOf(e)), dx = o ? o.left - r.left : 0, dy = o ? o.top - r.top : 0;
    if (r.top > innerHeight && !(o && o.top < innerHeight)) continue;
    if (!o) e.animate([{ opacity: 0, transform: 'translateY(18px) scale(.97)' }, {}], { duration: 460, delay: Math.min(n++, 8) * 40, easing: EASE, fill: 'backwards' });
    else if (dx || dy) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, {}], { duration: 560, easing: EASE });
  }
  $$('.chip[aria-pressed=true]', view).forEach(e => e.animate([{ transform: 'scale(.93)' }, {}], { duration: 420, easing: SPRING }));
}

// ---------- ganti tema: lingkaran membesar dari tombolnya ----------
export function sweep(btn, flip) {
  if (!document.startViewTransition || calm() || document.hidden) return flip();
  const b = btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.vt = 'tema'; const t = document.startViewTransition(flip);
  t.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  t.finished.finally(() => { delete root.dataset.vt; });
}

export const pop = el => { if (el && !calm()) el.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.35)', offset: .45 }, { transform: 'none' }], { duration: 520, easing: EASE }); };

// Petunjuk di kotak tulis diketik huruf demi huruf.
let typing;
export function typed(n, text) {
  clearInterval(typing); if (calm() || n.value) { n.placeholder = text; return; }
  let i = 0; n.placeholder = ''; typing = setInterval(() => { n.placeholder = text.slice(0, ++i); if (i >= text.length || !n.isConnected) clearInterval(typing); }, 26);
}

// ---------- mengikuti kursor: cahaya di kartu, logo yang menoleh, latar yang bergeser ----------
const GLOW = '.card,.forms button', DEPTH = { o1: 16, o2: -24, o3: 22, o4: -16 }; let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, tilt = null;
const back = $$('#bg>[class]').filter(e => !e.matches('.frost')).map(e => [e, DEPTH[/o\d/.exec(e.className.baseVal ?? e.className)[0]]]);
function drift() {
  cx += (tx - cx) * .07; cy += (ty - cy) * .07; for (const [e, k] of back) e.style.translate = `${(cx * k).toFixed(2)}px ${(cy * k).toFixed(2)}px`;
  raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .002 ? requestAnimationFrame(drift) : 0;
}
const level = () => { if (tilt) { tilt.style.removeProperty('--rx'); tilt.style.removeProperty('--ry'); tilt = null; } };
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !mouse.matches || calm()) return;
  tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; raf ||= requestAnimationFrame(drift);
  const c = e.target.closest?.(GLOW); if (!c) return level();
  const b = c.getBoundingClientRect(); c.style.setProperty('--px', e.clientX - b.left + 'px'); c.style.setProperty('--py', e.clientY - b.top + 'px');
  const l = $('.logo', c); if (l !== tilt) level(); if (!l) return; tilt = l;
  const g = l.getBoundingClientRect(), lim = v => Math.max(-1, Math.min(1, v)); l.style.setProperty('--ry', lim((e.clientX - g.left - g.width / 2) / 150) * 20 + 'deg'); l.style.setProperty('--rx', lim((e.clientY - g.top - g.height / 2) / 150) * -20 + 'deg');
}, { passive: true });
root.addEventListener('pointerleave', () => { level(); tx = ty = 0; raf ||= requestAnimationFrame(drift); });

const ro = 'ResizeObserver' in window ? new ResizeObserver(nav) : null; for (const s of ['#nav', '#tabs']) ro?.observe($(s));
