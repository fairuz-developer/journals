// Gambar: ikon, sampul otomatis (dipakai kalau tulisan belum punya foto), dan ilustrasi pembuka.

const P = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10',
  text: 'M5 5h14M5 10h14M5 15h9M5 20h6',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.200h.01',
  frame: 'M4 4h16v16H4zM8 8h8v8H8z',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16.200 16.200 21 21',
  x: 'M6 6l12 12M18 6 6 18',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  pen: 'M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500 17.500 10',
  up: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  down: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  heart: 'M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  globe: 'M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zM3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  pause: 'M8 5v14M16 5v14',
  play: 'M8 5l11 7-11 7z',
  mic: 'M12 4a2.500 2.500 0 0 1 2.500 2.500v5a2.500 2.500 0 0 1-5 0v-5A2.500 2.500 0 0 1 12 4zM6 11.500a6 6 0 0 0 12 0M12 17.500V21',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  quote: 'M5 17c3-1 4-3 4-6H5V6h5v5c0 4-1.500 6.500-5 7.500M14 17c3-1 4-3 4-6h-4V6h5v5c0 4-1.500 6.500-5 7.500',
  bullet: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  num: 'M10 6h10M10 12h10M10 18h10M4 5l1.500-1v5M4 14.500c2-1.500 2.500 0 1.500 1.300L4 18h2.500',
  check: 'M4 12.500l5 5L20 6.500',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  minus: 'M4 12h16',
  tune: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  back: 'M20 12H4M10 6l-6 6 6 6',
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = s => () => (s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0, ((s ^ (s >>> 13)) >>> 0) / 4294967296);
let n = 0;

// langit, kabut, terang, aksen, gelap
const PAL = [
  ['#1f4a4f', '#a9c0b0', '#f0d9b0', '#e2664f', '#0f2426'],
  ['#263250', '#6d8fa8', '#d6dccb', '#f0c987', '#121829'],
  ['#8a3f35', '#dd9170', '#f6ddb9', '#fff1da', '#33140f'],
  ['#48604a', '#a4b58c', '#efe8c2', '#eba35f', '#1a281c'],
  ['#4a3c63', '#ab8fb0', '#f0cfc4', '#fbe9cf', '#1f172e'],
  ['#0f4655', '#3fa6b3', '#c5ebe6', '#fff3d9', '#062029'],
];
const grad = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const wave = (r, y, amp, step = 200) => {
  let d = `M-20 ${y}`, x = -20, up = r() > .5;
  while (x < 830) { const w = step * (.7 + r() * .6), a = amp * (.5 + r() * .7) * (up ? -1 : 1); d += ` q${w / 2} ${a} ${w} 0`; x += w; up = !up; }
  return d + ` V580 H-20z`;
};

