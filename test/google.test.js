import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { createApp, GUEST } from '../lib/app.js';
import { google } from '../lib/google.js';
import { memoryStore } from '../dev/store.js';

const U = 'https://situs.test', ID = '123-abc.apps.googleusercontent.com', ME = 'pemilik@gmail.com', PW = 'kopi susu senja', CODE = 'ABCD-EFGH-JKLM-NPQR';
const A = generateKeyPairSync('rsa', { modulusLength: 2048 }), B = generateKeyPairSync('rsa', { modulusLength: 2048 });
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (c, { key = A.privateKey, h = {} } = {}) => { const t = b64({ alg: 'RS256', kid: 'satu', ...h }) + '.' + b64({ iss: 'https://accounts.google.com', aud: ID, sub: '1001', email: ME, email_verified: true, exp: Date.now() / 1000 + 3600, ...c }); return t + '.' + sign('RSA-SHA256', Buffer.from(t), key).toString('base64url'); };
const certs = async () => [{ ...A.publicKey.export({ format: 'jwk' }), kid: 'satu' }];
function site(store = memoryStore(), g = google({ id: ID, email: 'Pemilik@Gmail.com ', certs })) {
  const handle = createApp({ store, setupCode: CODE, google: g });
  const post = (r, b, cookie = '', h = {}) => handle(new Request(`${U}/api/${r}`, { method: 'POST', headers: { 'x-rk': '1', origin: U, cookie, ...h }, body: JSON.stringify(b) }));
  const data = async cookie => (await handle(new Request(U + '/api/data', { headers: { cookie } }))).json();
  const mentah = (path, cookie = '') => handle(new Request(U + path, { headers: { cookie } })), get = async (path, cookie) => (await mentah(path, cookie)).json();
  const start = async () => { const r = await handle(new Request(U + '/api/google')), q = new URL(r.headers.get('location')).searchParams; return { r, q, cookie: r.headers.get('set-cookie').split(';')[0] }; };
  const back = async (cookie, f) => { const r = await handle(new Request(U + '/api/masuk', { method: 'POST', headers: { origin: 'https://accounts.google.com', cookie, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(f).toString() })); return { to: r.headers.get('location'), s: r.status, k: r.headers.getSetCookie().find(c => c.startsWith('__Host-rk='))?.split(';')[0] }; };
  const masuk = async (c = {}, o) => { const s = await start(); return back(s.cookie, { state: s.q.get('state'), id_token: token({ nonce: s.q.get('nonce'), ...c }, o) }); };
  return { store, post, data, get, mentah, start, back, masuk };
}

test('google: tautan masuknya benar dan akun pemilik langsung jadi, tanpa kode', async () => {
  const c = site(), { r, q } = await c.start(); assert.equal(r.status, 303);
  assert.deepEqual([q.get('client_id'), q.get('redirect_uri'), q.get('response_type'), q.get('response_mode')], [ID, U + '/api/masuk', 'id_token', 'form_post']); assert.notEqual(q.get('state'), q.get('nonce'));
  for (const x of ['HttpOnly', 'Secure', 'SameSite=None']) assert.ok(r.headers.get('set-cookie').includes(x));
  let d = await c.data(''); assert.deepEqual([d.owner, d.setup, d.google, d.sandi], [false, false, true, false]);
  const m = await c.masuk(); assert.equal(m.to, '/#masuk-ok'); d = await c.data(m.k); assert.deepEqual([d.owner, d.sandi], [true, false]);
  assert.ok(!c.store.m.get('auth.json').data.toString().includes(ME));
  assert.equal((await (await c.post('setup', { code: CODE, password: PW })).json()).code, 'use_google');
  assert.equal((await (await c.post('login', { password: PW })).json()).code, 'use_google');
});
test('google: akun lain dan bukti palsu ditolak', async () => {
  const c = site(), no = async (to, ...a) => { const m = await c.masuk(...a); assert.equal(m.to, '/#masuk-' + to, JSON.stringify(a[0])); assert.equal(m.k, undefined); };
  await no('batal', { sub: undefined });
  await no('batal', {}, { key: B.privateKey }); await no('batal', {}, { h: { alg: 'none' } }); await no('batal', {}, { h: { alg: 'HS256' } }); await no('batal', {}, { h: { kid: 'dua' } });
  await no('batal', { aud: 'lain.apps.googleusercontent.com' }); await no('batal', { iss: 'https://jahat.test' }); await no('batal', { nonce: 'basi' }); await no('batal', { exp: 1 });
  const s = await c.start(), id_token = token({ nonce: s.q.get('nonce') }), state = s.q.get('state');
  assert.equal((await c.back('', { state, id_token })).to, '/#masuk-batal'); assert.equal((await c.back(s.cookie, { state: 'x', id_token })).to, '/#masuk-batal');
  assert.equal((await c.back(s.cookie, { state, error: 'access_denied' })).to, '/#masuk-batal'); assert.equal(c.store.m.has('auth.json'), false); assert.equal(c.store.m.has('users.json'), false);
  // Alamat pemilik yang belum dibuktikan Google tidak pernah membuka ruang pemilik.
  const luar = site(undefined, google({ id: ID, email: 'a@kantor.test', certs })), uid = async m => (await luar.data(m.k)).uid;
  assert.notEqual(await uid(await luar.masuk({ email: 'a@kantor.test' })), ''); assert.notEqual(await uid(await c.masuk({ email_verified: false }).then(async m => { assert.equal((await c.data(m.k)).admin, false); return luar.masuk({ email: 'a@kantor.test', sub: '9' }); })), '');
  assert.equal(await uid(await luar.masuk({ email: 'a@kantor.test', hd: 'kantor.test' })), '');
});
test('google: pindah dari kata sandi, isi dan sesi lama tetap, sandi mati setelah berhasil', async () => {
  const store = memoryStore(), lama = site(store, null), r = await lama.post('setup', { code: CODE, password: PW }), jar = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await lama.post('site', { nama: 'Punyaku' }, jar)).status, 200); const c = site(store);
  assert.equal((await c.data('')).sandi, true); assert.equal((await c.post('login', { password: PW })).status, 200);
  assert.equal((await c.masuk({ email: 'orang@gmail.com', sub: '2' })).to, '/#masuk-baru'); assert.equal((await c.data('')).sandi, true);
  const m = await c.masuk(); assert.equal((await c.data(m.k)).site.nama, 'Punyaku'); assert.equal((await c.data(jar)).owner, true);
  assert.equal((await c.post('login', { password: PW })).status, 403); assert.equal((await c.post('password', { old: PW, next: PW + '1' }, m.k)).status, 403);
  assert.equal((await site(store, null).post('login', { password: PW })).status, 200);
});
test('google: kalau server Google mati, pemilik diberi tahu dan tidak ada yang berubah', async () => {
  const c = site(undefined, google({ id: ID, email: ME, certs: async () => { throw new Error('mati'); } })); assert.equal((await c.masuk()).to, '/#masuk-gagal');
  assert.equal(google({ id: '', email: ME }), null); assert.equal(google({ id: ID, email: '' }), null);
});

