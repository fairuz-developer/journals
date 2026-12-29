import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../lib/app.js';
import { memoryStore } from '../dev/store.js';

const CODE = 'ABCD-EFGH-JKLM-NPQR', PW = 'kopi susu senja', U = 'https://situs.test';
const F = c => c.repeat(22) + '.jpg';
const foto = (id, thumb) => ({ id, thumb, name: 'a.jpg', mime: 'image/jpeg', size: 1000, tsize: 100, w: 4, h: 3 });
const item = (id, more = {}) => ({ id, type: 'tulisan', title: 'Judul ' + id, dek: '', ops: [{ insert: 'Isi\n' }], media: [], cover: null, tags: [], fav: false, status: 'terbit', vis: 'privat', trash: 0, date: 1, created: 1, updated: 100, ...more });
function site(store = memoryStore(), opt = {}) {
  const handle = createApp({ store, setupCode: CODE, ...opt }), c = { store, jar: '' };
  c.raw = (path, o = {}) => handle(new Request(U + path, o));
  c.get = async (path, jar = c.jar) => { const r = await c.raw(path, { headers: { cookie: jar } }); return { s: r.status, h: r.headers, j: r.headers.get('content-type')?.includes('json') ? await r.json() : null }; };
  c.post = async (r, body, h = {}) => { const x = await c.raw('/api/' + r, { method: 'POST', headers: { 'content-type': 'application/json', 'x-rk': '1', origin: U, cookie: c.jar, ...h }, body: JSON.stringify(body) }); const k = x.headers.get('set-cookie'); if (k) c.jar = k.split(';')[0]; return { s: x.status, j: await x.json(), k }; };
  return c;
}
async function ready(...a) { const c = site(...a); assert.equal((await c.post('setup', { code: CODE, password: PW })).s, 200); return c; }

