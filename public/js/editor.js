// Editor: bentuk tulisan, foto dan video di dalam tulisan, simpan otomatis, dikte, impor DOCX/MD/TXT.
import { S, put, upload, why, esc, blob, ns, idFrom, baseOf, setBase, mimeOf, kind, embed, fromMarkdown, ext, wordsOf, textOf } from './store.js';
import { icon } from './art.js';
import { $, $$, ask, open, hd, toast, lib, LIB, pic, clock, dkey, mediaOf } from './ui.js';
import { BENTUK, KARYA, POEM, jenisOf, info, guess } from './jenis.js';

const KEY = () => ns('draf:');
let q = null, it = null, tSave, tLocal, dirty = false, saving = false, rec = false, since = 0, lastSend = 0, unlock = null, anchor = null, spot = null, pend = [], queue = [];
export const editing = () => it?.id || null;

// Berkas yang sudah dipilih di beranda, dipasang begitu editornya siap.
export const later = files => { queue = [...files]; };

const local = { get: id => { try { return JSON.parse(localStorage.getItem(KEY() + id)); } catch { return null; } }, set: x => { try { localStorage.setItem(KEY() + x.id, JSON.stringify({ ...x, _base: baseOf(x.id) })); } catch { /* penuh atau diblokir */ } }, del: id => { try { localStorage.removeItem(KEY() + id); } catch { /* sama */ } } };

// Ketikan yang belum sempat terkirim (mis. koneksi putus) dikirim lagi saat halaman dibuka.
export function rescue() {
  let keys = []; try { keys = Object.keys(localStorage).filter(k => k.startsWith(KEY())); } catch { return; }
  for (const k of keys) {
    const d = local.get(k.slice(KEY().length)), s = S.items.find(x => x.id === d?.id);
    if (!d || d.id === it?.id) continue;
    if (s && (s.updated === d.updated || (s.updated > d.updated && d._base == null))) { local.del(d.id); continue; }
    // Kalau tulisan ini lagi dibuka di tab lain, biarkan tab itu yang mengirim.
    const { _base, ...x } = d, go = () => put(x, { keep: true, from: _base }).then(() => local.del(d.id), () => {});
    navigator.locks ? navigator.locks.request('rk:' + d.id, { ifAvailable: true }, l => l && go()) : go();
  }
}

export const blank = (type = 'tulisan', more = {}) => ({ type, title: '', dek: '', ops: [], media: [], cover: null, tags: [], fav: false, status: 'draft', vis: 'privat', trash: 0, date: Date.now(), created: Date.now(), updated: 0, ...more });
const empty = x => !x.title.trim() && !x.dek.trim() && !textOf(x) && !x.media.length && !x.cover && !(x.ops || []).some(o => typeof o.insert === 'object');

let ready;
function quill() {
  return ready ??= (async () => {
    if (!$('#qcss')) document.head.prepend(Object.assign(document.createElement('link'), { id: 'qcss', rel: 'stylesheet', href: LIB.quillCss }));
    await lib(LIB.quill);
    const Q = window.Quill, BE = Q.import('blots/block/embed');
    for (const n of ['foto', 'klip', 'berkas', 'garis']) {
      class B extends BE {
        static create(v) { const e = super.create(); e.setAttribute('contenteditable', 'false'); e.dataset.v = JSON.stringify(v); e.innerHTML = embed[n](v); return e; }
        static value(e) { try { return JSON.parse(e.dataset.v); } catch { return true; } }
      }
      B.blotName = n; B.tagName = 'DIV'; B.className = 'x-' + n; Q.register(B, true);
    }
    return Q;
  })().catch(e => { ready = null; throw e; });
}