const hills = (r, c, g) => {
  const sx = 180 + r() * 440, sy = 130 + r() * 110;
  return `<defs>${grad(g, c[0], c[2])}</defs><rect width="800" height="560" fill="url(#${g})"/>
  <circle cx="${sx}" cy="${sy}" r="${46 + r() * 34}" fill="${c[3]}"/>
  <path d="${wave(r, 330, 70, 260)}" fill="${c[1]}"/>
  <path d="${wave(r, 392, 60, 220)}" fill="${c[0]}" opacity=".78"/>
  <path d="${wave(r, 462, 46, 240)}" fill="${c[4]}"/>
  <g transform="translate(${120 + r() * 500} 418)"><path d="M0 40V14L24-6 48 14V40z" fill="${c[2]}"/><path d="M24-6 48 14V40H30V8z" fill="${c[1]}"/><path d="M-6 16 24-10 54 16" fill="none" stroke="${c[4]}" stroke-width="6"/><path d="M10 40V24h10v16z" fill="${c[3]}"/></g>`;
};
const sea = (r, c, g) => {
  const x = 220 + r() * 360; let s = '';
  for (let i = 0; i < 9; i++) { const w = 150 - i * 6 + r() * 60; s += `<rect x="${x - w / 2 + (r() - .5) * 40}" y="${352 + i * 22}" width="${w}" height="${3 + i * .7}" rx="3" fill="${c[3]}" opacity="${.9 - i * .07}"/>`; }
  const b = x > 400 ? 150 + r() * 90 : 520 + r() * 90;
  return `<defs>${grad(g, c[4], c[1])}${grad(g + 'b', c[0], c[4])}</defs><rect width="800" height="340" fill="url(#${g})"/>
  <circle cx="${x}" cy="${230 + r() * 60}" r="${58 + r() * 26}" fill="${c[3]}"/>
  <path d="M0 340V306q120-40 230-8t190 10q140-34 380 6v26z" fill="${c[0]}"/>
  <rect y="338" width="800" height="222" fill="url(#${g}b)"/>${s}
  <g transform="translate(${b} 392)"><path d="M-52 0H58L38 24H-34z" fill="${c[4]}"/><path d="M0-92V-6H-44z" fill="${c[2]}"/><path d="M8-78V-6H44z" fill="${c[1]}"/><path d="M-34 32H40" stroke="${c[4]}" stroke-width="5" opacity=".5"/></g>`;
};
const arch = (r, c, g) => {
  const x = 230 + r() * 200, w = 210 + r() * 70, t = 150;
  return `<defs>${grad(g, c[1], c[2], 1, 1)}${grad(g + 'b', c[0], c[3])}<clipPath id="${g}c"><path d="M${x} 470V${t + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V470z"/></clipPath></defs>
  <rect width="800" height="560" fill="url(#${g})"/><path d="M0 0H${x - 90}L0 420z" fill="${c[2]}" opacity=".5"/>
  <path d="M${x + 34} 470V${t + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V470z" fill="${c[0]}" opacity=".45"/>
  <g clip-path="url(#${g}c)"><rect x="${x}" y="90" width="${w}" height="400" fill="url(#${g}b)"/><circle cx="${x + w * .62}" cy="270" r="44" fill="${c[2]}"/><path d="M${x - 10} 400q70-60 140-20t170-10V480H${x - 10}z" fill="${c[4]}"/><path d="M${x} 90h26V480H${x}z" fill="${c[4]}" opacity=".35"/></g>
  ${[0, 1, 2, 3].map(i => `<path d="M${x - 26 - i * 34} ${470 + i * 24}h${w + 52 + i * 68}v24h-${w + 52 + i * 68}z" fill="${i % 2 ? c[1] : c[2]}"/><path d="M${x - 26 - i * 34} ${488 + i * 24}h${w + 52 + i * 68}v6h-${w + 52 + i * 68}z" fill="${c[0]}" opacity=".5"/>`).join('')}`;
};
const city = (r, c, g) => {
  let far = '', near = '';
  for (let x = -20; x < 820; x += 66) { const h = 120 + r() * 170; far += `<rect x="${x}" y="${480 - h}" width="60" height="${h + 90}"/>`; }
  for (let x = -30; x < 820;) {
    const w = 90 + r() * 60, h = 110 + r() * 200, y = 560 - h;
    near += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c[4]}"/><rect x="${x + w - 12}" y="${y}" width="12" height="${h}" fill="#000" opacity=".25"/>`;
    for (let a = x + 14; a < x + w - 26; a += 24) for (let b = y + 18; b < 545; b += 30) if (r() > .52) near += `<rect x="${a}" y="${b}" width="11" height="15" fill="${r() > .8 ? c[2] : c[3]}"/>`;
    x += w + 8;
  }
  return `<defs>${grad(g, c[0], c[1])}</defs><rect width="800" height="560" fill="url(#${g})"/><circle cx="${140 + r() * 520}" cy="118" r="38" fill="${c[2]}"/><g fill="${c[0]}" opacity=".75">${far}</g>${near}`;
};
const SC = [hills, sea, arch, city];
const wrap = inner => `<svg class="art" viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
// Ilustrasi pembuka: lantainya diperpanjang supaya teks slider tidak menutupi gambar.
const tall = (inner, floor) => `<svg class="art" viewBox="0 0 800 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 555H800V800H0z" fill="${floor}"/>${inner}</svg>`;
const scene = (seed, k) => { const h = hash(seed), r = rng(h); return SC[k ?? h % 4](r, PAL[(h >>> 5) % PAL.length], 'g' + (++n)); };
const inset = (seed, x, y, w, h, k) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice">${scene(seed, k)}</svg>`;

export const cover = seed => wrap(scene(seed));

// Tiga ilustrasi pembuka saat koleksi masih kosong.
export const desk = () => { const g = 'g' + (++n); return tall(`<defs>${grad(g, '#182338', '#3c5a70')}${grad(g + 'w', '#0d1626', '#486f86')}<radialGradient id="${g}l" cx=".5" cy="0" r="1"><stop stop-color="#ffdf9e" stop-opacity=".8"/><stop offset="1" stop-color="#ffdf9e" stop-opacity="0"/></radialGradient></defs>
  <rect width="800" height="560" fill="url(#${g})"/>
  <rect x="86" y="50" width="300" height="270" fill="#0b1220"/><rect x="98" y="62" width="276" height="246" fill="url(#${g}w)"/><circle cx="300" cy="122" r="30" fill="#f6ead0"/><path d="M98 262q60-46 120-14t156-18v78H98z" fill="#122235"/><path d="M98 290q90-30 150-8t126-6v32H98z" fill="#0a1422"/><path d="M236 62v246M98 186h276" stroke="#0b1220" stroke-width="9"/><path d="M76 318h320v14H76z" fill="#0b1220"/>
  <path d="M0 404H800V560H0z" fill="#5a3427"/><path d="M0 404H800v12H0z" fill="#8a5439"/><path d="M0 480H800V560H0z" fill="#40241b"/>
  <path d="M470 420 700 420 790 200H590z" fill="url(#${g}l)" opacity=".55"/>
  <path d="M694 408V214q0-54-54-54" fill="none" stroke="#10151f" stroke-width="10"/><path d="M588 196 640 128l58 56z" fill="#d9534f"/><path d="M640 128l58 56-22 2-46-48z" fill="#a83a37"/><ellipse cx="643" cy="190" rx="54" ry="9" transform="rotate(-5 643 190)" fill="#ffe9b8"/><path d="M652 404h88v12h-88z" fill="#10151f"/>
  <path d="M250 446 430 424 610 446 602 520 430 500 258 520z" fill="#221510" opacity=".6"/>
  <path d="M430 416Q350 392 246 420L256 498Q356 474 430 496z" fill="#f7f0df"/><path d="M430 416Q510 392 614 420L604 498Q504 474 430 496z" fill="#fffaf0"/><path d="M430 416v80" stroke="#c9b99b" stroke-width="4"/>
  <g stroke="#8d8470" stroke-width="3" stroke-linecap="round" fill="none"><path d="M280 430q70-16 124-4M283 446q70-16 120-4M286 462q60-14 84-8M456 428q50-12 118 2M456 444q50-12 112 2M456 460q30-8 60-4"/></g>
  <path d="M520 470 618 388l10 10-96 84-16 4z" fill="#d9534f"/><path d="M618 388l10 10 10-9-10-10z" fill="#f2dca8"/>
  <path d="M120 396h78v44q0 26-26 26h-26q-26 0-26-26z" fill="#c3cfbf"/><path d="M176 396h22v44q0 26-26 26h-8q12-10 12-26z" fill="#94a690"/><path d="M198 408q30-2 28 18t-30 20" fill="none" stroke="#94a690" stroke-width="9"/><ellipse cx="159" cy="397" rx="39" ry="7" fill="#33201a"/>`, '#40241b'); };

