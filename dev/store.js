// Penyimpanan tiruan buat tes dan `npm run dev`. Sifatnya dibuat sama dengan lib/blob.js.
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', pdf: 'application/pdf', csv: 'text/csv', md: 'text/markdown', txt: 'text/plain', json: 'application/json' };
export function memoryStore({ base = 'http://localhost:4174', file } = {}) {
  let m = new Map(); const sigs = new Map(), log = [], key = () => randomBytes(12).toString('hex');
  if (file) try { m = new Map(JSON.parse(readFileSync(file)).map(([k, v]) => [k, { ...v, data: Buffer.from(v.data, 'base64') }])); } catch { /* mulai kosong */ }
  const save = () => { if (!file) return; mkdirSync(new URL('.', file), { recursive: true }); writeFileSync(file, JSON.stringify([...m].map(([k, v]) => [k, { ...v, data: v.data.toString('base64') }]))); };
  const clash = () => { throw Object.assign(new Error('bentrok'), { conflict: true }); };
  const s = {
    m, log, sigs, delay: 0, down: false, lag: 0, old: new Map(),
    async tick(n, p) { log.push([n, p]); if (s.delay) await new Promise(r => setTimeout(r, s.delay * Math.random())); if (s.down) throw new Error('penyimpanan mati'); },
    async read(p, { etag, fresh } = {}) { await s.tick(fresh ? 'read' : 'cdn', p); const o = s.old.get(p), x = !fresh && o && Date.now() < o.until ? o.x : m.get(p); return !x ? null : etag && x.etag === etag ? { same: true } : { text: x.data.toString(), etag: x.etag }; },
    async etag(p) { await s.tick('head', p); return m.get(p)?.etag || null; },
    async write(p, text, { etag, overwrite } = {}) { await s.tick('write', p); const x = m.get(p); if (etag ? x?.etag !== etag : x && !overwrite) clash(); const e = `"${key()}"`; if (s.lag) s.old.set(p, { x, until: Date.now() + s.lag }); m.set(p, { data: Buffer.from(text), etag: e, type: 'application/json' }); save(); return e; },
    async remove(ps) { await s.tick('remove', ps); ps.forEach(p => m.delete(p)); save(); },
    async stream(p) { await s.tick('read', p); const x = m.get(p); return x ? { stream: new Blob([x.data]).stream(), type: x.type, size: x.data.length } : null; },
    async signGet(p) { const k = key(); sigs.set(k, { p, op: 'GET' }); return `${base}/${p}?sig=${k}`; },
    async signPut(p, max) { const k = key(); sigs.set(k, { p, op: 'PUT', max }); return `${base}/${p}?sig=${k}`; },
    // Server berkasnya sendiri, beda alamat seperti aslinya.
    serve(q, r) {
      const u = new URL(q.url, base), g = sigs.get(u.searchParams.get('sig')), p = decodeURIComponent(u.pathname.slice(1));
      r.setHeader('access-control-allow-origin', '*'); r.setHeader('access-control-allow-methods', 'GET,PUT'); r.setHeader('access-control-allow-headers', '*');
      if (q.method === 'OPTIONS') { r.statusCode = 204; return r.end(); }
      if (!g || g.p !== p || g.op !== q.method) { r.statusCode = 403; return r.end(); }
      if (q.method === 'PUT') { const c = []; q.on('data', x => c.push(x)).on('end', () => { const data = Buffer.concat(c); if (data.length > g.max || m.has(p)) { r.statusCode = 400; return r.end(); } m.set(p, { data, etag: `"${key()}"`, type: TYPE[p.split('.').pop()] || 'application/octet-stream' }); save(); log.push(['put', p]); r.setHeader('content-type', 'application/json'); r.end('{}'); }); return; }
      const x = m.get(p); if (!x) { r.statusCode = 404; return r.end(); }
      r.setHeader('content-type', x.type); r.setHeader('accept-ranges', 'bytes');
      const h = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); if (h) { const a = +h[1], e = h[2] ? +h[2] : x.data.length - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${a}-${e}/${x.data.length}`); return r.end(x.data.subarray(a, e + 1)); }
      r.end(x.data);
    },
  };
  return s;
}
