// Supaya aplikasinya tetap terbuka saat sinyal hilang. Selalu ambil versi terbaru dulu,
// salinan cuma dipakai kalau jaringan gagal. Isi tulisan (/api dan /f) tidak pernah disalin.
const C = 'rk-1', AWAL = ['/', '/site.css', '/gerak.css', '/icon.svg', ...['app', 'store', 'ui', 'art', 'jenis', 'logo', 'gerak', 'editor', 'pdf', 'tema', 'rencana', 'pustaka', 'aplikasi'].map(n => `/js/${n}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.allSettled(AWAL.map(u => c.add(u))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || /^\/(api|f)(\/|$)/.test(u.pathname) || q.headers.has('range')) return;
  const key = q.mode === 'navigate' ? '/' : u.pathname;
  e.respondWith(fetch(q).then(r => { if (r.ok && r.type === 'basic' && !r.redirected) { const s = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, s)).catch(() => {})); } return r; }).catch(async x => { const r = await caches.match(key); if (r) return r; throw x; }));
});