const TOOLS = [['x:foto', icon('image') + '<span>Foto / video</span>', 'Sisipkan foto atau video', 'prime'], ['x:file', icon('file'), 'Sisipkan PDF, audio, atau berkas lain'], ['x:dikte', icon('mic'), 'Dikte suara'], 0, ['bold', '<b>B</b>', 'Tebal'], ['italic', '<i>I</i>', 'Miring'], ['link', icon('link'), 'Tautan', 'adv'], 0, ['header:2', 'H1', 'Judul bagian', 'adv'], ['header:3', 'H2', 'Subjudul', 'adv'], ['blockquote', icon('quote'), 'Kutipan'], ['list:bullet', icon('bullet'), 'Daftar', 'adv'], ['list:ordered', icon('num'), 'Daftar bernomor', 'adv'], ['list:unchecked', icon('check'), 'Daftar centang', 'adv'], ['code-block', icon('code'), 'Kode', 'adv'], ['x:garis', icon('minus'), 'Garis pemisah']];

export function editorHtml(x) {
  return `<header class="top edtop"><div class="tl"><button class="k" data-act="ed-back" aria-label="Kembali">${icon('back')}</button><span id="e-state" role="status"></span></div>
    <div class="tools"><button class="k" data-act="ed-fokus" aria-label="Mode fokus" title="Mode fokus" aria-pressed="false">${icon('expand')}</button><button class="k narrow" data-act="ed-props" aria-label="Pengaturan tulisan">${icon('tune')}</button><button class="k" data-act="ed-trash" aria-label="Hapus" title="Hapus">${icon('trash')}</button><button class="cta" data-act="ed-done">${x.status === 'terbit' ? 'Selesai' : 'Terbitkan'}<i>${icon('arrow')}</i></button></div></header>
    <div class="edgrid"><div class="paper" id="e-paper">
    <div id="e-tools" role="toolbar" aria-label="Format">${TOOLS.map(t => t ? `<button class="${t[3] || ''}" data-f="${t[0]}" aria-label="${t[2]}" title="${t[2]}" ${t[0] === 'x:dikte' && !S.dictation ? 'hidden' : ''}>${t[1]}</button>` : '<hr>').join('')}</div>
    <div class="ed"><textarea id="e-title" rows="1" aria-label="Judul" maxlength="200"></textarea>
    <textarea id="e-dek" rows="1" aria-label="Kalimat pembuka" maxlength="1200"></textarea>
    <div id="e-media"></div><div id="e-strip"></div>
    <div id="e-body"><p class="edload">Menyiapkan editor…</p></div></div></div>
    <aside class="props" id="e-props" aria-label="Pengaturan">
      <div class="f" id="e-kind"></div>
      <div class="f">Siapa yang bisa lihat<div class="seg">${[['privat', 'Hanya kamu', 'lock'], ['publik', 'Siapa pun', 'globe']].map(([v, l, i]) => `<label><input type="radio" name="e-vis" value="${v}" ${x.vis === v ? 'checked' : ''}><span>${icon(i)}${l}</span></label>`).join('')}</div><small id="e-vis-note"></small></div>
      <div class="f">Sampul<button class="edcover" data-act="ed-cover" id="e-cover"></button><small id="e-cover-note"></small></div>
      <label class="f">Topik<input id="e-tags" value="${esc((x.tags || []).join(', '))}" placeholder="perjalanan, rindu, kerja" list="taglist" autocomplete="off"><small>Pisahkan dengan koma.</small></label>
      <label class="f">Tanggal<input id="e-date" type="date" value="${dkey(x.date)}"></label>
      <label class="f">Rencana terbit<input id="e-jadwal" type="date" value="${x.jadwal || ''}"><small>Muncul di kalender Rencana sampai tulisannya terbit.</small></label>
      <div class="f">Simpan di<div class="seg">${[['tulisan', 'Tulisan', 'text'], ['karya', 'Karya', 'frame'], ...(x.type === 'foto' ? [['foto', 'Album', 'image']] : [])].map(([v, l, i]) => `<label><input type="radio" name="e-type" value="${v}" ${x.type === v ? 'checked' : ''}><span>${icon(i)}${l}</span></label>`).join('')}</div></div>
      <button class="line phone" data-act="ed-trash">${icon('trash')}Hapus</button>
    </aside></div>
    <input type="file" id="e-file" multiple hidden>`;
}

