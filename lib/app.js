// Otak servernya: login, ruang tulis tiap akun, simpan tulisan, dan izin buka berkas.
// Ruang pemilik ada di akar penyimpanan (db.json, f/). Akun lain di u/<uid>/, terpisah seluruhnya.
// Penyimpanan dimasukkan dari luar (lihat lib/blob.js), jadi bisa dites tanpa Vercel.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';

export const MAX_FILE = 100 * 1024 * 1024, MAX_BYTES = 1e9, MAX_OPS = 2000;
const MAX_ITEM = 1e6, MAX_DB = 12e6, AUTH = 'auth.json', COOKIE = '__Host-rk', STATE = '__Host-rk-g', LIFE = 180 * 864e5;
// Kuota gratis Vercel dipakai bersama. Akun lain mengambil jatah sedikit-sedikit dari kolam ini,
// dan sisa milik pemilik selalu dihitung setelah kolamnya, jadi totalnya tidak lewat batas.
export const GUEST = { ops: 400, bytes: 1e8, file: 5e7, db: 2e6, users: 50, poolOps: 1000, poolBytes: 5e8, block: 25, step: 1e7 };
const USERS = 'users.json', UID = /^[\w-]{16}$/, MONTH = 30 * 864e5;
const ID = /^[\w-]{4,64}$/, FID = /^[\w-]{16,40}\.[a-z0-9]{1,8}$/;

const fail = (status, code) => Object.assign(new Error(code), { status, code });
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const num = v => Number.isFinite(v) ? v : 0;
const same = (a, b) => { a = Buffer.from(a); b = Buffer.from(b); return a.length === b.length && timingSafeEqual(a, b); };
const hash = (pw, salt) => new Promise((ok, no) => scrypt(pw.normalize('NFKC'), Buffer.from(salt, 'base64url'), 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => e ? no(e) : ok(k.toString('base64url'))));
const tidy = c => str(c, 80).toUpperCase().replace(/[^A-Z0-9]/g, '');