const isi = (id, more = {}) => ({ id, type: 'tulisan', title: 'Judul ' + id, dek: '', ops: [{ insert: 'Isi\n' }], media: [], cover: null, tags: [], status: 'terbit', vis: 'privat', trash: 0, date: 1, created: 1, updated: 100, ...more });
async function dua() {
  const c = site(), a = await c.masuk({ name: 'Pemilik' }), b = await c.masuk({ email: 'budi@gmail.com', sub: '77', name: 'Budi' }); assert.equal(b.to, '/#masuk-baru');
  const j = async r => ({ s: r.status, ...(await r.json()) }), d = await c.data(b.k); return { ...c, a: a.k, b: b.k, uid: d.uid, d, kirim: async (k, r, x) => j(await c.post(r, x, k)) };
}
test('akun lain: ruangnya terpisah, tidak bisa membaca atau mengubah punya pemilik', async () => {
  const c = await dua(); assert.deepEqual([c.d.owner, c.d.admin, c.d.name, c.d.items.length], [true, false, 'Budi', 0]); assert.match(c.uid, /^[\w-]{16}$/);
  await c.kirim(c.a, 'item', { item: isi('rahasia1') }); await c.kirim(c.a, 'item', { item: isi('terbuka1', { vis: 'publik' }) }); const utama = c.store.m.get('db.json').etag;
  await c.kirim(c.b, 'item', { item: isi('rahasia1', { title: 'Punya Budi' }) }); await c.kirim(c.b, 'item', { item: isi('budi0001', { vis: 'publik' }) }); await c.kirim(c.b, 'destroy', { id: 'terbuka1' }); await c.kirim(c.b, 'site', { nama: 'Budi' });
  assert.equal(c.store.m.get('db.json').etag, utama); assert.deepEqual((await c.data(c.b)).items.map(x => x.title).sort(), ['Judul budi0001', 'Punya Budi']);
  const lihat = async (k, p) => { const r = await c.get('/api/data?p=' + p, k); return r.items.map(x => x.id); };
  assert.deepEqual(await lihat(c.b, 'utama'), ['terbuka1']); assert.deepEqual(await lihat('', c.uid), ['budi0001']); assert.deepEqual(await lihat(c.a, c.uid), ['budi0001']); assert.deepEqual((await c.data('')).items.map(x => x.id), ['terbuka1']);
  for (const p of ['zzzzzzzzzzzzzzzz', '../db', '__proto__']) assert.equal((await c.get('/api/data?p=' + encodeURIComponent(p), '')).lost, true);
  for (const [r, x] of [['password', { old: PW, next: PW }], ['blokir', { uid: c.uid, off: true }]]) assert.equal((await c.kirim(c.b, r, x)).s, 403);
  assert.equal((await c.get('/api/akun', c.b)).code, 'missing'); assert.equal((await c.get('/api/akun', '')).code, 'missing');
  const salah = c.b.replace(c.uid, 'A'.repeat(16)); assert.equal((await c.data(salah)).owner, false); assert.equal((await c.data(c.b.replace('.' + c.uid, ''))).owner, false);
  assert.equal((await c.kirim(c.a, 'tutup', {})).s, 403); assert.ok(c.store.m.has('db.json'));
});
test('akun lain: berkas di folder sendiri, berkas privat orang tidak terbuka', async () => {
  const c = await dua(), up = async k => (await c.kirim(k, 'upload', { name: 'a.jpg', size: 1000 })), x = await up(c.a), y = await up(c.b), foto = id => ({ id, thumb: id, name: 'a.jpg', mime: 'image/jpeg', size: 1000 });
  assert.ok(!x.url.includes('/u/')); assert.ok(y.url.includes(`/u/${c.uid}/f/${y.id}`));
  await c.kirim(c.a, 'item', { item: isi('fotoku01', { media: [foto(x.id)] }) }); await c.kirim(c.b, 'item', { item: isi('fotobudi', { media: [foto(y.id), foto(x.id)] }) });
  const f = async (id, k, p = '') => { const r = await c.mentah(`/api/f?id=${id}${p}`, k); return [r.status, r.headers.get('location') || '']; };
  const curi = await f(x.id, c.b); assert.ok(curi[0] === 404 || curi[1].includes(`/u/${c.uid}/`)); // cuma menunjuk foldernya sendiri
  assert.equal((await f(x.id, c.b, '&p=utama'))[0], 404); assert.equal((await f(y.id, c.a, '&p=' + c.uid))[0], 404); assert.equal((await f(y.id, '', '&p=' + c.uid))[0], 404);
  await c.kirim(c.b, 'item', { item: isi('fotobudi', { vis: 'publik', updated: 200, media: [foto(y.id)] }), base: 100 });
  assert.ok((await f(y.id, c.a, '&p=' + c.uid))[1].includes(`/u/${c.uid}/f/`));
});
test('akun lain: diblokir, dihapus, dan tab lama tidak salah ruang', async () => {
  const c = await dua(); await c.kirim(c.b, 'item', { item: isi('budi0001', { vis: 'publik' }) }); await c.kirim(c.a, 'item', { item: isi('punyaku1') });
  const l = await c.get('/api/akun', c.a); assert.deepEqual([l.list.length, l.list[0].email, l.list[0].uid], [1, 'budi@gmail.com', c.uid]);
  const tab = await c.post('item', { item: isi('nyasar01') }, c.b, { 'x-akun': 'utama' }); assert.equal((await tab.json()).code, 'other_account');
  assert.equal((await c.kirim(c.a, 'blokir', { uid: c.uid, off: true })).s, 200);
  assert.equal((await c.data(c.b)).owner, false); assert.equal((await c.kirim(c.b, 'item', { item: isi('budi0002') })).s, 401); assert.equal((await c.get('/api/data?p=' + c.uid, '')).lost, true); assert.equal((await c.masuk({ email: 'budi@gmail.com', sub: '77' })).to, '/#masuk-blokir');
  await c.kirim(c.a, 'blokir', { uid: c.uid, off: false }); assert.equal((await c.data(c.b)).items.length, 1);
  assert.equal((await c.kirim(c.b, 'tutup', {})).s, 200); assert.deepEqual([...c.store.m.keys()].filter(k => k.startsWith('u/')), []); assert.equal((await c.data(c.b)).owner, false);
  assert.equal((await c.data(c.a)).items.length, 1); assert.equal((await c.masuk({ email: 'budi@gmail.com', sub: '77' })).to, '/#masuk-baru');
});
test('akun lain: jatah simpan, berkas, dan jumlah akun dibatasi, pemilik tetap aman', async () => {
  const c = await dua(); let n = 0, r; for (; n < 500; n++) { r = await c.kirim(c.b, 'item', { item: isi('budi0001', { updated: 100 + n, title: 'v' + n }), base: 99 + n }); if (r.s !== 200) break; }
  assert.equal(r.code, 'quota_ops'); assert.ok(n >= 390 && n <= 400, String(n));
  const b2 = await c.masuk({ email: 'c@gmail.com', sub: '78' }); assert.equal((await c.kirim(b2.k, 'upload', { name: 'a.bin', size: GUEST.file + 1 })).code, 'too_large');
  assert.equal((await c.kirim(b2.k, 'upload', { name: 'a.bin', size: GUEST.file })).s, 200); assert.equal((await c.kirim(b2.k, 'upload', { name: 'a.bin', size: GUEST.file })).s, 200);
  assert.equal((await c.kirim(b2.k, 'upload', { name: 'a.bin', size: 1000 })).code, 'quota_bytes'); // belum disimpan pun tetap dihitung
  const writes = c.store.log.filter(x => x[0] === 'write' && (x[1] === 'users.json' || x[1].startsWith('u/'))).length; assert.ok(writes < 450, String(writes));
  assert.equal((await c.kirim(c.a, 'item', { item: isi('punyaku1') })).s, 200); const u = (await c.data(c.a)).use; assert.ok(u.maxOps < 2000 && u.maxOps >= 1000); assert.ok(u.maxBytes >= 5e8);
  for (let i = 0; i < GUEST.users; i++) r = await c.masuk({ email: `x${i}@gmail.com`, sub: 'x' + i }); assert.equal(r.to, '/#masuk-penuh'); assert.equal(r.k, undefined);
});