export const prints = () => { const g = 'g' + (++n), f = [[70, 128, -5, 'laut', 1], [300, 158, 3, 'bukit', 0], [548, 124, -3, 'kota', 3]]; return tall(`<defs>${grad(g, '#e6b98c', '#b9593f', 1, 1)}</defs><rect width="800" height="560" fill="url(#${g})"/>
  <path d="M0 0H330L0 480z" fill="#f4d3a6" opacity=".45"/><path d="M0 430q200-50 420-20t380-30v180H0z" fill="#7d3527"/><path d="M0 486q240-40 440-12t360-20v106H0z" fill="#54211a"/>
  <path d="M-10 92Q400 186 810 84" fill="none" stroke="#3b1a14" stroke-width="5"/>
  ${f.map(([x, y, a, s, k]) => `<g transform="rotate(${a} ${x + 95} ${y})"><path d="M${x + 14} ${y + 16}h190v236h-190z" fill="#54211a" opacity=".35"/><path d="M${x} ${y}h190v236h-190z" fill="#fffaf0"/>${inset(s, x + 12, y + 12, 166, 170, k)}<path d="M${x + 30} ${y + 206}h84" stroke="#b7a88d" stroke-width="5" stroke-linecap="round"/><path d="M${x + 86} ${y - 18}h18v40h-18z" fill="#f2c069"/><path d="M${x + 97} ${y - 18}h7v40h-7z" fill="#c98e3c"/></g>`).join('')}`, '#54211a'); };

export const gallery = () => { const g = 'g' + (++n); return tall(`<defs>${grad(g, '#cfdaca', '#aebfac')}</defs><rect width="800" height="560" fill="url(#${g})"/>
  <path d="M90 0H330L420 420H20z" fill="#eef3e8" opacity=".5"/><path d="M470 0H640L760 420H420z" fill="#eef3e8" opacity=".4"/>
  <path d="M0 420H800V560H0z" fill="#8a7a63"/><path d="M0 420H800v10H0z" fill="#5d5141"/><path d="M0 560 200 430M260 560 330 430M540 560 470 430M800 560 600 430" stroke="#6f614d" stroke-width="3"/>
  ${[[80, 96, 230, 250, 'senja', 2], [360, 130, 170, 130, 'malam', 3], [582, 90, 158, 216, 'teluk', 1]].map(([x, y, w, h, s, k]) => `<path d="M${x + 12} ${y + 14}h${w}v${h}h-${w}z" fill="#6d806c" opacity=".6"/><path d="M${x} ${y}h${w}v${h}h-${w}z" fill="#1c2220"/><path d="M${x + 9} ${y + 9}h${w - 18}v${h - 18}h-${w - 18}z" fill="#fbf7ec"/>${inset(s, x + 24, y + 24, w - 48, h - 48, k)}`).join('')}
  <ellipse cx="452" cy="506" rx="62" ry="10" fill="#4c4133" opacity=".6"/>
  <path d="M424 500 432 400q-4-60 22-68 26 8 24 68l8 100h-20l-12-78-12 78z" fill="#1d2432"/><path d="M454 332q26 8 24 68l8 100h-20l-10-70z" fill="#11161f"/><circle cx="455" cy="312" r="19" fill="#b9785a"/><path d="M436 308q2-22 21-20t18 24q-10-10-20-9t-19 5z" fill="#20140f"/><path d="M432 350l-14 66 12 4 12-50z" fill="#d9534f"/>
  <path d="M150 470h170v14H150z" fill="#2c241b"/><path d="M164 484h12v38h-12zM294 484h12v38h-12z" fill="#1d1712"/>`, '#8a7a63'); };
