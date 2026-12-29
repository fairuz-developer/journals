// Meja redaksi: statistik, target bulanan, kalender editorial, draft, dan catatan ide.
import { S, put, newId, why, esc, wordsOf } from './store.js';
import { icon } from './art.js';
import { $, day, dkey, ago, titleOf, toast, form, hd, open } from './ui.js';
import { BENTUK, jenisOf, info } from './jenis.js';
import { logo } from './logo.js';
import * as ed from './editor.js';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const TARGET = 'target-bulanan';
const tgl = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const panjang = k => { const d = tgl(k); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const jarak = k => { const n = Math.round((tgl(k) - tgl(dkey(Date.now()))) / 864e5); return n < 0 ? `terlewat ${-n} hari` : n === 0 ? 'hari ini' : n === 1 ? 'besok' : n < 14 ? `${n} hari lagi` : day(tgl(k)); };
const bentuk = (sel, id) => `<select ${id} aria-label="Bentuk tulisan">${Object.entries(BENTUK).map(([k, o]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${o.n}</option>`).join('')}</select>`;

export default function rencana(h) {
  const now = new Date(), K = { y: now.getFullYear(), m: now.getMonth() }, I = { t: '', j: 'jurnal' };
  const ideas = () => S.items.filter(x => x.type === 'ide' && !x.trash).sort((a, b) => b.created - a.created);
  const tulisan = () => h.live().filter(x => x.type === 'tulisan'), drafts = () => tulisan().filter(x => x.status !== 'terbit').sort((a, b) => (b.updated || b.date) - (a.updated || a.date));
  const terbitAt = x => x.first || x.date, bulanan = (y, m) => tulisan().filter(x => { const d = new Date(terbitAt(x)); return x.status === 'terbit' && d.getFullYear() === y && d.getMonth() === m; }).length;
  const target = () => S.items.find(x => x.id === TARGET)?.target || { tulisan: 0, kata: 0 };
  const capai = () => { const d = new Date(), a = +new Date(d.getFullYear(), d.getMonth(), 1), b = +new Date(d.getFullYear(), d.getMonth() + 1, 1); return { tulisan: bulanan(d.getFullYear(), d.getMonth()), kata: tulisan().filter(x => x.date >= a && x.date < b).reduce((s, x) => s + wordsOf(x), 0), sisa: Math.round((new Date(d.getFullYear(), d.getMonth() + 1, 1) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5) }; };
  const jadwalan = () => [...h.live().filter(x => x.status !== 'terbit'), ...ideas()].filter(x => x.jadwal).sort((a, b) => a.jadwal.localeCompare(b.jadwal));
  const href = x => x.type === 'ide' ? '#rencana' : `#${x.status === 'terbit' ? 'baca' : 'tulis'}-${esc(x.id)}`;
  const rupa = x => x.status === 'terbit' ? 'terbit' : x.type === 'ide' ? 'ide' : 'draft';
  function agenda() {
    const m = new Map(), add = (k, x) => m.set(k, [...(m.get(k) || []), x]);
    // Rencana lebih dulu, supaya tidak tertutup hitungan "lagi" di hari yang ramai.
    for (const x of jadwalan()) add(x.jadwal, x);
    for (const x of h.live()) if (x.status === 'terbit') add(dkey(terbitAt(x)), x); return m;
  }

  // ---------- potongan ----------
  const ring = (a, b) => { const p = b ? Math.min(1, a / b) : 0; return `<div class="tring" role="img" aria-label="${b ? `${a} dari ${b} tulisan` : `${a} tulisan terbit`}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100" style="--p:${100 - p * 100}" ${p ? '' : 'hidden'}/></svg><span><b data-n="${a}">${h.nf(a)}</b><small>${b ? `dari ${h.nf(b)}` : 'terbit'}</small></span></div>`; };
  function goal(kecil) {
    const t = target(), c = capai(), ada = t.tulisan || t.kata, kurang = Math.max(0, t.tulisan - c.tulisan), beres = ada && (!t.tulisan || !kurang) && (!t.kata || c.kata >= t.kata);
    return `<section class="card goal${kecil ? ' brief rv' : ''}"><div class="hd2"><h2>Target ${BULAN[new Date().getMonth()]}</h2>${kecil ? `<a class="k" href="#rencana" aria-label="Buka rencana">${icon('arrow')}</a>` : `<button class="line" data-act="r-target">${icon('target')}${ada ? 'Ubah' : 'Pasang'}</button>`}</div>
      <div class="goalin">${ring(c.tulisan, t.tulisan)}<div><p><b>${!ada ? 'Belum ada target' : beres ? 'Target bulan ini tercapai' : t.tulisan && kurang ? `${kurang} tulisan lagi` : `${h.nf(t.kata - c.kata)} kata lagi`}</b><small>${c.sisa} hari tersisa bulan ini</small></p>${t.kata ? `<div class="bprog"><i><b style="width:${Math.min(100, c.kata / t.kata * 100)}%"></b></i></div><small>${h.nf(c.kata)} dari ${h.nf(t.kata)} kata</small>` : ''}${kecil && !ada ? `<button class="line" data-act="r-target">${icon('target')}Pasang</button>` : ''}</div></div></section>`;
  }
  const soon = (n, kosong) => { const l = jadwalan().slice(0, n), hari = dkey(Date.now()); return l.length ? `<ul class="agenda">${l.map(x => `<li><a ${x.type === 'ide' ? `href="#rencana" data-act="r-ide" data-id="${esc(x.id)}"` : `href="${href(x)}"`}><span class="dt"><b>${tgl(x.jadwal).getDate()}</b><small>${BULAN[tgl(x.jadwal).getMonth()].slice(0, 3)}</small></span><span><b>${esc(titleOf(x))}</b><small class="${x.jadwal < hari ? 'late' : ''}">${x.type === 'ide' ? 'Ide' : 'Draft'}, ${jarak(x.jadwal)}</small></span></a></li>`).join('')}</ul>` : `<p class="hint">${kosong}</p>`; };
  function bars() {
    const d = new Date(), l = Array.from({ length: 6 }, (_, i) => { const a = new Date(d.getFullYear(), d.getMonth() - 5 + i, 1); return { a, n: bulanan(a.getFullYear(), a.getMonth()) }; }), max = Math.max(1, ...l.map(x => x.n));
    return `<div class="bars" role="img" aria-label="Tulisan terbit per bulan. ${l.map(x => `${BULAN[x.a.getMonth()]} ${x.n}`).join(', ')}">${l.map((x, i) => `<div class="${i === 5 ? 'now' : ''}" title="${BULAN[x.a.getMonth()]} ${x.a.getFullYear()}: ${x.n} tulisan"><b>${x.n}</b><i style="height:${Math.round(x.n / max * 96)}px"></i><small>${BULAN[x.a.getMonth()].slice(0, 3)}</small></div>`).join('')}</div>`;
  }
  function calendar() {
    const a = new Date(K.y, K.m, 1), geser = (a.getDay() + 6) % 7, n = new Date(K.y, K.m + 1, 0).getDate(), baris = Math.ceil((geser + n) / 7), ag = agenda(), hari = dkey(Date.now());
    const cells = Array.from({ length: baris * 7 }, (_, i) => {
      const d = new Date(K.y, K.m, i - geser + 1, 12), k = dkey(d), l = ag.get(k) || [], luar = d.getMonth() !== K.m;
      return `<button data-act="cal-day" data-d="${k}" class="${luar ? 'out' : ''}${k === hari ? ' today' : ''}" aria-label="${panjang(k)}${l.length ? `, ${l.length} agenda` : ''}"${k === hari ? ' aria-current="date"' : ''}><time>${d.getDate()}</time>${l.slice(0, 2).map(x => `<span class="ev ${rupa(x)}">${esc(titleOf(x))}</span>`).join('')}${l.length > 2 ? `<small>+${l.length - 2} lagi</small>` : ''}</button>`;
    });
    return `<section class="card cal" id="cal"><div class="calhd"><h2 aria-live="polite">${BULAN[K.m]} ${K.y}</h2><button class="line" data-act="cal-go" data-t="0">Bulan ini</button><button class="k" data-act="cal-go" data-t="-1" aria-label="Bulan sebelumnya">${icon('left')}</button><button class="k" data-act="cal-go" data-t="1" aria-label="Bulan berikutnya">${icon('right')}</button></div>
      <div class="calwk" aria-hidden="true">${HARI.map(x => `<span>${x.slice(0, 3)}</span>`).join('')}</div><div class="calgrid">${cells.join('')}</div>
      <div class="legend"><span><i class="ev terbit"></i>Terbit</span><span><i class="ev draft"></i>Draft terjadwal</span><span><i class="ev ide"></i>Ide</span></div></section>`;
  }
  const note = x => h.item(x, `<article class="card note"><span class="tag">${icon(BENTUK[x.jenis]?.i || 'bulb')}${BENTUK[x.jenis]?.n || 'Ide'}${x.jadwal ? `, ${jarak(x.jadwal)}` : ''}</span><h3>${esc(titleOf(x))}</h3>${x.dek ? `<p>${esc(x.dek)}</p>` : ''}<div class="noteft"><button class="line dark" data-act="r-tulis" data-id="${esc(x.id)}">${icon('pen')}Tulis</button><button class="line" data-act="r-ide" data-id="${esc(x.id)}">Edit</button></div></article>`);

  function page() {
    const t = tulisan(), pub = t.filter(x => x.status === 'terbit'), dr = drafts(), id = ideas(), by = {}; for (const x of t) by[jenisOf(x) || 'lain'] = (by[jenisOf(x) || 'lain'] || 0) + 1;
    const urut = Object.entries(by).sort((a, b) => b[1] - a[1]), max = urut[0]?.[1] || 1;
    return `${h.top('Rencana', 'Meja redaksimu: lihat jumlah tulisan, atur target dan jadwal, lalu simpan ide sebelum lupa.')}
      <div class="card stats four">${[['Semua tulisan', t.length], ['Dipublikasikan', pub.length], ['Masih dikerjakan', dr.length], ['Ide tersimpan', id.length]].map(([l, n]) => `<p><small>${l}</small><b data-n="${n}">${h.nf(n)}</b></p>`).join('')}</div>
      <div class="desk">${goal()}<section class="card"><div class="hd2"><h2>Terbit per bulan</h2></div>${bars()}<small class="foot">${pub.filter(x => x.vis === 'publik').length} dari ${pub.length} tulisan terbit terbuka untuk umum</small></section>
        <section class="card"><div class="hd2"><h2>Menurut bentuk</h2></div>${urut.length ? `<ul class="hbars">${urut.slice(0, 5).map(([j, n]) => `<li><span>${BENTUK[j]?.n || 'Lainnya'}</span><i><b style="width:${n / max * 100}%"></b></i><em>${n}</em></li>`).join('')}</ul>` : '<p class="hint">Muncul begitu kamu mulai menulis.</p>'}</section></div>
      <section class="part">${h.sec('Kalender editorial')}<p class="under">Tekan tanggal untuk merencanakan tulisan, atau menjadwalkan draft yang sudah ada.</p><div class="calrow">${calendar()}<section class="card"><div class="hd2"><h2>Jadwal terdekat</h2></div>${soon(6, 'Belum ada yang dijadwalkan. Tekan salah satu tanggal untuk mulai.')}</section></div></section>
      <section class="part">${h.sec('Masih dikerjakan', dr.length ? 'tulisan' : '', 'Semua tulisan')}${dr.length ? `<ul class="files wips">${dr.slice(0, 12).map(x => `<li data-key="${esc(x.id)}"><a href="#tulis-${esc(x.id)}"><span class="tile">${icon(info(x).i)}</span><span><b>${esc(titleOf(x))}</b><small>${h.nf(wordsOf(x))} kata, diedit ${ago(x.updated || x.date)}${x.jadwal ? `, rencana terbit ${jarak(x.jadwal)}` : ''}</small></span></a>${h.del(x)}</li>`).join('')}</ul>${dr.length > 12 ? `<p class="under">${dr.length - 12} draft lainnya ada di halaman Tulisan.</p>` : ''}` : '<p class="card softbox">Tidak ada draft yang menggantung. Semua tulisanmu sudah terbit.</p>'}</section>
      <section class="part">${h.sec('Catatan ide')}<form class="card idebox" id="ide-f"><textarea id="ide-t" rows="2" aria-label="Ide baru" maxlength="1300" placeholder="Ide apa yang lewat barusan? Baris pertama jadi judulnya.">${esc(I.t)}</textarea><div>${bentuk(I.j, 'id="ide-j"')}<button class="cta" id="ide-ok">Simpan ide<i>${icon('bulb')}</i></button></div></form>
        ${id.length ? `<div class="notes">${id.map(note).join('')}</div>` : ''}</section>`;
  }
  function mount() {
    const f = $('#ide-f'); if (!f) return; const t = $('#ide-t'), j = $('#ide-j'); t.oninput = () => { I.t = t.value; }; j.onchange = () => { I.j = j.value; };
    t.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); f.requestSubmit(); } };
    f.onsubmit = async e => {
      e.preventDefault(); const v = t.value.trim(), b = $('#ide-ok'); if (!v) return t.focus(); if (b.disabled) return; b.disabled = true;
      const { title, body } = h.split(v); t.blur(); I.t = ''; t.value = '';
      try { await put(ide(title, body, I.j)); toast('Ide tersimpan'); } catch (x) { I.t = v; const n = $('#ide-t'); if (n && !n.value) n.value = v; toast(why(x)); } finally { b.disabled = false; }
    };
  }
  const ide = (title, dek, jenis, jadwal) => ed.blank('ide', { id: newId(), title, dek, jenis, updated: Date.now(), ...(jadwal ? { jadwal } : {}) });

  // ---------- isian ----------
  function ideForm(id) {
    const x = h.byId(id); if (!x) return;
    form({ title: 'Edit ide', ok: 'Simpan', html: `<label class="f">Judul<input name="title" value="${esc(titleOf(x))}" maxlength="200" required autocomplete="off"></label><label class="f">Catatan<textarea name="dek" maxlength="1200" rows="5">${esc(x.dek)}</textarea></label><div class="two"><label class="f">Bentuk${bentuk(x.jenis || 'jurnal', 'name="jenis"')}</label><label class="f">Rencana terbit<input name="jadwal" type="date" value="${x.jadwal || ''}"></label></div>`,
      submit: async d => await h.change(id, () => ({ title: String(d.get('title')).trim(), dek: String(d.get('dek')).trim(), jenis: d.get('jenis'), jadwal: d.get('jadwal') || undefined }), 'Ide diperbarui') || false });
  }
  function targetForm() {
    const t = target();
    form({ title: 'Target menulis bulanan', ok: 'Simpan', html: `<p class="hint">Target ini berulang setiap bulan. Isi salah satu atau dua-duanya, kosongkan yang tidak dipakai.</p><div class="two"><label class="f">Tulisan terbit per bulan<input name="tulisan" type="number" inputmode="numeric" min="0" max="999" value="${t.tulisan || ''}" placeholder="4"></label><label class="f">Kata per bulan<input name="kata" type="number" inputmode="numeric" min="0" max="9999999" value="${t.kata || ''}" placeholder="5000"></label></div><p class="hint">Kata dihitung dari tulisan yang tanggalnya bulan ini, termasuk draft.</p>`,
      async submit(d) { const g = k => Math.max(0, Math.round(+d.get(k)) || 0); await put({ ...(structuredClone(h.byId(TARGET)) || ed.blank('target', { id: TARGET })), target: { tulisan: g('tulisan'), kata: g('kata') }, updated: Date.now() }); toast(g('tulisan') || g('kata') ? 'Target terpasang' : 'Target dilepas'); } });
  }
  function dayForm(k) {
    const l = agenda().get(k) || [], lalu = k < dkey(Date.now()), bebas = [...drafts(), ...ideas()].filter(x => x.jadwal !== k);
    const isi = `${l.length ? `<ul class="dayl">${l.map(x => `<li><span class="ev ${rupa(x)}"></span><a ${x.type === 'ide' ? `href="#rencana" data-act="r-ide" data-id="${esc(x.id)}"` : `href="${href(x)}"`}><b>${esc(titleOf(x))}</b><small>${x.status === 'terbit' ? `${info(x).n}, terbit` : x.type === 'ide' ? 'Ide' : `${info(x).n}, draft`}</small></a>${x.status === 'terbit' ? '' : `<button type="button" class="k" data-act="cal-off" data-id="${esc(x.id)}" aria-label="Lepas jadwal ${esc(titleOf(x))}">${icon('x')}</button>`}</li>`).join('')}</ul>` : lalu ? '<p class="hint">Tidak ada yang terbit di tanggal ini.</p>' : ''}`;
    if (lalu) return open('#d-form', `${hd(panjang(k))}<div class="bd">${isi}</div>`);
    form({ title: panjang(k), ok: 'Jadwalkan', html: `${isi}${bebas.length ? `<label class="f">Ambil dari draft atau ide<select name="ada"><option value="">Rencana baru</option>${bebas.map(x => `<option value="${esc(x.id)}">${x.type === 'ide' ? 'Ide' : 'Draft'}: ${esc(titleOf(x).slice(0, 60))}</option>`).join('')}</select></label>` : ''}
      <div id="day-new" class="two"><label class="f">Judul rencana<input name="title" maxlength="200" autocomplete="off" placeholder="Mau nulis tentang apa?"></label><label class="f">Bentuk${bentuk('artikel', 'name="jenis"')}</label></div>`,
      async submit(d) {
        const ada = d.get('ada'), title = String(d.get('title') || '').trim();
        if (ada) return await h.change(ada, () => ({ jadwal: k }), `Dijadwalkan ${panjang(k)}`) || false;
        if (!title) { $('#d-form [name=title]').focus(); return false; }
        await put(ide(title, '', d.get('jenis'), k)); toast('Masuk kalender');
      } });
    const s = $('#d-form [name=ada]'); if (s) s.onchange = () => { $('#day-new').hidden = !!s.value; };
  }

  return {
    page, mount, ideas, href, calendar,
    pintas: () => `<a class="card" href="#rencana">${logo('rencana')}<span><b>Rencana</b><small>${jadwalan().length} terjadwal, ${ideas().length} ide</small></span>${icon('arrow')}</a>`,
    brief: () => `${goal(true)}<section class="card brief rv"><div class="hd2"><h2>Jadwal terdekat</h2><a class="k" href="#rencana" aria-label="Buka kalender">${icon('cal')}</a></div>${soon(2, 'Belum ada tulisan yang dijadwalkan.')}</section>`,
    acts: {
      'r-target': targetForm, 'r-ide': b => ideForm(b.dataset.id), 'cal-day': b => dayForm(b.dataset.d),
      // Idenya berubah jadi draft, catatannya ikut masuk sebagai isi awal.
      'r-tulis': async b => { const i = b.dataset.id; b.disabled = true; if (await h.change(i, x => ({ type: 'tulisan', jenis: x.jenis || 'jurnal', ops: x.dek ? [{ insert: x.dek + '\n' }] : [], dek: '', date: Date.now() }))) h.go('tulis-' + i); else b.disabled = false; },
      'cal-off': async b => { const k = h.byId(b.dataset.id)?.jadwal; $('#d-form').close(); if (await h.change(b.dataset.id, () => ({ jadwal: undefined }))) toast('Jadwalnya dilepas', 'Urungkan', () => h.change(b.dataset.id, () => ({ jadwal: k }))); },
      'cal-go': b => { const n = +b.dataset.t, d = n ? new Date(K.y, K.m + n, 1) : new Date(); K.y = d.getFullYear(); K.m = d.getMonth(); $('#cal').outerHTML = calendar(); const c = $('#cal'); c.classList.add(n < 0 ? 'prev' : 'nxt'); $(`[data-act=cal-go][data-t="${n}"]`, c).focus({ preventScroll: true }); },
    },
  };
}
