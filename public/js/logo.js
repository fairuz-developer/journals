// Logo bergerak untuk setiap fitur. Bentuknya di sini, gerakannya di gerak.css.
const d = (p, c = '') => `<path class="dr ${c}" pathLength="1" d="${p}"/>`;
const L = {
  // karya
  desain: `<path class="faint" d="M9 37C9 22 16 12 24 12s15 10 15 25"/>${d('M9 37C9 22 16 12 24 12s15 10 15 25')}<g class="rock"><path d="M7 12h34"/><circle class="f" cx="7" cy="12" r="2.600"/><circle class="f" cx="41" cy="12" r="2.600"/></g><rect class="f" x="20.500" y="8.500" width="7" height="7" rx="1.600"/><rect class="b" x="5.500" y="34.500" width="7" height="7" rx="1.600"/><rect class="b" x="35.500" y="34.500" width="7" height="7" rx="1.600"/>`,
  naskah: `<path class="slip" d="M9 13v31h23"/><path class="b" d="M15 5h16l9 9v23H15z"/><path d="M31 5v9h9"/>${d('M21 20h13', 'l1')}${d('M21 25.500h13', 'l2')}${d('M21 31h8', 'l3')}`,
  video: `<rect x="5" y="7" width="38" height="26" rx="6"/><path class="f beat" d="M20.500 14.500 31 20l-10.500 5.500z"/><path class="faint" d="M7 41h34"/><path class="dr run" pathLength="1" d="M7 41h34"/><circle class="f knob" cx="7" cy="41" r="3"/>`,
  audio: [[6, 6], [12, 14], [18, 24], [24, 34], [30, 20], [36, 28], [42, 10]].map(([x, h], i) => `<path class="eq e${i}" d="M${x} ${24 - h / 2}v${h}"/>`).join(''),
  lainnya: `<g class="it i1"><circle class="f" cx="16" cy="28" r="3.400"/></g><g class="it i2"><rect x="21" y="25" width="7" height="7" rx="1.500"/></g><g class="it i3"><path class="f" d="M33 24.500l4 7h-8z"/></g><path class="b" d="M8 23h32v17a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z"/><path class="fl" d="M8 23l-5-7"/><path class="fr" d="M40 23l5-7"/><path d="M19 31h10"/>`,
  // panduan dan halaman kosong
  rencana: `<rect class="b" x="6" y="9" width="36" height="33" rx="6"/><path d="M6 19h36M15 5v8M33 5v8"/><path class="faint" d="M14 27h4M22 27h4M30 27h4M14 34h4"/>${d('M23 34l3.500 3.500 7-7.500')}`,
  buku: `<path class="b" d="M24 13C19 9 12 8.500 5 10v28c7-1.500 14-1 19 3 5-4 12-4.500 19-3V10c-7-1.500-14-1-19 3zM24 13v28"/>${d('M11 18c3-.4 6 0 8 1', 'l1')}${d('M11 25c3-.4 6 0 8 1', 'l2')}<path class="leaf" d="M24 13c5-4 12-4.500 19-3v28c-7-1.500-14-1-19 3z"/>`,
  aplikasi: `<rect x="12" y="4" width="24" height="40" rx="6"/><path d="M21 38.500h6"/><g class="sink"><path d="M24 12v15M17.500 21l6.500 6.500 6.500-6.500"/></g>`,
  menulis: `<path class="faint" d="M3 40h27"/>${d('M3 40h27', 'ink')}<g class="pen"><path class="b" d="M9 36.500l2.200-8.700L27 12a3.200 3.200 0 0 1 4.500 0l2 2a3.200 3.200 0 0 1 0 4.500L17.700 34.300z"/><path d="M23.500 15.500l6.500 6.500"/></g>`,
  foto: `<rect x="5" y="8" width="38" height="32" rx="6"/><circle class="f sun" cx="32" cy="18" r="3.400"/>${d('M5.500 34 16 22.500l8.500 9 5-5L42.500 38')}<rect class="flash" x="5" y="8" width="38" height="32" rx="6"/>`,
  galeri: [1, 2, 3, 4].map(i => `<rect class="t t${i}${i === 1 ? ' f' : ''}" x="6" y="6" width="16" height="16" rx="4.500"/>`).join(''),
  karya: `<g class="crop"><path d="M6 15V9a3 3 0 0 1 3-3h6M33 6h6a3 3 0 0 1 3 3v6M42 33v6a3 3 0 0 1-3 3h-6M15 42H9a3 3 0 0 1-3-3v-6"/></g><rect class="gem f" x="16" y="16" width="16" height="16" rx="3.500"/>`,
  privat: `<path class="lift" d="M15.500 22v-6.500a8.500 8.500 0 0 1 17 0V22"/><g class="bump"><rect class="b" x="8" y="21" width="32" height="22" rx="6"/><circle class="f" cx="24" cy="30.500" r="2.600"/><path d="M24 32v4.500"/></g>`,
  cari: `<path class="faint" d="M6 10h16M6 18h9M6 38h14"/><g class="roam"><circle class="b" cx="24" cy="23" r="11.500"/><path d="M32.500 31.500 42 41"/>${d('M17 23a7 7 0 0 1 7-7', 'shine')}</g>`,
  tulisan: `${d('M7 10h34', 'l1')}${d('M7 19h34', 'l2')}${d('M7 28h24', 'l3')}${d('M7 37h13', 'l4')}<path class="cur" d="M27 32.500v9"/>`,
  sampah: `<circle class="f ball" cx="24" cy="4" r="3.200"/><path class="b" d="M11 15h26l-2.200 25.200A3 3 0 0 1 31.800 43H16.200a3 3 0 0 1-3-2.800z"/><path d="M20 22.500v13M28 22.500v13"/><g class="lid"><path d="M7 14.500h34M18.500 14.500V10h11v4.500"/></g>`,
  unggah: `<path d="M7 31v7a4 4 0 0 0 4 4h26a4 4 0 0 0 4-4v-7"/><g class="rise"><path d="M24 31V8M14 18 24 8l10 10"/></g>`,
};
export const logo = (n, cls = '') => `<span class="logo lg-${n} ${cls}" aria-hidden="true"><svg viewBox="0 0 48 48">${L[n]}</svg></span>`;
