// Data: tulisan, foto, dan karya. Semuanya lewat /api milik situs ini.
export const S = { phase: 'load', late: false, owner: false, setup: false, google: false, sandi: false, uid: '', name: '', admin: false, me: false, lost: false, space: new URLSearchParams(location.search).get('p') || '', first: false, items: [], site: {}, use: null, hold: null, dictation: voice(), onFork: () => {}, onLogin: () => {} };
const subs = new Set();
export const onChange = f => subs.add(f);
const emit = () => subs.forEach(f => f());
const wait = ms => new Promise(r => setTimeout(r, ms));
export const ns = k => S.uid ? `rk:u:${S.uid}:${k}` : 'rk:' + k; // ketikan di perangkat dipisah per akun
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

async function api(path, body) {
  const text = body && JSON.stringify(body); let r;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-rk': '1', ...(S.owner ? { 'x-akun': S.uid || 'utama' } : {}) }, body: text, keepalive: document.hidden && text.length < 20000 } : { cache: 'no-store' }); } catch { throw { code: 'offline' }; }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) { const code = j?.code || 'server'; if (code === 'login') S.onLogin(); throw { code }; }
  return j;
}
const retry = async f => { try { return await f(); } catch (e) { if (!['offline', 'server', 'busy'].includes(e?.code)) throw e; await wait(700 + Math.random() * 900); return f(); } };

// Versi terakhir yang diketahui server, supaya bentrok antar perangkat ketahuan.
const base = new Map(), sent = new Map(), touched = new Map(), lanes = new Map();
export const baseOf = id => base.get(id) || 0, setBase = (id, v) => base.set(id, v);
const busy = id => !!lanes.get(id)?.done || S.hold === id;