const visNote = () => { const n = $('#e-vis-note'); if (n) n.textContent = it.vis === 'publik' ? 'Setelah terbit, siapa pun yang membuka situs ini bisa membacanya.' : 'Cuma kelihatan setelah kamu masuk.'; };
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
const state = s => { const e = $('#e-state'); if (e) e.textContent = s; };
const drawCover = () => { const c = $('#e-cover'); if (!c) return; c.innerHTML = pic(it, { morph: false }) + `<span>${it.cover ? 'Ganti' : 'Pilih foto lain'}</span>`; $('#e-cover-note').textContent = it.cover ? '' : mediaOf(it).length ? 'Otomatis dari foto pertama.' : 'Otomatis. Foto pertama di tulisan jadi sampulnya.'; };

// Pilihan bentuk, dan tampilan editor yang mengikuti bentuknya.
function drawKind() {
  const k = $('#e-kind'); if (!k) return; const karya = it.type === 'karya', L = karya ? KARYA : BENTUK, j = jenisOf(it);
  k.hidden = it.type === 'foto';
  k.innerHTML = `${karya ? 'Jenis karya' : 'Bentuk tulisan'}<div class="kinds">${Object.entries(L).map(([v, o]) => `<label><input type="radio" name="e-jenis" value="${v}" ${j === v ? 'checked' : ''}><span>${icon(o.i)}${o.n}</span></label>`).join('')}</div><small id="e-kind-note"></small>`;
  shape();
}
function shape() {
  const j = jenisOf(it), o = info(it), karya = it.type === 'karya', b = BENTUK[j]; $('#e-paper').dataset.jenis = j;
  $('#e-title').placeholder = karya ? 'Nama karyanya' : b?.t || 'Judul'; $('#e-dek').placeholder = karya ? 'Satu kalimat tentang karya ini' : POEM.has(j) ? 'Persembahan atau catatan kecil (boleh dikosongkan)' : 'Satu kalimat pembuka (boleh dikosongkan)';
  const n = $('#e-kind-note'); if (n) n.textContent = o.d || 'Pilih bentuknya, tampilannya menyesuaikan.';
  if (q) q.root.dataset.placeholder = karya ? 'Ceritakan di balik karya ini…' : b?.ph || 'Ceritakan di sini…';
}

// Lampiran (karya dan album lama): kisi berkas dengan keterangan.
const drawMedia = () => {
  const m = $('#e-media'); if (!m) return;
  if (it.type === 'tulisan' && !it.media.length) { m.innerHTML = ''; return; }
  m.innerHTML = `<div class="media">${it.media.map((x, i) => `<div class="mitem"><div class="pic">${x.thumb || kind(x.mime) === 'foto' ? `<img src="${blob(x.thumb || x.id)}" alt="">` : `<span class="ftype">${esc(x.name.split('.').pop().slice(0, 5))}</span>`}<button class="k" data-act="ed-unmedia" data-i="${i}" aria-label="Lepas ${esc(x.name)}">${icon('x')}</button></div><input data-cap="${i}" value="${esc(x.cap || '')}" placeholder="Keterangan" aria-label="Keterangan ${esc(x.name)}"></div>`).join('')}<label class="addtile pick">${icon('plus')}Tambah berkas<input type="file" id="e-more" multiple></label></div>`;
};
// Foto dan video yang ada di dalam tulisan, lengkap dengan kemajuan unggahannya.
let stripSig = '';
const inBody = () => (it.ops || []).flatMap(o => o.insert?.foto ? [{ m: o.insert.foto, foto: true }] : o.insert?.klip ? [{ m: o.insert.klip }] : []);
function drawStrip(force) {
  const s = $('#e-strip'); if (!s) return; const l = inBody(), sig = it.type + l.map(x => x.m.id).join() + '|' + pend.map(p => p.name).join(); if (!force && sig === stripSig) return; stripSig = sig;
  const pick = '<input type="file" id="e-foto" accept="image/*,video/*" multiple aria-label="Pilih foto atau video">';
  if (it.type !== 'tulisan' && !l.length && !pend.length) { s.innerHTML = ''; return; }
  s.innerHTML = !l.length && !pend.length ? `<label class="addph pick"><span class="k dark">${icon('image')}</span><span><b>Tambah foto atau video</b><small>Pilih, tarik ke tulisan, atau tempel. Bisa banyak sekaligus.</small></span>${pick}</label>`
    : `<div class="thumbs">${l.map(({ m, foto }, i) => `<button data-act="ed-goto" data-i="${i}" aria-label="Ke ${foto ? 'foto' : 'video'} ${i + 1}">${foto || m.thumb ? `<img src="${blob(m.thumb || m.id)}" alt="">` : ''}${foto ? '' : `<i>${icon('play')}</i>`}</button>`).join('')}${pend.map((p, i) => `<span class="up">${p.url ? `<img src="${p.url}" alt="">` : `<b>${esc(p.name.split('.').pop().slice(0, 5))}</b>`}<em data-p="${i}">${p.pct ? p.pct + '%' : 'Antre'}</em></span>`).join('')}<label class="pick add" title="Tambah foto atau video">${icon('plus')}${pick}</label></div>`;
}