// ---------- bentuk data ----------
function file(m) {
  if (!m || typeof m !== 'object' || !FID.test(m.id)) return null;
  const o = { id: m.id, name: str(m.name, 160), mime: str(m.mime, 100), size: num(m.size) };
  if (m.w && m.h) { o.w = num(m.w); o.h = num(m.h); }
  if (FID.test(m.thumb)) { o.thumb = m.thumb; o.tsize = num(m.tsize); }
  if (m.cap) o.cap = str(m.cap, 600);
  return o;
}
function op(o) {
  if (!o || typeof o !== 'object') return null;
  let insert = o.insert;
  if (typeof insert !== 'string') {
    const [k, v] = Object.entries(insert || {})[0] || [];
    if (k === 'garis') insert = { garis: true };
    else if (['foto', 'klip', 'berkas'].includes(k) && file(v)) insert = { [k]: file(v) };
    else return null;
  }
  const at = Object.entries(o.attributes || {}).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v));
  return at.length ? { insert, attributes: Object.fromEntries(at) } : { insert };
}
const list = (a, f, n) => (Array.isArray(a) ? a : []).slice(0, n).map(f).filter(Boolean);
// Bentuk tulisan dan jenis karya. Item lama yang belum punya jenis tetap sah.
const JENIS = new Set('jurnal puisi sajak cerpen esai artikel surat catatan desain naskah video audio lainnya'.split(' '));
// Buku, ide, dan target cuma buat pemilik: apa pun yang dikirim, statusnya selalu privat.
const OWNED = new Set(['buku', 'ide', 'target']), DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const whole = (v, max) => Math.min(max, Math.max(0, Math.round(num(v))));
const cutting = k => k && typeof k === 'object' && ID.test(k.id) && str(k.isi, 4000).trim() ? { id: k.id, t: k.t === 'catatan' ? 'catatan' : 'kutipan', isi: str(k.isi, 4000), hal: whole(k.hal, 99999), at: num(k.at) } : null;
const book = b => {
  b = b && typeof b === 'object' ? b : {}; const hal = whole(b.hal, 99999), sampai = whole(b.sampai, 99999);
  return { penulis: str(b.penulis, 120), kategori: str(b.kategori, 30).trim(), rak: ['ingin', 'baca', 'selesai'].includes(b.rak) ? b.rak : 'ingin', hal, sampai: hal ? Math.min(hal, sampai) : sampai, nilai: whole(b.nilai, 5), mulai: num(b.mulai), selesai: num(b.selesai), ulasan: str(b.ulasan, 40000), kutip: list(b.kutip, cutting, 1000) };
};
export function clean(x) {
  if (!x || typeof x !== 'object' || !ID.test(x.id)) throw fail(400, 'bad_item');
  return {
    id: x.id, type: ['tulisan', 'foto', 'karya', ...OWNED].includes(x.type) ? x.type : 'tulisan', title: str(x.title, 200), dek: str(x.dek, 1200),
    ops: list(x.ops, op, 50000), media: list(x.media, file, 300), cover: file(x.cover), tags: list(x.tags, t => str(t, 30).trim(), 12), fav: !!x.fav,
    status: x.status === 'terbit' && !OWNED.has(x.type) ? 'terbit' : 'draft', vis: x.vis === 'publik' && !OWNED.has(x.type) ? 'publik' : 'privat',
    trash: num(x.trash), date: num(x.date), created: num(x.created), updated: num(x.updated), ...(x.first ? { first: num(x.first) } : {}), ...(JENIS.has(x.jenis) ? { jenis: x.jenis } : {}),
    ...(DATE.test(x.jadwal) ? { jadwal: x.jadwal } : {}), ...(x.type === 'buku' ? { buku: book(x.buku) } : {}), ...(x.type === 'target' ? { target: { tulisan: whole(x.target?.tulisan, 999), kata: whole(x.target?.kata, 9999999) } } : {}),
  };
}
const cleanSite = b => {
  const o = { nama: str(b.nama, 40), judul: str(b.judul, 90), dek: str(b.dek, 240) }, foto = file(b.foto);
  for (const k of ['penulis', 'peran']) if (str(b[k], 40)) o[k] = str(b[k], 40);
  if (foto) o.foto = foto; return o;
};
const adder = m => f => { if (!f) return; m.set(f.id, f.size || 0); if (f.thumb && f.thumb !== f.id) m.set(f.thumb, f.tsize || 0); };
const siteFiles = d => { const m = new Map(); adder(m)(d.site?.foto); return m; };
function files(it) {
  const m = new Map(), add = adder(m);
  add(it.cover); it.media.forEach(add);
  for (const o of it.ops) if (typeof o.insert === 'object') add(Object.values(o.insert)[0]?.id ? Object.values(o.insert)[0] : null);
  return m;
}
const allFiles = doc => { const m = siteFiles(doc); for (const it of Object.values(doc.items)) for (const [k, v] of files(it)) m.set(k, Math.max(v, m.get(k) || 0)); return m; };
const open = it => it.vis === 'publik' && it.status === 'terbit' && !it.trash;
// Tanggal rencana terbit bukan urusan tamu.
const guest = ({ jadwal, ...it }) => it;
const content = it => JSON.stringify([it.title, it.dek, it.ops, it.media, ...(it.buku ? [it.buku] : [])]);

