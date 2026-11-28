const CACHE_NAME = 'bigjar-app-shell-v1';
const APP_SHELL = [
  './BigJar.html',
  './manifest.json',
  './files/apple-touch-icon.png',
  './files/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith('bigjar-app-shell-') && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            return caches.open(CACHE_NAME)
              .then((cache) => cache.put('./BigJar.html', response.clone()))
              .then(() => response, () => response);
          }
          return response;
        })
        .catch(async () => {
          const cachedPage = await caches.match('./BigJar.html');
          if (cachedPage) return cachedPage;
          throw new Error('Big Jar is not available offline yet.');
        })
    );
    return;
  }

  if (APP_SHELL.some((path) => new URL(path, self.location).href === request.url)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => cachedResponse || fetch(request))
    );
  }
});