function touch() {
  if (!it) return;
  if (!dirty) since = Date.now(); dirty = true; it.updated = Date.now();
  clearTimeout(tLocal); tLocal = setTimeout(() => { if (it && dirty && !empty(it)) { local.set(it); if (!saving) state('Aman di perangkat ini'); } }, 250);
  // Tiap ketikan langsung aman di perangkat. Ke server dikirim lebih jarang, karena kuota gratisnya 2.000 kali sebulan.
  const now = Date.now(); clearTimeout(tSave); tSave = setTimeout(flush, now - since > 90000 ? 0 : Math.max(5000, lastSend + 45000 - now));
}
export async function flush() {
  clearTimeout(tSave); if (!it || !dirty) return true;
  if (empty(it)) { dirty = false; state(''); return true; }
  const snap = structuredClone(it); local.set(snap); dirty = false; saving = true; lastSend = Date.now(); state('Menyimpan…');
  try {
    await put(snap, { keep: true }); const l = local.get(snap.id); if (!l || l.updated <= snap.updated) local.del(snap.id);
    if (it?.id === snap.id && !dirty) state(`Tersimpan ${clock(Date.now())}, ${wordsOf(it)} kata`);
    return true;
  } catch (e) {
    if (it?.id === snap.id) { dirty = true; state('Belum tersimpan di server. Aman di perangkat ini.'); clearTimeout(tSave); tSave = setTimeout(flush, /^quota_/.test(e?.code) ? 6e5 : 2e4); }
    if (e?.code !== 'quota_shared' || state.k !== snap.id) toast(why(e)); state.k = snap.id; return false;
  } finally { saving = false; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (S.owner) rescue(); });
addEventListener('online', () => { flush(); if (S.owner) rescue(); });