let last = 0, going = null, sitePend = 0;
export function sync(force) {
  if (going) return force ? going.then(() => sync(true)) : going;
  if (!force && Date.now() - last < 60000) return Promise.resolve();
  const t0 = Date.now();
  return going = (async () => {
    try { const id = /^#baca-([\w-]+)$/.exec(location.hash)?.[1]; take(await api('data?' + new URLSearchParams({ ...(S.first ? { siap: 1 } : id ? { id } : {}), ...(S.space ? { p: S.space } : {}) })), t0); last = Date.now(); S.phase = 'ready'; S.late = false; }
    catch { if (S.phase !== 'ready') { S.late = true; setTimeout(() => sync(true), 5000); } }
    finally { going = null; emit(); }
  })();
}
function take(d, t0) {
  if (S.owner && d.owner && (d.uid || '') !== S.uid) return location.reload(); // akunnya diganti di tab lain
  if (!d.owner) { base.clear(); sent.clear(); }
  if (d.owner) { S.uid = d.uid || ''; S.name = d.name || ''; S.space = ''; } S.admin = !!d.admin; S.me = !!d.me; S.lost = !!d.lost;
  S.owner = d.owner; S.setup = !!d.setup; S.google = !!d.google; S.sandi = !!d.sandi; S.use = d.use || null; if (!sitePend) S.site = d.site || {};
  const mine = new Map(S.items.map(x => [x.id, x])), keep = id => d.owner && mine.has(id) && (busy(id) || (touched.get(id) || 0) > t0), seen = new Set();
  S.items = d.items.map(x => { seen.add(x.id); if (keep(x.id)) return mine.get(x.id); base.set(x.id, x.updated); sent.delete(x.id); return x; });
  for (const [id, x] of mine) if (!seen.has(id) && keep(id)) S.items.push(x);
  sort();
}
const sort = () => S.items.sort((a, b) => (b.date || 0) - (a.date || 0));
function place(item) { const i = S.items.findIndex(x => x.id === item.id); if (i < 0) S.items.push(item); else if ((S.items[i].updated || 0) > item.updated) return; else S.items[i] = item; sort(); emit(); }

export function start() {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('online', () => sync(true));
  return sync(true);
}

// Tampil dulu di layar, lalu dikirim. Satu item satu kiriman pada satu waktu; perubahan beruntun digabung.
export function put(item, { keep = false, from } = {}) {
  const prev = S.items.find(x => x.id === item.id); if (from != null) base.set(item.id, from);
  place(item);
  const l = lanes.get(item.id) || lanes.set(item.id, {}).get(item.id); l.next = item;
  l.done ??= (async () => { try { await null; while (l.next) { const it = l.next; l.next = null; await write(it); } } finally { l.next = null; l.done = null; } })();
  return l.done.catch(e => { const i = S.items.indexOf(item); if (!keep && i >= 0) { if (prev) S.items[i] = prev; else S.items.splice(i, 1); sort(); emit(); } throw e; });
}
async function write(item) {
  const s = sent.get(item.id) || [], b = { item, base: baseOf(item.id), sent: s }; sent.set(item.id, [...s, item.updated].slice(-30));
  const r = await retry(() => api('item', b));
  base.set(item.id, item.updated); sent.delete(item.id); touched.set(item.id, Date.now()); S.use = r.use;
  if (r.forked) { S.onFork(); setTimeout(() => { touched.delete(item.id); sync(true); }, 50); }
}
export async function putSite(site) {
  const old = S.site; S.site = site; sitePend++; emit();
  try { S.use = (await retry(() => api('site', site))).use; } catch (e) { S.site = old; emit(); throw e; } finally { sitePend--; }
}
export async function destroy(it) { S.use = (await retry(() => api('destroy', { id: it.id }))).use; S.items = S.items.filter(x => x.id !== it.id); base.delete(it.id); emit(); }

export const login = password => api('login', { password }).then(() => sync(true));
export const setup = (code, password) => api('setup', { code, password }).then(() => sync(true));
export const newPassword = (old, next) => api('password', { old, next });
export const accounts = () => api('akun'), block = (uid, off) => api('blokir', { uid, off }), closeAccount = () => api('tutup', {});
export const logout = () => api('logout', {}).then(() => { S.items = []; return sync(true); });

// ---------- unggah ----------
export const MAX = 100 * 1024 * 1024;
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', heic: 'image/heic', heif: 'image/heif', svg: 'image/svg+xml', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', pdf: 'application/pdf', csv: 'text/csv', md: 'text/markdown', json: 'application/json', txt: 'text/plain', css: 'text/css', js: 'text/javascript', html: 'text/html', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' };
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
export const ext = f => (/\.([a-z0-9]+)$/i.exec(f.name || '')?.[1] || '').toLowerCase();
export const kind = m => !m ? 'lain' : m.startsWith('image/') ? 'foto' : m.startsWith('video/') ? 'video' : m.startsWith('audio/') ? 'audio' : m === 'application/pdf' ? 'pdf' : m.startsWith('font/') ? 'font' : m.startsWith('text/') || m === 'application/json' ? 'teks' : 'lain';
export const mimeOf = f => MIME[ext(f)] || f.type || 'application/octet-stream';
export const isDoc = f => ['docx', 'md', 'txt'].includes(ext(f));

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const toBlob = (c, t, q) => new Promise(r => c.toBlob(r, t, q));
async function draw(src, w, h, max, alpha) {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  let b = await toBlob(c, 'image/webp', .86);
  if (b?.type !== 'image/webp') b = await toBlob(c, alpha ? 'image/png' : 'image/jpeg', .87);
  return { b, w: c.width, h: c.height };
}
// Berkas dikirim langsung dari browser ke penyimpanan, tidak lewat server situs.
async function send(b, name, step) {
  const { id, url } = await retry(() => api('upload', { name, size: b.size }));
  await new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('PUT', url); x.upload.onprogress = e => { if (e.lengthComputable) step?.(e.loaded / e.total); };
    x.onload = () => x.status >= 200 && x.status < 300 ? ok() : no({ code: x.status === 413 ? 'too_large' : 'upload' }); x.onerror = () => no({ code: 'offline' }); x.send(new Blob([b]));
  });
  return id;
}
const small = (d, step) => send(d.b, 'kecil.' + (EXT[d.b.type] || 'webp'), step);

