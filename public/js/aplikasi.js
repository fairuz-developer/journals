// Memasang situs sebagai aplikasi di HP atau komputer.
import { $, open, hd, toast } from './ui.js';
import { icon } from './art.js';
import { logo } from './logo.js';
import { logos } from './gerak.js';

let ajak = null;
export const terpasang = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const mark = () => document.body.classList.toggle('app', terpasang());
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ajak = e; if ($('#d-app').open) unduh(); });
addEventListener('appinstalled', () => { ajak = null; if ($('#d-app').open) $('#d-app').close(); toast('Aplikasinya sudah terpasang'); });
matchMedia('(display-mode:standalone)').addEventListener?.('change', mark); mark();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => { /* situs tetap jalan tanpa mode offline */ });

const CARA = {
  mac: ['Mac dengan Safari', ['Buka situs ini di Safari.', 'Di menu paling atas layar, pilih <b>File</b>, lalu <b>Add to Dock</b>.', 'Tekan <b>Add</b>. Ikonnya muncul di Dock dan Launchpad.'], 'Butuh macOS Sonoma atau yang lebih baru.'],
  ios: ['iPhone dan iPad', ['Buka situs ini di Safari.', 'Tekan tombol <b>Bagikan</b> (kotak dengan panah ke atas).', 'Pilih <b>Tambah ke Layar Utama</b> (Add to Home Screen), lalu <b>Tambah</b>.'], ''],
  android: ['Android', ['Buka situs ini di Chrome.', 'Tekan menu titik tiga di kanan atas.', 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.'], ''],
  komputer: ['Chrome atau Edge di komputer', ['Buka situs ini di Chrome atau Edge.', 'Tekan ikon pasang di ujung kanan kolom alamat.', 'Pilih <b>Instal</b>.'], ''],
};
function alat() {
  const u = navigator.userAgent, mac = /Macintosh/.test(u);
  if (/iPhone|iPad|iPod/.test(u) || (mac && navigator.maxTouchPoints > 1)) return 'ios'; if (/Android/.test(u)) return 'android';
  return mac && /Safari/.test(u) && !/Chrome|Chromium|Edg|Firefox/.test(u) ? 'mac' : 'komputer';
}
export function unduh() {
  const me = alat(), steps = k => `<ol class="steps">${CARA[k][1].map(t => `<li><span>${t}</span></li>`).join('')}</ol>${CARA[k][2] ? `<p class="hint">${CARA[k][2]}</p>` : ''}`;
  const d = open('#d-app', `${hd('Unduh aplikasi')}<div class="bd"><div class="apphd">${logo('aplikasi')}<p>${terpasang() ? 'Kamu sedang memakai aplikasinya.' : 'Ruang Tulis bisa dipasang seperti aplikasi: punya ikon sendiri dan terbuka di jendelanya sendiri. Isinya sama dengan yang di situs.'}</p></div>
    ${ajak ? `<button class="cta" data-act="app-go">Pasang sekarang<i>${icon('down')}</i></button>` : `<div><h3>${CARA[me][0]}</h3>${steps(me)}</div>`}
    <details><summary>Cara di perangkat lain${icon('chev')}</summary>${Object.keys(CARA).filter(k => ajak || k !== me).map(k => `<h3>${CARA[k][0]}</h3>${steps(k)}`).join('')}</details><p class="hint">Dipasang langsung dari situs ini, bukan dari App Store atau Play Store. Kamu mungkin perlu masuk sekali lagi, dan tetap butuh internet untuk membuka tulisanmu.</p></div>`);
  logos(d);
}
export const acts = { app: () => { $('#d-menu').close(); $('#d-site').close(); unduh(); }, 'app-go': async () => { const a = ajak; if (!a) return; ajak = null; a.prompt(); const { outcome } = await a.userChoice; if (outcome !== 'accepted') { ajak = null; $('#d-app').close(); } } };