const insert = (k, v) => { const r = q.getSelection(true) || { index: q.getLength() - 1 }; q.insertEmbed(r.index, k, v, 'user'); q.setSelection(r.index + 1, 0, 'silent'); };
const opOf = m => { const k = kind(m.mime); return { [k === 'foto' ? 'foto' : k === 'video' ? 'klip' : 'berkas']: m }; };
const track = async (f, i) => {
  const p = pend[i] || {}, show = v => { p.pct = Math.round(v * 100); const e = $(`#e-strip [data-p="${pend.indexOf(p)}"]`); if (e) e.textContent = p.pct + '%'; };
  try { return await upload(f, { step: show }); } finally { if (p.url) URL.revokeObjectURL(p.url); }
};
// Foto tidak pernah memotong kalimat: di tengah paragraf, ia turun ke akhir paragraf itu.
const edge = i => { const [l, o] = q.getLine(i), n = l ? l.length() - 1 : 0; return l && o > 0 && o < n ? i + n - o : i; };
let busyUp = Promise.resolve();
// Foto masuk di posisi kursor saat dipilih, walau kamu lanjut mengetik selagi berkasnya dikirim.
function insertFiles(files) {
  if (!files.length || !it) return; const mine = it.id, snap = structuredClone(it);
  if (anchor == null) anchor = q.getSelection()?.index ?? spot ?? q.getLength() - 1;
  for (const f of files) pend.push({ f, name: f.name || 'gambar.png', url: (f.type || '').startsWith('image/') ? URL.createObjectURL(f) : '', id: mine });
  drawStrip(true); let ok = 0;
  busyUp = busyUp.then(async () => {
    for (const f of files) {
      const p = pend.find(p => p.f === f); let m = null;
      try { m = await track(f, pend.indexOf(p)); } catch (e) { toast(`${f.name || 'Gambar'}: ${why(e)}`); }
      pend = pend.filter(x => x !== p);
      if (m && it?.id === mine && q) { const [k, v] = Object.entries(opOf(m))[0]; q.insertEmbed(edge(Math.min(anchor ?? q.getLength() - 1, q.getLength() - 1)), k, v, 'user'); ok++; }
      else if (m) { const x = S.items.find(x => x.id === mine) || snap; await put({ ...structuredClone(x), ops: [...(x.ops || []), { insert: opOf(m) }], updated: Date.now() }).then(() => { ok++; }, e => toast(why(e))); }
      if (it?.id === mine) { drawStrip(true); drawCover(); }
    }
    if (!pend.length) anchor = null; if (ok) toast(ok > 1 ? `${ok} berkas masuk ke tulisan` : 'Masuk ke tulisan');
  });
}
export const embeds = async (files, step) => { const out = []; for (const [i, f] of files.entries()) out.push({ insert: opOf(await upload(f, { step: p => step?.(i, p) })) }); return out; };

