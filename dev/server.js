// Jalankan situsnya di komputer sendiri: npm run dev, lalu buka http://localhost:4173/#siap-LOKALLOKALLOKAL
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../lib/app.js';
import { memoryStore } from './store.js';

const ROOT = fileURLToPath(new URL('../public', import.meta.url)), conf = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.pfb': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };

export function serve({ port = 4173, file, setupCode = 'LOKALLOKALLOKAL', google } = {}) {
  const base = `http://localhost:${port + 1}`, store = memoryStore({ base, file }), handle = createApp({ store, setupCode, google });
  const web = createServer(async (q, r) => {
    const u = new URL(q.url, `http://${q.headers.host}`), p = decodeURIComponent(u.pathname);
    for (const h of conf.headers) if (new RegExp('^' + h.source + '$').test(p)) for (const { key, value } of h.headers) if (key !== 'Strict-Transport-Security') r.setHeader(key, key === 'Content-Security-Policy' ? value.replaceAll('https://*.private.blob.vercel-storage.com', base) : value);
    const api = /^\/(api|f)\/([^/]+)$/.exec(p);
    if (api) {
      u.pathname = '/api'; u.searchParams.set('r', api[1] === 'f' ? 'f' : api[2]); if (api[1] === 'f') u.searchParams.set('id', api[2]);
      const c = []; for await (const x of q) c.push(x);
      const res = await handle(new Request(u, { method: q.method, headers: q.headers, body: c.length ? Buffer.concat(c) : undefined }));
      r.statusCode = res.status; res.headers.forEach((v, k) => r.setHeader(k, v)); if (res.headers.getSetCookie().length) r.setHeader('set-cookie', res.headers.getSetCookie()); return r.end(Buffer.from(await res.arrayBuffer()));
    }
    const f = join(ROOT, normalize(p === '/' ? '/index.html' : p)); if (!f.startsWith(ROOT) || !existsSync(f) || !statSync(f).isFile()) { r.statusCode = 404; return r.end('Tidak ada'); }
    r.setHeader('content-type', T[extname(f)] || 'application/octet-stream'); r.setHeader('cache-control', 'no-store'); r.end(readFileSync(f));
  }).listen(port);
  const blobs = createServer((q, r) => store.serve(q, r)).listen(port + 1);
  return { store, close: () => { web.close(); blobs.close(); web.closeAllConnections(); blobs.closeAllConnections(); } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { serve({ file: new URL('../.data/lokal.json', import.meta.url) }); console.log('http://localhost:4173/#siap-LOKALLOKALLOKAL'); }
