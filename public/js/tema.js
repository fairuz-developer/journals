// Dipasang sebelum halaman tampil, supaya tidak berkedip. Bawaannya terang.
try { if (localStorage.getItem('rk:tema') === 'gelap') document.documentElement.dataset.theme = 'dark'; } catch { /* penyimpanan lokal diblokir */ }