export async function mount(x, { focus } = {}) {
  const old = local.get(x.id), from = old?._base; if (old) delete old._base;
  it = structuredClone(old && old.updated > (x.updated || 0) ? { ...old, id: x.id } : x); S.hold = it.id; lastSend = 0; dirty = false;
  if (old && it.updated === old.updated && from != null) setBase(it.id, from);
  unlock?.(); navigator.locks?.request('rk:' + it.id, () => new Promise(r => { unlock = r; }));
  if (old && x.updated && old.updated > x.updated) { dirty = true; toast('Perubahan terakhir kamu dipulihkan'); }
  const ti = $('#e-title'), de = $('#e-dek'); ti.value = it.title; de.value = it.dek;
  const mine = it.id; stripSig = ''; anchor = spot = null; drawKind(); drawCover(); drawMedia(); drawStrip(true); visNote(); requestAnimationFrame(() => { grow(ti); grow(de); });
  state(it.updated ? `${wordsOf(it)} kata` : 'Tersimpan otomatis selagi kamu menulis');
  for (const [e, k] of [[ti, 'title'], [de, 'dek']]) e.oninput = () => { if (k === 'title') e.value = e.value.replace(/\n/g, ' '); it[k] = e.value; grow(e); touch(); };
  ti.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); de.focus(); } };
  if (focus) ti.focus();
  $('#e-props').onchange = e => {
    const t = e.target;
    if (t.name === 'e-type') { it.type = t.value; if (it.type === 'karya' && it.media[0]) it.jenis = guess(it.media[0].mime, it.media[0].name); drawKind(); drawMedia(); drawStrip(true); }
    if (t.name === 'e-jenis') { it.jenis = t.value; shape(); drawCover(); }
    if (t.name === 'e-vis') { it.vis = t.value; visNote(); }
    if (t.id === 'e-jadwal') { if (t.value) it.jadwal = t.value; else delete it.jadwal; }
    if (t.id === 'e-date' && t.value) { const [y, m, d] = t.value.split('-').map(Number), o = new Date(it.date); it.date = new Date(y, m - 1, d, o.getHours(), o.getMinutes()).getTime(); }
    touch();
  };
  $('#e-tags').oninput = e => { it.tags = [...new Set(e.target.value.split(',').map(s => s.trim().slice(0, 30)).filter(Boolean))].slice(0, 12); touch(); };
  $('#e-media').addEventListener('input', e => { const i = e.target.dataset.cap; if (i != null) { it.media[i].cap = e.target.value; touch(); } });
  $('#e-media').addEventListener('change', e => { if (e.target.id === 'e-more') addMedia([...e.target.files]); });
  $('#e-file').onchange = e => { const f = [...e.target.files], to = e.target.dataset.to; e.target.value = ''; if (to === 'cover') setCover(f[0]); else insertFiles(f); };
  $('#e-strip').addEventListener('change', e => { if (e.target.id === 'e-foto') { const f = [...e.target.files]; e.target.value = ''; insertFiles(f); } });
  // Lepas berkas di mana saja di kertasnya.
  $('#e-paper').addEventListener('drop', e => { const f = [...(e.dataTransfer?.files || [])]; if (!f.length || e.target.closest('.ql-editor')) return; e.preventDefault(); it.type === 'karya' ? addMedia(f) : insertFiles(f); });

  let Q; try { Q = await quill(); } catch { $('#e-body').innerHTML = '<p class="edload">Editor belum termuat. Cek koneksi, lalu buka lagi tulisan ini.</p>'; return; }
  if (it?.id !== mine || !$('#e-body')) return;
  const Delta = Q.import('delta'), box = $('#e-body'); box.innerHTML = '<div></div>';
  const line = (prefix, name, val) => ({ key: ' ', collapsed: true, prefix, format: { 'code-block': false }, handler(r, c) { this.quill.deleteText(r.index - c.prefix.length, c.prefix.length, 'user'); this.quill.formatLine(r.index - c.prefix.length, 1, name, val, 'user'); } });
  q = new Q(box.firstChild, {
    placeholder: 'Ceritakan di sini…',
    formats: ['bold', 'italic', 'underline', 'strike', 'code', 'link', 'header', 'blockquote', 'list', 'indent', 'code-block', 'foto', 'klip', 'berkas', 'garis'],
    modules: { toolbar: false, history: { delay: 800, maxStack: 200, userOnly: true }, uploader: { mimetypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/svg+xml', 'video/mp4', 'video/quicktime', 'video/webm'], handler: (r, f) => { anchor ??= r.index; insertFiles(f); } }, keyboard: { bindings: { h1: line(/^#{1,2}$/, 'header', 2), h2: line(/^###$/, 'header', 3), qt: line(/^>$/, 'blockquote', true) } } },
  });
  q.clipboard.addMatcher('IMG', n => { const id = idFrom(n.getAttribute('src')); return id ? new Delta().insert({ foto: { id } }) : new Delta(); });
  q.setContents(it.ops?.length ? structuredClone(it.ops) : [{ insert: '\n' }], 'silent'); q.history.clear();
  q.root.setAttribute('aria-label', 'Isi tulisan');
  shape();
  q.on('text-change', d => { if (anchor != null) anchor = d.transformPosition(anchor); if (spot != null) spot = d.transformPosition(spot); it.ops = q.getContents().ops; drawStrip(); touch(); });
  q.on('selection-change', r => { if (r) spot = r.index; });
  q.on('editor-change', paint);
  q.root.addEventListener('click', async e => {
    const f = e.target.closest('.x-foto'); if (!f) return;
    const b = Q.find(f), i = q.getIndex(b), v = JSON.parse(f.dataset.v), r = await ask({ title: 'Foto ini', field: 'Keterangan', value: v.cap || '', ok: 'Simpan', extra: 'Hapus foto' });
    if (r === null) return; q.deleteText(i, 1, 'user'); if (r !== 'extra') q.insertEmbed(i, 'foto', { ...v, cap: r }, 'user');
  });
  if (dirty) touch();
  if (queue.length) insertFiles(queue.splice(0));
}

function paint() {
  const r = q?.getSelection(), f = r ? q.getFormat(r) : {};
  $$('#e-tools [data-f]').forEach(b => { const [n, v] = b.dataset.f.split(':'); if (n !== 'x') b.classList.toggle('ql-active', v ? String(f[n]) === v || (v === 'unchecked' && f[n] === 'checked') : !!f[n]); });
}
// Tahan fokus di tulisan saat tombol format ditekan.
document.addEventListener('pointerdown', e => { if (e.target.closest('#e-tools button')) e.preventDefault(); });
document.addEventListener('mousedown', e => { if (e.target.closest('#e-tools button')) e.preventDefault(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('#e-tools button'); if (!b || !q) return;
  const [n, v] = b.dataset.f.split(':');
  if (n === 'x') {
    if (v === 'garis') insert('garis', true);
    if (v === 'file' || v === 'foto') { const f = $('#e-file'); v === 'foto' ? f.accept = 'image/*,video/*' : f.removeAttribute('accept'); f.dataset.to = 'body'; f.click(); }
    if (v === 'dikte') dictate(b);
    return;
  }
  const r = q.getSelection(true), f = q.getFormat(r);
  if (n === 'link') {
    if (f.link) return q.format('link', false, 'user');
    let u = await ask({ title: 'Tautan', field: r.length ? 'Alamat situs' : 'Alamat situs (akan jadi teks)', ok: 'Pasang' }); if (!u) return;
    if (!/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
    if (r.length) q.formatText(r.index, r.length, 'link', u, 'user'); else q.insertText(r.index, u, { link: u }, 'user');
  } else q.format(n, v ? (String(f[n]) === v ? false : isNaN(v) ? v : +v) : !f[n], 'user');
  paint();
});

let wired = false;
function dictate(b) {
  const d = S.dictation; if (!d) return;
  if (rec) return d.stop();
  if (!wired) {
    wired = true;
    d.onFinal(({ text }) => { if (!q || !text) return; const r = q.getSelection() || { index: q.getLength() - 1 }, pre = r.index && !/\s$/.test(q.getText(r.index - 1, 1)) ? ' ' : ''; q.insertText(r.index, pre + text.trim(), 'user'); q.setSelection(r.index + pre.length + text.trim().length, 0); });
    d.onState(({ state: s }) => { rec = s === 'listening'; if (!rec && it) state('Aman di perangkat ini'); const m = $('#e-tools [data-f="x:dikte"]'); m?.setAttribute('aria-pressed', rec); if (rec) state('Mendengarkan…'); });
  }
  d.start().catch(() => toast('Mikrofon belum bisa dipakai. Izinkan mikrofon di browser, lalu coba lagi.'));
}

const pct = (f, p) => { if (f.size > 3e6) toast(`Mengunggah ${f.name || 'gambar'}… ${Math.round(p * 100)}%`); };
async function addMedia(files) {
  for (const f of files) { toast(`Mengunggah ${f.name}…`); try { const m = await upload(f, { step: p => pct(f, p) }); if (!it) return; it.media.push(m); if (it.type === 'karya' && !it.jenis) { it.jenis = guess(m.mime, m.name); drawKind(); } drawMedia(); drawCover(); touch(); toast('Berkas ditambahkan'); } catch (e) { toast(why(e)); } }
}
async function setCover(f) { if (!f) return; toast('Mengunggah sampul…'); try { if (kind(mimeOf(f)) !== 'foto') throw { code: 'bad_image' }; const m = await upload(f, { strict: true }); if (!it) return; it.cover = m; drawCover(); touch(); toast('Sampul terpasang'); } catch (e) { toast(why(e)); } }

export const acts = {
  'ed-cover': async () => {
    if (it.cover) { const r = await ask({ title: 'Sampul', text: 'Ganti dengan foto lain, atau lepas dan pakai gambar otomatis.', ok: 'Ganti foto', extra: 'Lepas' }); if (!r) return; if (r === 'extra') { it.cover = null; drawCover(); return touch(); } }
    const f = $('#e-file'); f.accept = 'image/*'; f.dataset.to = 'cover'; f.click();
  },
  'ed-unmedia': b => { it.media.splice(+b.dataset.i, 1); drawMedia(); drawCover(); touch(); },
  'ed-props': () => $('#e-props').scrollIntoView({ block: 'start', behavior: 'smooth' }),
  'ed-goto': b => $$('#e-body .x-foto, #e-body .x-klip')[+b.dataset.i]?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
  'ed-fokus': b => { const on = document.body.classList.toggle('fokus'); b.setAttribute('aria-pressed', on); if (on) toast('Mode fokus. Tekan Esc untuk keluar.'); },
};
// Saat terbit pertama kali: jelas siapa yang bisa membacanya.
const who = () => new Promise(res => {
  const o = [['privat', 'lock', 'Untuk kamu sendiri', 'Masuk koleksimu, tidak kelihatan orang lain.'], ['publik', 'globe', 'Untuk semua orang', 'Siapa pun yang membuka situs ini bisa membacanya.']]; let out = null;
  const d = open('#d-ask', `${hd('Terbitkan')}<div class="bd">${(it.vis === 'publik' ? o.reverse() : o).map(([v, i, t, p]) => `<button class="opt" data-v="${v}"><span class="k dark">${icon(i)}</span><span><b>${t}</b><small>${p}</small></span></button>`).join('')}<p class="hint">Bisa diubah kapan saja.</p></div>`);
  $$('[data-v]', d).forEach(b => b.onclick = () => { out = b.dataset.v; d.close(); }); d.addEventListener('close', () => res(out), { once: true }); $('[data-v]', d).focus();
});
export async function publish() {
  if (empty(it)) { toast('Isi judul atau tulisannya dulu'); $('#e-title').focus(); return null; }
  if (it.status !== 'terbit') {
    const id = it.id, v = await who(); if (!v || it?.id !== id) return null;
    it.vis = v; it.status = 'terbit'; if (!it.first) it.first = Date.now();
  }
  touch(); return await flush() ? it.id : null;
}
// Buang yang sedang diedit. Hasil: id kalau masuk Sampah, '' kalau memang belum pernah tersimpan, false kalau gagal.
export async function toss() {
  const x = it, saved = S.items.some(y => y.id === x.id); if (empty(x) && !saved) { dirty = false; return ''; }
  if (empty(x)) { dirty = false; try { await put({ ...structuredClone(S.items.find(y => y.id === x.id)), trash: Date.now(), updated: Date.now() }); return x.id; } catch { return false; } }
  x.trash = x.updated = Date.now(); dirty = true; if (await flush()) return x.id;
  x.trash = 0; local.set(x); return false;
}
export function unmount() { document.body.classList.remove('fokus'); if (rec) S.dictation?.stop(); flush(); clearTimeout(tLocal); it = null; q = null; S.hold = null; unlock?.(); unlock = null; }

// ---------- impor dokumen jadi tulisan ----------
export async function importDoc(file) {
  const e = ext(file), base = file.name.replace(/\.[^.]+$/, '');
  if (e !== 'docx') { const r = fromMarkdown(await file.text()); return { title: r.title || base, ops: r.ops }; }
  const [Q] = await Promise.all([quill(), lib(LIB.mammoth)]);
  const img = window.mammoth.images.imgElement(async i => { try { const b = new Blob([await i.readAsArrayBuffer()], { type: i.contentType }); const m = await upload(new File([b], 'gambar.' + (i.contentType.split('/')[1] || 'png').replace('jpeg', 'jpg'), { type: i.contentType })); return { src: blob(m.id) }; } catch { return { src: '' }; } });
  const { value } = await window.mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { convertImage: img });
  const box = document.createElement('div'), t = new Q(box, { modules: { toolbar: false } }), Delta = Q.import('delta');
  t.clipboard.addMatcher('IMG', n => { const id = idFrom(n.getAttribute('src')); return id ? new Delta().insert({ foto: { id } }) : new Delta(); });
  const doc = new DOMParser().parseFromString(value, 'text/html'), h = doc.querySelector('h1'); let title = base;
  if (h && h === doc.body.firstElementChild) { title = h.textContent.trim() || base; h.remove(); }
  doc.querySelectorAll('h1').forEach(x => { const y = doc.createElement('h2'); y.innerHTML = x.innerHTML; x.replaceWith(y); });
  return { title, ops: t.clipboard.convert({ html: doc.body.innerHTML }).ops };
}