export function createApp({ store, setupCode = '', google = null, now = Date.now }) {
  const dayKey = (t = now()) => new Date(t).toISOString().slice(0, 10);

  // Tamu dibaca dari cache CDN (gratis, tapi bisa telat sampai 60 detik). Kalau yang dicari belum
  // ada di sana, baca langsung dari sumbernya, dengan jatah supaya tidak bisa dipakai menghabiskan kuota.
  let quota = 20, quotaAt = now();
  function spare() { const t = now(); quota = Math.min(20, quota + (t - quotaAt) / 9e5); quotaAt = t; if (quota < 1) return false; quota--; return true; }

  // ---------- daftar akun ----------
  let users = null, usersTag = null, usersAt = 0;
  const noUsers = () => ({ v: 1, list: {}, blocks: [] });
  async function people(force) {
    if (!google) return noUsers();
    if (!users || force || now() - usersAt > 60000) { const r = await store.read(USERS, { fresh: true }); users = r ? JSON.parse(r.text) : noUsers(); usersTag = r?.etag || null; usersAt = now(); }
    return users;
  }
  const active = async uid => { const u = (await people()).list; return Object.hasOwn(u, uid) && !u[uid].off ? u[uid] : null; };
  async function editPeople(fn) {
    for (let i = 0; i < 6; i++) {
      const next = structuredClone(await people(true)), tag = usersTag, old = dayKey(now() - MONTH);
      next.blocks = next.blocks.filter(b => b[1] >= old); const out = fn(next); if (out?.skip) return out;
      try { usersTag = await store.write(USERS, JSON.stringify(next), tag ? { etag: tag } : {}); users = next; usersAt = now(); return out; }
      catch (e) { users = null; if (!e.conflict) throw e; await new Promise(r => setTimeout(r, 40 * i + Math.random() * 80)); }
    }
    throw fail(503, 'busy');
  }
  // Satu jatah ditambah satu kali tulis daftar akunnya sendiri.
  const poolOps = u => { const old = dayKey(now() - MONTH); return u.blocks.filter(b => b[1] >= old).length * (GUEST.block + 1) + Object.keys(u.list).length; };
  const poolBytes = u => Object.values(u.list).reduce((a, x) => a + (x.bytes || 0), 0);
  const given = (u, uid) => { const old = dayKey(now() - MONTH); return u.blocks.filter(b => b[0] === uid && b[1] >= old).length * GUEST.block; };
  async function claim(uid, ops, bytes) {
    const has = u => given(u, uid) >= ops && (u.list[uid]?.bytes || 0) >= bytes;
    if (ops > GUEST.ops) throw fail(429, 'quota_ops'); if (bytes > GUEST.bytes) throw fail(507, 'quota_bytes');
    if (has(await people())) return;
    const mine = usageOf(await room('').pull());
    await editPeople(u => {
      if (!u.list[uid] || u.list[uid].off) throw fail(401, 'login'); if (has(u)) return { skip: true };
      while (given(u, uid) < ops) u.blocks.push([uid, dayKey()]);
      u.list[uid].bytes = Math.max(u.list[uid].bytes || 0, Math.min(GUEST.bytes, Math.ceil(bytes / GUEST.step) * GUEST.step));
      if (poolOps(u) > GUEST.poolOps || mine.ops + poolOps(u) > MAX_OPS - 100) throw fail(429, 'quota_shared');
      if (poolBytes(u) > GUEST.poolBytes || mine.bytes + poolBytes(u) > MAX_BYTES) throw fail(507, 'quota_shared');
      return {};
    });
  }

  // ---------- dokumen tiap ruang ----------
  const spent = d => Object.values(d.ops).reduce((a, b) => a + b, 0);
  const usageOf = d => { const f = allFiles(d); for (const [k, v] of Object.entries(d.up || {})) if (!f.has(k)) f.set(k, v.size); return { bytes: [...f.values()].reduce((a, b) => a + b, 0), files: f.size, ops: spent(d) }; };
  const rooms = new Map();
  function room(uid) {
    let r = rooms.get(uid); if (r) { rooms.delete(uid); rooms.set(uid, r); return r; }
    for (const k of rooms.keys()) if (rooms.size > 40 && k && !rooms.get(k).busy()) rooms.delete(k);
    r = makeRoom(uid); rooms.set(uid, r); return r;
  }
  function makeRoom(uid) {
  const at = uid ? `u/${uid}/` : '', DB = at + 'db.json', most = uid ? GUEST.db : MAX_DB;
  // Satu berkas db.json per ruang. ETag memastikan dua perangkat tidak saling menimpa.
  let doc = null, etag = null, guestAt = 0, chain = Promise.resolve(), waiting = 0;
  const blank = () => ({ v: 1, rev: 0, site: {}, items: {}, ops: {}, snap: '' });
  async function pull({ fresh = true, exact = false } = {}) {
    const tag = exact ? await store.etag(DB) : null;
    const r = await store.read(DB, { fresh, etag: doc && etag && !exact ? etag : undefined });
    if (r?.same) return doc;
    if (!r) { if (fresh || !doc) { doc = blank(); etag = null; } return doc; }
    const d = JSON.parse(r.text);
    // Salinan dari cache bisa ketinggalan sebentar. Jangan mundur ke versi lama.
    if (fresh || !doc || d.rev >= doc.rev) { doc = d; etag = tag || r.etag; }
    return doc;
  }
  async function forGuest() { if (!doc || now() - guestAt > 10000) { await pull({ fresh: false }); guestAt = now(); } return doc; }
  async function guestSees(ok) { const d = await forGuest(); if (ok(d) || !spare()) return d; guestAt = now(); return pull(); }
  const usage = async (d = doc) => ({ ...usageOf(d), ...(uid ? { maxBytes: GUEST.bytes, maxOps: GUEST.ops, maxFile: GUEST.file } : { maxBytes: MAX_BYTES - poolBytes(await people()), maxOps: MAX_OPS - poolOps(await people()), maxFile: MAX_FILE }) });

  function mutate(fn) {
    const run = async () => {
      let snapped = false;
      for (let i = 0; i < 6; i++) {
        if (!doc || i) await pull({ exact: i > 1 });
        // Pegang versi dasarnya sekarang: pembacaan lain bisa mengganti doc selagi kita menunggu.
        const base = doc, tag = etag, had = allFiles(base), next = structuredClone(base), out = fn(next);
        if (out?.skip) return out;
        const today = dayKey(), old = dayKey(now() - 30 * 864e5);
        for (const k of Object.keys(next.ops)) if (k < old) delete next.ops[k];
        if (!uid && spent(next) >= MAX_OPS - 50 - poolOps(await people())) throw fail(429, 'quota_ops');
        let cost = 1; const keep = allFiles(next);
        if (uid) {
          // Unggahan akun lain dicatat sejak tautannya dibuat, dan tetap dihitung sampai benar-benar dihapus.
          cost += out?.cost || 0; next.up ||= {}; const gone = new Set(out?.dropped || []);
          for (const k of keep.keys()) delete next.up[k]; for (const [k, size] of had) if (!keep.has(k) && !gone.has(k)) next.up[k] ||= { size, at: now() };
          await claim(uid, spent(next) + cost, usageOf(next).bytes);
        } else for (const k of keep.keys()) if (!had.has(k)) cost++;
        // Sekali sehari, simpan salinan kemarin. Terhapus sendiri setelah 30 hari.
        if (!uid && tag && base.snap !== today) {
          if (!snapped) { snapped = true; try { await store.write(`cadangan/${base.snap || today}.json`, JSON.stringify(base), { overwrite: true, ttlDays: 30 }); } catch (e) { console.error('cadangan', e.message); } }
          cost += 2;
        }
        next.snap = today; next.ops[today] = (next.ops[today] || 0) + cost; next.rev = (next.rev || 0) + 1;
        const text = JSON.stringify(next); if (text.length > most) throw fail(413, 'full');
        try { const made = await store.write(DB, text, tag ? { etag: tag } : {}); etag = made; doc = next; guestAt = now(); return out; }
        catch (e) { if (!e.conflict) { doc = null; etag = null; throw e; } if (i) await new Promise(r => setTimeout(r, 40 * i + Math.random() * 80)); }
      }
      throw fail(503, 'busy');
    };
    waiting++; const p = chain.then(run, run).finally(() => { waiting--; }); chain = p.catch(() => {}); return p;
  }
  const drop = async ids => { if (ids.length) try { await store.remove(ids.map(k => at + 'f/' + k)); } catch (e) { console.error('hapus berkas', e.message); } };
  return { uid, at, DB, pull, guestSees, mutate, usage, drop, busy: () => waiting > 0, forget: () => { doc = null; etag = null; } };
  }

  // ---------- pemilik ----------
  let key = null, keyAt = 0;
  async function owner(force) {
    if (!key || force || now() - keyAt > 60000) { const r = await store.read(AUTH, { fresh: true }); key = r ? JSON.parse(r.text) : { none: true }; keyAt = now(); }
    return key;
  }
  const seal = (k, exp, uid = '') => { const id = uid ? `${exp}.${uid}` : `${exp}`; return `${id}.${createHmac('sha256', Buffer.from(k.key, 'base64url')).update('sesi.' + id).digest('base64url')}`; };
  const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
  const session = (k, uid) => cookie(seal(k, now() + LIFE, uid), LIFE / 1000);
  async function who(req) {
    const c = new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{10,16})\\.(?:([\\w-]{16})\\.)?([\\w-]{43})(?:;|$)`).exec(req.headers.get('cookie') || '');
    if (!c || +c[1] < now()) return null;
    const ok = k => !k.none && same(seal(k, +c[1], c[2]), `${c[1]}.${c[2] ? c[2] + '.' : ''}${c[3]}`);
    // Sandi mungkin baru dibuat atau diganti lewat server lain, jadi cek sekali lagi sebelum menolak.
    if (!ok(await owner()) && !(now() - keyAt > 1000 && spare() && ok(await owner(true)))) return null;
    if (!c[2]) return { uid: '', left: +c[1] - now() };
    const u = google && await active(c[2]); return u ? { uid: c[2], name: u.name, left: +c[1] - now() } : null;
  }
  const tries = new Map();
  const ip = req => req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '-';
  function guard(req) { const t = tries.get(ip(req)); if (t && t.until > now()) throw fail(429, 'slow_down'); }
  function wrong(req, code) {
    if (tries.size > 5000) tries.clear();
    const t = tries.get(ip(req)) || { n: 0, until: 0 }; t.n++; if (t.n >= 5) t.until = now() + Math.min(9e5, 3e4 * 2 ** (t.n - 5)); tries.set(ip(req), t); throw fail(401, code);
  }
  const strong = pw => { if (typeof pw !== 'string' || pw.length < 10 || pw.length > 200) throw fail(400, 'weak'); return pw; };
  async function setPassword(pw, first) {
    const salt = randomBytes(16).toString('base64url'), k = { v: 1, salt, hash: await hash(pw, salt), key: randomBytes(32).toString('base64url') };
    try { await store.write(AUTH, JSON.stringify(k), first ? {} : { overwrite: true }); } catch (e) { if (e.conflict) throw fail(409, 'already'); throw e; }
    key = k; keyAt = now(); return k;
  }

  // Login Google pertama mematikan kata sandi. Kunci sesinya tetap, jadi perangkat yang sudah masuk tidak keluar.
  async function linkGoogle(mine) {
    let k = await owner(true); if (!k.none && (k.google || !mine)) return k;
    const first = k.none; k = { ...(first ? { v: 1, key: randomBytes(32).toString('base64url') } : k), ...(mine ? { google: true } : {}) };
    try { await store.write(AUTH, JSON.stringify(k), first ? {} : { overwrite: true }); } catch (e) { if (e.conflict) return owner(true); throw e; }
    key = k; keyAt = now(); return k;
  }
  // Akun Google lain langsung punya ruang sendiri saat pertama kali masuk.
  async function enter(me) {
    const has = (await people()).list; if (Object.hasOwn(has, me.uid)) return has[me.uid].off ? 'blokir' : 'ok';
    return (await editPeople(u => {
      if (Object.hasOwn(u.list, me.uid)) return { skip: true, r: u.list[me.uid].off ? 'blokir' : 'ok' };
      if (Object.keys(u.list).length >= GUEST.users) return { skip: true, r: 'penuh' };
      u.list[me.uid] = { name: me.name, email: me.email, at: now(), bytes: 0 }; return { r: 'baru' };
    })).r;
  }
  const byPassword = k => { if (!k.none && (!k.hash || (google && k.google))) throw fail(403, 'use_google'); };
  const nonceOf = s => createHash('sha256').update('nonce.' + s).digest('base64url');
  const origin = req => { const h = req.headers.get('x-forwarded-host') || req.headers.get('host') || new URL(req.url).host; return `${/^(localhost|127\.0\.0\.1)(:|$)/.test(h) ? 'http' : 'https'}://${h}`; };
  const jump = (to, ...cookies) => { const h = new Headers({ location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); for (const c of cookies) h.append('set-cookie', c); return new Response(null, { status: 303, headers: h }); };
  // SameSite=None karena jawabannya dikirim dari halaman Google.
  const stateCookie = (v, age) => `${STATE}=${v}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${age}`;
  async function back(req) {
    const end = (r, ...c) => jump('/#masuk-' + r, stateCookie('', 0), ...c);
    if (!google) return end('batal');
    try {
      const t = await req.text(), f = new URLSearchParams(t.length < 20000 ? t : ''), s = new RegExp(`(?:^|;\\s*)${STATE}=([\\w-]{43})(?:;|$)`).exec(req.headers.get('cookie') || '')?.[1];
      if (!s || !same(s, f.get('state') || '')) return end('batal');
      const me = await google.check(f.get('id_token'), nonceOf(s)); if (!me) return end('batal');
      const r = me.owner ? 'ok' : await enter(me); if (r !== 'ok' && r !== 'baru') return end(r);
      return end(r, session(await linkGoogle(me.owner), me.uid));
    } catch (e) { console.error('masuk google', e.name, e.message); return end('gagal'); }
  }

  // ---------- jawaban ----------
  const json = (req, body, { status = 200, headers = {} } = {}) => {
    const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Cookie, Accept-Encoding', 'x-content-type-options': 'nosniff', ...headers }; let b = JSON.stringify(body);
    if (b.length > 2000 && /\bgzip\b/.test(req.headers.get('accept-encoding') || '')) { b = gzipSync(b); h['content-encoding'] = 'gzip'; }
    return new Response(b, { status, headers: h });
  };
  const body = async req => { const t = await req.text(); if (t.length > MAX_ITEM * 1.2) throw fail(413, 'too_big'); try { const j = JSON.parse(t); if (j && typeof j === 'object') return j; } catch { /* di bawah */ } throw fail(400, 'bad_json'); };

  // ?p= memilih halaman publik siapa yang dibuka. Tanpa itu: ruang sendiri, atau ruang pemilik untuk tamu.
  const space = u => { const p = u.searchParams.get('p'); return !p ? null : p === 'utama' ? '' : UID.test(p) ? p : 'x'; };
  const GET = {
    async akun(req) {
      const me = await who(req); if (!me || me.uid) throw fail(404, 'missing');
      const u = await people(true); return json(req, { list: Object.entries(u.list).map(([uid, x]) => ({ uid, name: x.name, email: x.email, at: x.at, off: !!x.off })).sort((a, b) => b.at - a.at), max: GUEST.users });
    },
    async google(req) {
      if (!google) throw fail(404, 'missing');
      const s = randomBytes(32).toString('base64url'); return jump(google.link(origin(req) + '/api/masuk', s, nonceOf(s)), stateCookie(s, 600));
    },
    async data(req, u) {
      const me = await who(req), p = space(u), base = { google: !!google, me: !!me };
      if (me && (p == null || p === me.uid)) { const R = room(me.uid), d = await R.pull(); return json(req, { ...base, owner: true, uid: me.uid, name: me.name || '', admin: !me.uid, sandi: !me.uid && !(google && key.google) && !!key.hash, site: d.site, items: Object.values(d.items), use: await R.usage(d) }, me.left < LIFE / 2 ? { headers: { 'set-cookie': session(key, me.uid) } } : {}); }
      if (p && !await active(p)) return json(req, { ...base, owner: false, lost: true, site: {}, items: [] });
      let k = key && !key.none ? key : await owner(); if (!k.none && u.searchParams.has('siap') && spare()) k = await owner(true); // auth.json baru dihapus?
      const id = u.searchParams.get('id') || '', d = await room(p || '').guestSees(x => !ID.test(id) || (Object.hasOwn(x.items, id) && open(x.items[id])));
      return json(req, { ...base, owner: false, setup: !!k.none && !google, sandi: !(google && k.google) && !!k.hash, site: d.site, items: Object.values(d.items).filter(open).map(guest) });
    },
    async f(req, u) {
      const id = u.searchParams.get('id') || ''; if (!FID.test(id)) throw fail(404, 'missing');
      const shown = d => siteFiles(d).has(id) || Object.values(d.items).some(it => open(it) && files(it).has(id));
      const me = await who(req), p = space(u), mine = me && (p == null || p === me.uid), R = room(mine ? me.uid : p || '');
      if (!mine && ((p && !await active(p)) || !shown(await R.guestSees(shown)))) throw fail(404, 'missing');
      const path = R.at + 'f/' + id;
      if (!u.searchParams.has('raw')) return new Response(null, { status: 302, headers: { location: await store.signGet(path), 'cache-control': 'private, max-age=1800', vary: 'Cookie' } });
      const r = await store.stream(path); if (!r) throw fail(404, 'missing');
      const name = str(u.searchParams.get('n'), 160) || id;
      return new Response(r.stream, { headers: { 'content-type': r.type || 'application/octet-stream', ...(r.size ? { 'content-length': String(r.size) } : {}), 'content-disposition': `attachment; filename="${name.replace(/[^\x20-\x7e]|["\\%]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}`, 'x-content-type-options': 'nosniff', 'content-security-policy': "sandbox; default-src 'none'", 'cache-control': 'private, max-age=1800', vary: 'Cookie' } });
    },
  };
  const OPEN = {
    async setup(req) {
      guard(req); const b = await body(req);
      if (google) throw fail(403, 'use_google');
      if (tidy(setupCode).length < 12) throw fail(503, 'no_code');
      if (!(await owner()).none || !(await owner(true)).none) throw fail(409, 'already');
      if (!same(tidy(b.code), tidy(setupCode))) wrong(req, 'wrong_code');
      const k = await setPassword(strong(b.password), true);
      return json(req, { ok: true }, { headers: { 'set-cookie': session(k) } });
    },
    async login(req) {
      guard(req); const b = await body(req); let k = await owner(); if (k.none) k = await owner(true); if (k.none) throw fail(409, 'no_owner'); byPassword(k);
      const ok = async () => typeof b.password === 'string' && b.password.length <= 200 && same(await hash(b.password, k.salt), k.hash);
      if (!await ok()) { const old = k.hash; if (now() - keyAt > 1000 && spare()) k = await owner(true); if (k.none) throw fail(409, 'no_owner'); if (k.hash === old || !await ok()) wrong(req, 'wrong_password'); }
      tries.delete(ip(req)); return json(req, { ok: true }, { headers: { 'set-cookie': session(k) } });
    },
    async logout(req) { return json(req, { ok: true }, { headers: { 'set-cookie': cookie('', 0) } }); },
  };
  // Khusus pemilik situs.
  const BOSS = {
    async blokir(req) {
      const b = await body(req); await editPeople(u => { const x = Object.hasOwn(u.list, String(b.uid)) && u.list[b.uid]; if (!x) throw fail(404, 'missing'); if (b.off) x.off = true; else delete x.off; return {}; });
      return json(req, { ok: true });
    },
    async password(req) {
      guard(req); const b = await body(req), k = await owner(true); byPassword(k); strong(b.next);
      if (typeof b.old !== 'string' || b.old.length > 200 || !same(await hash(b.old, k.salt), k.hash)) wrong(req, 'wrong_password');
      return json(req, { ok: true }, { headers: { 'set-cookie': session(await setPassword(b.next)) } });
    },
  };
  // Berlaku di ruang akun yang sedang masuk. R selalu ditentukan dari sesinya, bukan dari kiriman.
  const OWN = {
    async item(req, R) {
      const b = await body(req), it = clean(b.item), known = [num(b.base), ...list(b.sent, num, 40)];
      if (JSON.stringify(it).length > MAX_ITEM) throw fail(413, 'too_big');
      const out = await R.mutate(d => {
        const cur = d.items[it.id];
        if (cur && cur.updated === it.updated && JSON.stringify(cur) === JSON.stringify(it)) return { skip: true };
        if (cur && !known.includes(cur.updated) && content(cur) !== content(it)) {
          // Diubah juga di perangkat lain: yang lebih lama disimpan sebagai draft terpisah.
          const late = it.updated >= cur.updated, lose = late ? cur : it, id = now().toString(36) + randomBytes(4).toString('hex');
          d.items[id] = { ...lose, id, title: str((lose.title || 'Tanpa judul') + ' (versi lain)', 200), status: 'draft', vis: 'privat' };
          if (late) d.items[it.id] = it; return { forked: id };
        }
        d.items[it.id] = it; return {};
      });
      return json(req, { ok: true, forked: out.forked || null, use: await R.usage() });
    },
    async site(req, R) {
      const b = await body(req); let gone = [];
      await R.mutate(d => { const old = siteFiles(d); d.site = cleanSite(b); const keep = allFiles(d); gone = [...old.keys()].filter(k => !keep.has(k)); return { dropped: gone }; });
      await R.drop(gone); return json(req, { ok: true, use: await R.usage() });
    },
    async destroy(req, R) {
      const { id } = await body(req); let gone = [];
      await R.mutate(d => { const it = Object.hasOwn(d.items, String(id)) && d.items[id]; if (!it) { gone = []; return { skip: true }; } delete d.items[id]; const keep = allFiles(d); gone = [...files(it).keys()].filter(k => !keep.has(k)); return { dropped: gone }; });
      await R.drop(gone);
      return json(req, { ok: true, files: gone.length, use: await R.usage() });
    },
    // Akun lain bisa menghapus dirinya sendiri beserta seluruh isinya.
    async tutup(req, R) {
      if (!R.uid) throw fail(403, 'missing');
      const d = await R.pull(); await store.remove([R.DB, ...new Set([...allFiles(d).keys(), ...Object.keys(d.up || {})].map(k => R.at + 'f/' + k))]);
      // Jatah yang sudah terpakai tetap dihitung, supaya tidak bisa diulang dengan daftar lagi.
      await editPeople(u => { delete u.list[R.uid]; for (const b of u.blocks) if (b[0] === R.uid) b[0] = '-'; return {}; });
      rooms.delete(R.uid); return json(req, { ok: true }, { headers: { 'set-cookie': cookie('', 0) } });
    },
    async upload(req, R) {
      const b = await body(req), size = num(b.size); if (!size) throw fail(400, 'empty_file'); if (size < 0 || size > (R.uid ? GUEST.file : MAX_FILE)) throw fail(413, 'too_large');
      if (!R.uid) { const u = await R.usage(await R.pull()); if (u.bytes + size > u.maxBytes) throw fail(507, 'quota_bytes'); if (u.ops >= u.maxOps - 300) throw fail(429, 'quota_ops'); }
      const ext = (/\.([a-z0-9]{1,8})$/i.exec(str(b.name, 300))?.[1] || 'bin').toLowerCase(), id = `${randomBytes(16).toString('base64url')}.${ext}`;
      if (R.uid) {
        let old = [];
        await R.mutate(d => { d.up ||= {}; old = Object.keys(d.up).filter(k => d.up[k].at < now() - 3 * 864e5); for (const k of old) delete d.up[k]; d.up[id] = { size, at: now() }; return { cost: 1 }; });
        await R.drop(old);
      }
      return json(req, { id, url: await store.signPut(R.at + 'f/' + id, size) });
    },
  };

  return async function handle(req) {
    try {
      const u = new URL(req.url), r = u.searchParams.get('r') || u.pathname.replace(/^\/api\/?/, '');
      if (req.method === 'GET') { if (!Object.hasOwn(GET, r)) throw fail(404, 'missing'); return await GET[r](req, u); }
      if (req.method !== 'POST') throw fail(405, 'method');
      if (r === 'masuk') return await back(req); // dijaga state dan tanda tangan Google
      // Perintah cuma diterima dari halaman situs ini sendiri.
      const from = req.headers.get('origin'), host = req.headers.get('x-forwarded-host') || req.headers.get('host') || u.host;
      if (req.headers.get('x-rk') !== '1' || (from && new URL(from).host !== host)) throw fail(403, 'origin');
      if (Object.hasOwn(OPEN, r)) return await OPEN[r](req);
      const boss = Object.hasOwn(BOSS, r); if (!boss && !Object.hasOwn(OWN, r)) throw fail(404, 'missing');
      const me = await who(req); if (!me) throw fail(401, 'login');
      // Tab lama yang masih memakai akun sebelumnya tidak boleh menulis ke ruang akun yang baru masuk.
      const akun = req.headers.get('x-akun'); if (akun != null && akun !== (me.uid || 'utama')) throw fail(409, 'other_account');
      if (boss) { if (me.uid) throw fail(403, 'missing'); return await BOSS[r](req); }
      return await OWN[r](req, room(me.uid));
    } catch (e) {
      if (!e.status) console.error('gagal', e.name, e.message);
      return json(req, { code: e.status ? e.code : e.suspended ? 'suspended' : 'server' }, { status: e.status || 500 });
    }
  };
}