export async function upload(file, { step, strict } = {}) {
  const mime = mimeOf(file), k = kind(mime), out = { name: (file.name || 'gambar').slice(0, 160), mime, size: file.size };
  if (!file.size) throw { code: 'empty_file' }; if (file.size > (S.use?.maxFile || MAX)) throw { code: 'too_large' };
  const url = URL.createObjectURL(file);
  try {
    let img = null; if (k === 'foto') try { img = await loadImg(url); } catch { if (strict) throw { code: 'bad_image' }; }
    if (img) {
      const w = img.naturalWidth || 800, h = img.naturalHeight || 600, raw = ['image/svg+xml', 'image/gif'].includes(mime), alpha = mime === 'image/png';
      // Foto dikecilkan ke maks 2400px dan data lokasinya ikut terhapus.
      const big = raw ? { b: file, w, h } : await draw(img, w, h, 2400, alpha);
      const type = raw ? mime : big.b.type; out.id = await send(big.b, raw ? 'a.' + (mime === 'image/gif' ? 'gif' : 'svg') : 'a.' + (EXT[type] || 'webp'), step);
      Object.assign(out, { w: big.w, h: big.h, size: big.b.size, mime: type }); out.thumb = out.id;
      if (Math.max(w, h) > 1000 && mime !== 'image/svg+xml') { const t = await draw(img, w, h, 900, alpha); out.thumb = await small(t); out.tsize = t.b.size; }
    } else {
      if (k === 'foto') out.mime = 'application/octet-stream'; // mis. HEIC di browser yang tidak bisa membacanya: simpan apa adanya
      out.id = await send(file, file.name || 'berkas.bin', step);
      if (k === 'video') { const f = await frame(url).catch(() => null); if (f) { out.thumb = await small(f); out.tsize = f.b.size; out.w = f.w; out.h = f.h; } }
      if (k === 'pdf') try { const c = await (await import('./pdf.js')).first(file), t = await draw(c, c.width, c.height, 900), id = await small(t); Object.assign(out, { thumb: id, tsize: t.b.size, w: t.w, h: t.h }); } catch { /* tanpa sampul: PDF terkunci atau rusak */ }
    }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
function frame(url) {
  return new Promise((ok, no) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    const t = setTimeout(no, 8000);
    v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
    v.onseeked = async () => { clearTimeout(t); try { ok(await draw(v, v.videoWidth, v.videoHeight, 900)); } catch (e) { no(e); } };
    v.onerror = () => { clearTimeout(t); no(); };
  });
}

export const why = e => ({
  not_doc: 'Cuma Word, Markdown, dan teks yang bisa diubah jadi tulisan.',
  too_large: `Berkas ini lebih dari ${Math.round((S.use?.maxFile || MAX) / (S.uid ? 1e6 : 1048576))} MB. Kecilkan dulu, lalu coba lagi.`,
  empty_file: 'Berkas ini kosong.',
  bad_image: 'Gambar ini tidak bisa dibaca browser. Simpan sebagai JPG atau PNG dulu.',
  upload: 'Berkas ini belum berhasil diunggah. Coba lagi.',
  quota_bytes: 'Penyimpanannya sudah penuh. Hapus permanen beberapa berkas dari Sampah dulu.',
  quota_ops: 'Kuota simpan gratis 30 hari ini hampir habis, jadi pengiriman ditahan dulu. Tulisan yang lagi kamu ketik aman di perangkat ini.',
  quota_shared: 'Kuota bersama di situs ini lagi penuh, jadi pengiriman ditahan dulu. Yang kamu ketik aman di perangkat ini.',
  other_account: 'Kamu masuk dengan akun lain di tab lain. Muat ulang halaman ini dulu.',
  full: 'Penyimpanan tulisan sudah penuh. Hapus permanen beberapa item dari Sampah dulu.',
  too_big: 'Tulisan ini terlalu panjang untuk satu artikel. Bagi jadi dua bagian.',
  suspended: 'Penyimpanan Vercel sedang dikunci. Cek menu Storage di akun Vercel kamu.',
  login: 'Sesi kamu habis. Masuk lagi untuk menyimpan.',
  offline: 'Tidak ada koneksi. Cek internet, lalu coba lagi.',
  wrong_password: 'Kata sandinya salah.', wrong_code: 'Kode pemiliknya salah.', weak: 'Kata sandi minimal 10 karakter.',
  use_google: 'Situs ini sekarang masuk lewat Google.',
  no_owner: 'Belum ada kata sandi. Buat dulu di sini.',
  slow_down: 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.', already: 'Kata sandi sudah pernah dibuat. Pakai menu Masuk.', no_code: 'SETUP_CODE belum diisi di pengaturan Vercel.',
}[e?.code] || 'Belum berhasil tersimpan. Cek koneksi, lalu coba lagi.');

// Dikte pakai pengenal suara bawaan browser (Chrome, Edge, Safari).
function voice() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
  let r = null, fin = () => {}, st = () => {};
  return {
    onFinal(f) { fin = f; }, onState(f) { st = f; }, stop() { r?.stop(); },
    start: () => new Promise((ok, no) => {
      let began = false; r = new R(); r.lang = 'id-ID'; r.continuous = true; r.interimResults = false;
      r.onstart = () => { began = true; st({ state: 'listening' }); ok(); };
      r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) fin({ text: e.results[i][0].transcript }); };
      r.onerror = () => { if (!began) no({ code: 'mic' }); }; r.onend = () => { st({ state: 'idle' }); if (!began) no({ code: 'mic' }); };
      r.start();
    }),
  };
}

