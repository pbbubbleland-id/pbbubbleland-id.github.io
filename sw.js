// Naikkan versi setiap kali file app berubah.
const CACHE = 'bubble-land-v2-56';
const FILE = ['./', 'index.html', 'manifest.json', 'css/style.css', 'js/config.js', 'js/panduan.js', 'js/app.js', 'js/admin.js', 'js/impor.js', 'js/rotasi.js', 'js/profil.js', 'icons/avatar-member.jpg', 'icons/jersey-member.jpg', 'icons/jersey-masker.png',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

// Utamakan versi terbaru dari internet, pakai simpanan hanya saat offline.
// cache: 'no-cache' = selalu tanya ulang ke situs (tidak memakai simpanan browser 10 menit dari GitHub Pages),
// supaya update langsung terlihat begitu app dibuka lagi. Data dari Apps Script tidak pernah disimpan di sini.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Gambar panduan tidak disimpan offline (sekitar 3,6 MB, dibuka sesekali); biarkan browser mengambilnya langsung.
  if (new URL(e.request.url).pathname.includes('/panduan/')) return;
  // redirect: 'manual' untuk halaman: pengalihan dari GitHub (misalnya /admin ke /admin/) diserahkan apa adanya ke browser.
  // Tanpa ini browser menolak halaman hasil pengalihan dan menampilkan "situs tidak dapat dijangkau".
  const segar = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', redirect: 'manual', credentials: 'include' }) : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(
    fetch(segar).then((r) => {
      if (r.ok) {
        const salinan = r.clone();
        e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, salinan)));
      }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
