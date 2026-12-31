const CACHE_VERSION = '14.2.0';
const CACHE_NAME = 'simaru-ojk-diy-v' + CACHE_VERSION;
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './simaru-config.js',
  './assets/favicon.png',
  './assets/simaru-header.png',
  './assets/simaru-standalone-email.png',
  './assets/simaru-icon-192.png',
  './assets/simaru-icon-512.png',
  './assets/simaru-splash.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  // Sengaja tidak memanggil skipWaiting otomatis agar pengguna bisa menekan tombol Pembaruan
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Jangan pernah cache permintaan data langsung ke layanan backend
  if (url.hostname.includes('supabase.co') || url.hostname.includes('script.google.com')) {
    return;
  }

  // Untuk halaman utama (HTML), utamakan jaringan agar pembaruan cepat terdeteksi
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      });
    })
  );
});