test('pasang sandi pertama: kode wajib benar dan cuma berlaku sekali', async () => {
  const c = site(); assert.equal((await c.get('/api/data')).j.setup, true);
  assert.deepEqual((await c.post('setup', { code: 'SALAH', password: PW })).j, { code: 'wrong_code' });
  assert.deepEqual((await c.post('setup', { code: CODE, password: 'pendek' })).j, { code: 'weak' });
  const r = await c.post('setup', { code: CODE.toLowerCase().replaceAll('-', ' '), password: PW }); assert.equal(r.s, 200);
  for (const x of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(r.k.includes(x), x);
  assert.equal((await c.post('setup', { code: CODE, password: 'sandi orang lain' })).j.code, 'already');
  assert.equal((await c.get('/api/data')).j.owner, true); assert.equal((await c.get('/api/data', '')).j.setup, false);
  assert.ok(!c.store.m.get('auth.json').data.toString().includes(PW));
  const none = site(undefined, { setupCode: '' }); assert.equal((await none.post('setup', { code: '', password: PW })).j.code, 'no_code');
});
test('masuk: sandi salah ditolak lalu dikunci sementara', async () => {
  const c = await ready(); c.jar = '';
  for (let i = 0; i < 5; i++) assert.equal((await c.post('login', { password: 'salah sekali ' + i })).j.code, 'wrong_password');
  assert.equal((await c.post('login', { password: PW })).j.code, 'slow_down');
  assert.equal((await c.post('login', { password: PW }, { 'x-real-ip': '9.9.9.9' })).s, 200); assert.equal((await c.get('/api/data')).j.owner, true);
});
test('cookie palsu, kedaluwarsa, atau dari sandi lama tidak berlaku', async () => {
  let t = 1e12; const c = await ready(undefined, { now: () => t }), old = c.jar;
  assert.equal((await c.get('/api/data', old.slice(0, -2) + 'xx')).j.owner, false);
  assert.equal((await c.get('/api/data', old.replace(/=\d+/, '=9999999999999'))).j.owner, false);
  assert.equal((await c.post('password', { old: 'bukan ini sandinya', next: 'sandi baru sekali' })).s, 401);
  assert.equal((await c.post('password', { old: PW, next: 'sandi baru sekali' })).s, 200);
  assert.equal((await c.get('/api/data', old)).j.owner, false); assert.equal((await c.get('/api/data')).j.owner, true);
  t += 181 * 864e5; assert.equal((await c.get('/api/data')).j.owner, false);
});
test('tamu tidak bisa mengubah apa pun, dan perintah dari situs lain ditolak', async () => {
  const c = await ready(), jar = c.jar; await c.post('item', { item: item('aaaa') }); const before = c.store.m.get('db.json').etag; c.jar = '';
  for (const [r, b] of [['item', { item: item('bbbb') }], ['site', { nama: 'x' }], ['destroy', { id: 'aaaa' }], ['upload', { name: 'a.jpg', size: 9 }], ['password', { old: PW, next: PW }]]) assert.equal((await c.post(r, b)).j.code, 'login', r);
  c.jar = jar;
  assert.equal((await c.post('destroy', { id: 'aaaa' }, { origin: 'https://jahat.test' })).j.code, 'origin');
  assert.equal((await c.post('destroy', { id: 'aaaa' }, { 'x-rk': '' })).j.code, 'origin');
  assert.equal(c.store.m.get('db.json').etag, before);
  for (const r of ['constructor', '__proto__', 'toString']) { assert.equal((await c.post(r, {})).s, 404); assert.equal((await c.get('/api/' + r)).s, 404); }
});
test('tamu cuma melihat item publik yang terbit, termasuk berkasnya', async () => {
  const c = await ready();
  await c.post('item', { item: item('privat01', { media: [foto(F('p'), F('q'))] }) });
  await c.post('item', { item: item('publik01', { vis: 'publik', cover: foto(F('c')), ops: [{ insert: { foto: foto(F('o'), F('t')) } }] }) });
  await c.post('item', { item: item('draft001', { vis: 'publik', status: 'draft', media: [foto(F('d'))] }) });
  await c.post('item', { item: item('sampah01', { vis: 'publik', trash: 5, media: [foto(F('s'))] }) });
  const g = (await c.get('/api/data', '')).j; assert.deepEqual(g.items.map(x => x.id), ['publik01']); assert.equal(g.use, undefined);
  for (const x of ['c', 'o', 't']) assert.equal((await c.get('/f/' + F(x) + '?r=f&id=' + F(x), '')).s, 302, x);
  for (const x of ['p', 'q', 'd', 's']) { assert.equal((await c.get(`/api?r=f&id=${F(x)}`, '')).s, 404, x); assert.equal((await c.get(`/api?r=f&raw=1&id=${F(x)}`, '')).s, 404, x); assert.equal((await c.get(`/api?r=f&id=${F(x)}`)).s, 302, x); }
  for (const bad of ['../auth.json', 'auth.json', 'db.json', '']) assert.equal((await c.get('/api?r=f&id=' + encodeURIComponent(bad))).s, 404);
  await c.post('item', { item: item('publik01', { updated: 200 }), base: 100 }); assert.equal((await c.get(`/api?r=f&id=${F('c')}`, '')).s, 404);
});
test('dua perangkat: versi yang bentrok disimpan, tidak ada yang hilang', async () => {
  const a = await ready(), b = site(a.store); b.jar = a.jar;
  await a.post('item', { item: item('sama0001'), base: 0 }); await b.get('/api/data');
  assert.equal((await a.post('item', { item: item('sama0001', { title: 'Dari laptop', updated: 200 }), base: 100 })).j.forked, null);
  assert.ok((await b.post('item', { item: item('sama0001', { title: 'Dari HP', updated: 300 }), base: 100 })).j.forked);
  assert.ok((await a.post('item', { item: item('sama0001', { title: 'Ketikan lama', updated: 150 }), base: 100 })).j.forked);
  const t = (await a.get('/api/data')).j.items.map(x => [x.title, x.vis]); assert.equal(t.length, 3);
  assert.deepEqual(t.find(x => x[0] === 'Dari HP'), ['Dari HP', 'privat']); assert.ok(t.some(x => x[0] === 'Dari laptop (versi lain)')); assert.ok(t.some(x => x[0] === 'Ketikan lama (versi lain)'));
  // Kiriman ulang karena jawaban sebelumnya tidak sampai: bukan bentrok, dan tidak menulis dua kali.
  const n = a.store.log.filter(x => x[0] === 'write').length; await a.post('item', { item: item('sama0001', { title: 'Dari HP', updated: 300 }), base: 100 }); assert.equal(a.store.log.filter(x => x[0] === 'write').length, n);
  assert.equal((await b.post('item', { item: item('sama0001', { title: 'Lanjut', updated: 400 }), base: 100, sent: [300] })).j.forked, null);
});
test('banyak simpanan bersamaan dari tiga server: semuanya masuk', async () => {
  const a = await ready(); a.store.delay = 6; const s = [a, site(a.store), site(a.store)]; s.forEach(x => { x.jar = a.jar; });
  const r = await Promise.all(Array.from({ length: 24 }, async (_, i) => { for (let n = 0; n < 6; n++) { const x = await s[i % 3].post('item', { item: item('ramai' + String(i).padStart(3, '0')) }); if (x.s === 200) return 200; if (i % 2) await s[i % 3].get('/api/data'); } return 0; }));
  assert.ok(r.every(x => x === 200)); a.store.delay = 0; assert.equal((await a.get('/api/data')).j.items.length, 24);
});
test('hapus permanen cuma membuang berkas yang tidak dipakai item lain', async () => {
  const c = await ready(), ada = ['x', 'y', 'z']; ada.forEach(k => c.store.m.set('f/' + F(k), { data: Buffer.from(k), etag: k, type: 'image/jpeg' }));
  await c.post('item', { item: item('satu0001', { media: [foto(F('x'), F('y')), foto(F('z'))] }) }); await c.post('item', { item: item('dua00001', { cover: foto(F('z')) }) });
  assert.equal((await c.post('destroy', { id: 'satu0001' })).j.files, 2); assert.deepEqual(ada.map(k => c.store.m.has('f/' + F(k))), [false, false, true]);
});
test('data dibersihkan, berkas unduhan aman, dan batas dijaga', async () => {
  let t = 1e12; const c = await ready(undefined, { now: () => t });
  await c.post('item', { item: { ...item('kotor001'), type: 'aneh', evil: 1, media: [{ id: '../db.json' }, null], ops: [{ insert: { skrip: 1 } }, { insert: 'a', attributes: { bold: true, x: { y: 1 } } }], tags: ['a', '', 5] } });
  const [x] = (await c.get('/api/data')).j.items; assert.equal(x.evil, undefined); assert.equal(x.type, 'tulisan'); assert.deepEqual([x.media, x.tags, x.ops], [[], ['a'], [{ insert: 'a', attributes: { bold: true } }]]);
  assert.equal((await c.post('item', { item: item('__') })).s, 400); assert.equal((await c.post('item', { item: item('besar001', { ops: [{ insert: 'x'.repeat(1.1e6) }] }) })).s, 413);
  assert.equal((await c.post('upload', { name: 'a.zip', size: 101 * 1024 * 1024 })).j.code, 'too_large');
  const up = (await c.post('upload', { name: 'Lagu Aku.MP3', size: 5 })).j; assert.match(up.id, /^[\w-]{22}\.mp3$/);
  c.store.m.set('f/' + up.id, { data: Buffer.from('halo'), etag: 'e', type: 'audio/mpeg' });
  const r = await c.raw(`/api?r=f&raw=1&id=${up.id}&n=${encodeURIComponent('lagu "é"\r\n.mp3')}`, { headers: { cookie: c.jar } }); assert.equal(await r.text(), 'halo'); assert.match(r.headers.get('content-disposition'), /^attachment; filename="lagu _____\.mp3"/); assert.match(r.headers.get('content-security-policy'), /sandbox/);
  // Kuota: hitungan 30 hari terakhir, berhenti sebelum Vercel mengunci, lalu pulih sendiri.
  const d = JSON.parse(c.store.m.get('db.json').data); d.ops = { [new Date(t).toISOString().slice(0, 10)]: 1960 }; c.store.m.set('db.json', { data: Buffer.from(JSON.stringify(d)), etag: 'baru', type: '' });
  const c2 = site(c.store, { now: () => t }); c2.jar = c.jar; assert.equal((await c2.post('item', { item: item('kuota001') })).j.code, 'quota_ops'); assert.equal((await c2.post('upload', { name: 'a.jpg', size: 5 })).j.code, 'quota_ops');
  t += 32 * 864e5; assert.equal((await c2.post('item', { item: item('kuota001') })).s, 200); assert.ok([...c.store.m.keys()].some(k => k.startsWith('cadangan/')));
});
test('penyimpanan mati: jawabannya gagal, bukan data kosong, lalu pulih', async () => {
  const c = await ready(); await c.post('item', { item: item('tahan001') }); const c2 = site(c.store); c2.jar = c.jar;
  c.store.down = true; assert.equal((await c2.get('/api/data')).s, 500); assert.equal((await c2.get('/api/data', '')).s, 500); assert.equal((await c.post('item', { item: item('tahan002') })).s, 500);
  c.store.down = false; assert.equal((await c.post('item', { item: item('tahan002') })).s, 200); assert.equal((await c2.get('/api/data')).j.items.length, 2);
});
test('cache CDN telat: item yang baru publik langsung bisa dibuka lewat link, tanpa menghabiskan kuota', async () => {
  let t = 1e12; const now = () => t, a = await ready(undefined, { now }), b = site(a.store, { now }); a.store.lag = 6e4;
  await a.post('item', { item: item('baru0001', { media: [foto(F('n'))] }) }); assert.equal((await b.get('/api/data')).j.items.length, 0);
  await a.post('item', { item: item('baru0001', { vis: 'publik', updated: 200, media: [foto(F('n'))] }), base: 100 }); t += 11000;
  assert.equal((await b.get(`/api?r=f&id=${F('n')}`)).s, 302); assert.equal((await site(a.store, { now }).get('/api/data?r=data&id=baru0001')).j.items.length, 1);
  const n = () => a.store.log.filter(x => x[0] === 'read').length, before = n(); for (let i = 0; i < 200; i++) { t += 1000; await b.get(`/api?r=f&id=${F('z')}`); await b.get('/api/data?r=data&id=tidakada' + i, '__Host-rk=9999999999999.' + 'x'.repeat(43)); await b.post('setup', { code: 'x', password: PW }, { 'x-real-ip': String(i) }); await b.post('login', { password: 'salah ' + i }, { 'x-real-ip': String(i) }); }
  assert.ok(n() - before <= 30, 'baca langsung: ' + (n() - before));
});
test('sandi baru langsung berlaku di server lain', async () => {
  let t = 1e12; const now = () => t, a = site(undefined, { now }), b = site(a.store, { now }); await b.get('/api/data'); t += 2000;
  await a.post('setup', { code: CODE, password: PW }); assert.equal((await b.get('/api/data', a.jar)).j.owner, true); t += 2000;
  await a.post('password', { old: PW, next: 'sandi baru sekali' }); assert.equal((await b.get('/api/data', a.jar)).j.owner, true); t += 2000;
  await a.post('password', { old: 'sandi baru sekali', next: 'sandi ketiga nih' }); assert.equal((await b.post('login', { password: 'sandi ketiga nih' })).s, 200);
});
test('lupa sandi: auth.json dihapus, server yang masih hangat langsung menawarkan sandi baru', async () => {
  let t = 1e12; const now = () => t, c = await ready(undefined, { now }), old = c.jar; await c.post('item', { item: item('tetap001') }); c.store.m.delete('auth.json'); c.jar = ''; t += 5000;
  assert.equal((await c.get('/api/data?r=data&siap=1')).j.setup, true); assert.equal((await c.get('/api/data', old)).j.owner, false);
  assert.equal((await c.post('setup', { code: CODE, password: 'sandi pengganti' })).s, 200); assert.equal((await c.get('/api/data')).j.items.length, 1); assert.equal((await c.get('/api/data', old)).j.owner, false);
  c.store.m.delete('auth.json'); t += 5000; assert.equal((await c.post('login', { password: 'coba coba saja' })).j.code, 'no_owner');
});

test('bentuk tulisan dan jenis karya disimpan, yang ngawur dibuang, item lama tidak berubah', async () => {
  const c = await ready();
  for (const [id, jenis, want] of [['aaaa', 'puisi', 'puisi'], ['bbbb', 'naskah', 'naskah'], ['cccc', '<script>', undefined], ['dddd', undefined, undefined]]) {
    assert.equal((await c.post('item', { item: item(id, jenis ? { jenis } : {}) })).s, 200);
    const x = (await c.get('/api/data')).j.items.find(x => x.id === id); assert.equal(x.jenis, want); assert.equal('jenis' in x, !!want);
  }
  const old = (await c.get('/api/data')).j.items.find(x => x.id === 'dddd'), tag = c.store.m.get('db.json').etag;
  assert.equal((await c.post('item', { item: old, base: old.updated })).s, 200); assert.equal(c.store.m.get('db.json').etag, tag);
});
test('foto profil: tamu boleh lihat, foto lama ikut terhapus saat diganti', async () => {
  const c = await ready(), put = k => c.store.m.set('f/' + k, { data: Buffer.from('x'), type: 'image/jpeg', etag: k });
  for (const k of ['a', 'b', 'k']) put(F(k));
  await c.post('item', { item: item('privat01', { media: [foto(F('k'))] }) });
  assert.equal((await c.post('site', { nama: 'Meja', judul: 'J', dek: '', penulis: 'Rani', peran: 'Penulis', foto: foto(F('a'), F('b')) })).s, 200);
  const g = (await c.get('/api/data', '')).j.site; assert.equal(g.penulis, 'Rani'); assert.equal(g.foto.id, F('a'));
  assert.equal((await c.raw('/api/f?id=' + F('a'))).status, 302); assert.equal((await c.raw('/api/f?id=' + F('k'))).status, 404);
  await c.post('site', { nama: 'Meja', judul: 'J', dek: '', foto: foto(F('k')) });
  assert.ok(!c.store.m.has('f/' + F('a'))); assert.ok(!c.store.m.has('f/' + F('b'))); assert.ok(c.store.m.has('f/' + F('k')));
  await c.post('site', { nama: 'Meja', judul: 'J', dek: '' }); assert.ok(c.store.m.has('f/' + F('k')), 'masih dipakai tulisan');
});

test('buku, ide, dan target selalu privat dan bentuknya dirapikan', async () => {
  const c = await ready(), pub = { status: 'terbit', vis: 'publik' };
  await c.post('item', { item: item('buku-satu', { ...pub, type: 'buku', cover: foto(F('b')), buku: { penulis: 'A', kategori: 'Fiksi', rak: 'aneh', hal: 200, sampai: 900, nilai: 9, ulasan: 'Bagus', kutip: [{ id: 'kutip1', t: 'x', isi: 'Kalimat', hal: 3, at: 5 }, { id: 'kutip2', isi: ' ' }, null], liar: 1 } }) });
  await c.post('item', { item: item('ide-satu', { ...pub, type: 'ide', jadwal: '2026-12-31' }) });
  await c.post('item', { item: item('target-bulanan', { ...pub, type: 'target', target: { tulisan: 4.4, kata: -5 } }) });
  await c.post('item', { item: item('tulisan-terjadwal', { ...pub, jadwal: '2026-12-30' }) });
  await c.post('item', { item: item('jadwal-ngawur', { jadwal: '2026-13-40' }) });
  const own = Object.fromEntries((await c.get('/api/data')).j.items.map(x => [x.id, x]));
  assert.deepEqual(own['buku-satu'].buku, { penulis: 'A', kategori: 'Fiksi', rak: 'ingin', hal: 200, sampai: 200, nilai: 5, mulai: 0, selesai: 0, ulasan: 'Bagus', kutip: [{ id: 'kutip1', t: 'kutipan', isi: 'Kalimat', hal: 3, at: 5 }] });
  assert.equal(own['ide-satu'].jadwal, '2026-12-31'); assert.deepEqual(own['target-bulanan'].target, { tulisan: 4, kata: 0 }); assert.ok(!('jadwal' in own['jadwal-ngawur']));
  for (const k of ['buku-satu', 'ide-satu', 'target-bulanan']) assert.deepEqual([own[k].status, own[k].vis], ['draft', 'privat']);
  const g = (await c.get('/api/data', '')).j.items; assert.deepEqual(g.map(x => x.id), ['tulisan-terjadwal']); assert.ok(!('jadwal' in g[0]));
  assert.equal((await c.get('/api?r=f&id=' + F('b'), '')).s, 404); assert.equal((await c.get('/api?r=f&id=' + F('b'))).s, 302);
});
test('catatan buku yang diubah di dua perangkat tidak saling menimpa', async () => {
  const c = await ready(), b = (isi, updated) => item('buku-dua', { type: 'buku', updated, buku: { kutip: [{ id: 'kutip1', isi }] } });
  await c.post('item', { item: b('awal', 100) }); await c.post('item', { item: b('laptop', 200), base: 100 });
  assert.ok((await c.post('item', { item: b('hp', 300), base: 100 })).j.forked);
  assert.deepEqual((await c.get('/api/data')).j.items.map(x => x.buku.kutip[0].isi).sort(), ['hp', 'laptop']);
});
