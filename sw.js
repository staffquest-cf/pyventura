// PyVentura Service Worker — versione cache
const CACHE_NAME = 'pyventura-v1';

// File da mettere in cache per funzionare offline
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700;800;900&display=swap'
];

// Installazione: pre-carica tutti gli asset
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Carica i file locali (ignora errori su font esterni)
      return cache.addAll(ASSETS.filter(u => u.startsWith('/'))).catch(() => {});
    })
  );
  self.skipWaiting();
});

// Attivazione: pulisce vecchie cache
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: Cache First per file locali, Network First per tutto il resto
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Solo richieste HTTP/HTTPS
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        // Metti in cache solo risposte valide di file locali
        if (response.ok && url.origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Offline fallback: ritorna la home se disponibile
        if (event.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
      });
    })
  );
});