// ---------- isi tulisan (format Delta) ----------
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const blob = id => '/f/' + encodeURIComponent(id) + (S.space ? '?p=' + encodeURIComponent(S.space) : '');
export const rawUrl = (id, name = '') => `${blob(id)}${S.space ? '&' : '?'}raw=1&n=${encodeURIComponent(name)}`;
// Gambar yang ditempel atau diimpor: ambil id-nya dari alamatnya.
export const idFrom = src => /^\/f\/([\w.-]+)$/.exec(String(src || '').replace(location.origin, ''))?.[1];
const cache = new WeakMap();
export const textOf = it => { if (!it.ops) return ''; let t = cache.get(it.ops); if (t == null) cache.set(it.ops, t = it.ops.map(o => typeof o.insert === 'string' ? o.insert : ' ').join('').trim()); return t; };
export const wordsOf = it => (textOf(it).match(/\S+/g) || []).length;

function lines(ops) {
  const out = []; let cur = [];
  for (const o of ops || []) {
    if (typeof o.insert !== 'string') { if (cur.length) out.push({ seg: cur, at: {} }); cur = []; const [k, v] = Object.entries(o.insert || {})[0] || []; if (k) out.push({ k, v }); continue; }
    o.insert.split('\n').forEach((t, i, a) => { if (t) cur.push({ t, a: o.attributes || {} }); if (i < a.length - 1) { out.push({ seg: cur, at: o.attributes || {} }); cur = []; } });
  }
  if (cur.length) out.push({ seg: cur, at: {} });
  return out;
}
const okLink = u => /^(https?:\/\/|mailto:)/i.test(u || '');
const inline = seg => seg.map(({ t, a }) => {
  let h = esc(t);
  if (a.code) h = `<code>${h}</code>`; if (a.bold) h = `<strong>${h}</strong>`; if (a.italic) h = `<em>${h}</em>`; if (a.underline) h = `<u>${h}</u>`; if (a.strike) h = `<s>${h}</s>`;
  return okLink(a.link) ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">${h}</a>` : h;
}).join('');
export const size = b => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
export const embed = {
  foto: v => `<figure class="ph"><img src="${blob(v.id)}" alt="${esc(v.cap || '')}" ${v.w ? `width="${+v.w}" height="${+v.h}"` : ''} loading="lazy">${v.cap ? `<figcaption>${esc(v.cap)}</figcaption>` : ''}</figure>`,
  klip: v => `<figure class="ph"><video src="${blob(v.id)}" controls playsinline preload="metadata" ${v.thumb ? `poster="${blob(v.thumb)}"` : ''}></video></figure>`,
  berkas: v => `<div class="filecard"><span class="ftype">${esc((v.name || '').split('.').pop().slice(0, 5) || 'file')}</span><span><b>${esc(v.name)}</b><small>${v.size ? size(v.size) : ''}</small></span><span class="fbtn">${kind(v.mime) === 'pdf' ? `<a class="line" href="${blob(v.id)}" target="_blank" rel="noopener">Buka</a>` : ''}<a class="line" href="${rawUrl(v.id, v.name)}" download="${esc(v.name)}">Unduh</a></span>${kind(v.mime) === 'audio' ? `<audio src="${blob(v.id)}" controls preload="none"></audio>` : ''}</div>`,
  garis: () => '<hr>',
};
export function html(ops, poem = false) {
  let out = '', open = '', ph = [], bait = [];
  // Foto yang berurutan dijejer. Baris puisi digabung jadi bait.
  const flush = () => { if (ph.length) out += ph.length > 1 ? `<div class="phs n${Math.min(ph.length, 4)}">${ph.join('')}</div>` : ph[0]; ph = []; };
  const stanza = () => { if (bait.length) out += `<p class="bait">${bait.join('<br>')}</p>`; bait = []; };
  const shut = t => { if (open && open !== t) { out += open === 'pre' ? '</code></pre>' : `</${open}>`; open = ''; } };
  const begin = (t, tag = t) => { shut(t); if (!open) { out += t === 'pre' ? '<pre><code>' : `<${tag}>`; open = t; } };
  for (const l of lines(ops)) {
    if (l.k) { shut(); stanza(); if (l.k === 'foto') ph.push(embed.foto(l.v)); else { flush(); out += embed[l.k]?.(l.v) || ''; } continue; }
    const a = l.at, h = inline(l.seg); if (h) flush();
    if (poem && !a['code-block'] && !a.blockquote && !a.list && !a.header) { shut(); h ? bait.push(h) : stanza(); continue; }
    stanza();
    if (a['code-block']) { begin('pre'); out += esc(l.seg.map(s => s.t).join('')) + '\n'; }
    else if (a.blockquote) { begin('blockquote'); out += `<p>${h}</p>`; }
    else if (a.list) { const t = a.list === 'ordered' ? 'ol' : 'ul'; begin(t); out += `<li${a.list === 'checked' ? ' class="tick done"' : a.list === 'unchecked' ? ' class="tick"' : ''}${a.indent ? ` style="margin-left:${+a.indent * 1.5}em"` : ''}>${h}</li>`; }
    else { shut(); if (a.header) out += a.header > 2 ? `<h3>${h}</h3>` : `<h2>${h}</h2>`; else if (h) out += `<p>${h}</p>`; }
  }
  shut(); stanza(); flush(); return out;
}
export function markdown(it, path = id => id) {
  const out = [`# ${it.title || 'Tanpa judul'}`, '']; if (it.dek) out.push(it.dek, '');
  if (it.jadwal) out.push(`Rencana terbit: ${it.jadwal}`, '');
  if (it.buku) { const b = it.buku; out.push([b.penulis, b.kategori, { ingin: 'ingin dibaca', baca: 'sedang dibaca', selesai: 'selesai dibaca' }[b.rak], b.hal && `halaman ${b.sampai} dari ${b.hal}`, b.nilai && `nilai ${b.nilai} dari 5`].filter(Boolean).join(', '), ''); if (b.ulasan) out.push('## Resensi', '', b.ulasan, ''); if (b.kutip.length) out.push('## Catatan dan kutipan', '', ...b.kutip.flatMap(k => [(k.t === 'kutipan' ? '> ' : '') + k.isi.replace(/\n/g, k.t === 'kutipan' ? '\n> ' : '\n') + (k.hal ? ` (hlm. ${k.hal})` : ''), ''])); }
  for (const m of it.media || []) out.push(kind(m.mime) === 'foto' ? `![${m.cap || ''}](${path(m)})` : `[${m.name}](${path(m)})`, '');
  let num = 0; const poem = ['puisi', 'sajak'].includes(it.jenis);
  for (const l of lines(it.ops)) {
    if (l.k) { out.push(l.k === 'garis' ? '---' : l.k === 'foto' ? `![${l.v.cap || ''}](${path(l.v)})` : `[${l.v.name || 'berkas'}](${path(l.v)})`, ''); continue; }
    const a = l.at, t = a['code-block'] ? '    ' + l.seg.map(s => s.t).join('') : l.seg.map(({ t, a }) => { if (a.code) t = '`' + t + '`'; if (a.bold) t = `**${t}**`; if (a.italic) t = `*${t}*`; if (a.strike) t = `~~${t}~~`; return a.link ? `[${t}](${a.link})` : t; }).join('');
    num = a.list === 'ordered' ? num + 1 : 0;
    if (a.list) out.push((a.list === 'ordered' ? num + '. ' : a.list === 'bullet' ? '- ' : a.list === 'checked' ? '- [x] ' : '- [ ] ') + t);
    else if (a['code-block']) out.push(t); else if (poem && !a.header && !a.blockquote) out.push(t && t + '  '); else out.push((a.header ? '#'.repeat(a.header) + ' ' : a.blockquote ? '> ' : '') + t, '');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
export function fromMarkdown(src) {
  const ops = []; let code = false, title = '';
  const put = (t, at) => ops.push(at ? { insert: t, attributes: at } : { insert: t });
  const inl = s => { let m; const re = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]\((https?:[^)\s]+)\)/g; let i = 0; while ((m = re.exec(s))) { if (m.index > i) put(s.slice(i, m.index)); if (m[1]) put(m[1], { bold: true }); else if (m[2]) put(m[2], { italic: true }); else if (m[3]) put(m[3], { code: true }); else put(m[4], { link: m[5] }); i = re.lastIndex; } if (i < s.length) put(s.slice(i)); };
  for (const raw of src.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
    let m;
    if (/^```/.test(raw)) { code = !code; continue; }
    if (code) { if (raw) put(raw); put('\n', { 'code-block': 'plain' }); continue; }
    if (!raw.trim()) continue;
    if ((m = /^#\s+(.+)/.exec(raw)) && !title && !ops.length) { title = m[1].trim(); continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(raw)) { ops.push({ insert: { garis: true } }); continue; }
    if ((m = /^(#{1,6})\s+(.+)/.exec(raw))) { inl(m[2]); put('\n', { header: m[1].length > 2 ? 3 : 2 }); }
    else if ((m = /^>\s?(.*)/.exec(raw))) { inl(m[1]); put('\n', { blockquote: true }); }
    else if ((m = /^\s*[-*]\s+\[([ x])\]\s+(.*)/i.exec(raw))) { inl(m[2]); put('\n', { list: m[1] === ' ' ? 'unchecked' : 'checked' }); }
    else if ((m = /^\s*[-*+]\s+(.*)/.exec(raw))) { inl(m[1]); put('\n', { list: 'bullet' }); }
    else if ((m = /^\s*\d+[.)]\s+(.*)/.exec(raw))) { inl(m[1]); put('\n', { list: 'ordered' }); }
    else { inl(raw); put('\n'); }
  }
  return { title, ops };
}
