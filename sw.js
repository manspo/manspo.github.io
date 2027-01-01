const CACHE_NAME = 'capsule-data-v13';

self.addEventListener('install', event => {
  console.log('🔧 SW: Установка');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('✅ SW: Активация');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('🗑️ SW: Удаление старого кэша', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // ===== 1. КАРТИНКИ — cache-first =====
  if (url.pathname.includes('/images/series/') ||
      url.pathname === '/images/logo.webp' ||
      url.pathname === '/images/about.webp') {
    if (url.pathname.match(/\.(jpg|jpeg|png|webp|gif|svg)$/)) {
      event.respondWith(
        caches.open(CACHE_NAME).then(cache => {
          return cache.match(event.request).then(response => {
            if (response) return response;
            return fetch(event.request).then(fetchResponse => {
              if (fetchResponse && fetchResponse.status === 200) {
                cache.put(event.request, fetchResponse.clone());
              }
              return fetchResponse;
            }).catch(() => caches.match('/images/placeholder.svg'));
          });
        })
      );
      return;
    }
  }

  // ===== 2. JSON-ДАННЫЕ — stale-while-revalidate =====
  // search.json (7 МБ) и code-counts.json (52 КБ)
  if (url.pathname === '/data/search.json' ||
      url.pathname === '/data/code-counts.json') {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => {
        return cache.match(event.request).then(cached => {
          const fetchPromise = fetch(event.request).then(fetchResponse => {
            if (fetchResponse && fetchResponse.status === 200) {
              cache.put(event.request, fetchResponse.clone());
            }
            return fetchResponse;
          }).catch(() => cached);

          return cached || fetchPromise;
        });
      })
    );
    return;
  }

  // ===== 3. ВСЁ ОСТАЛЬНОЕ — с сервера =====
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match('/offline.html');
    })
  );
});