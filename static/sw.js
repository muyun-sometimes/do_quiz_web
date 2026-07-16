const CACHE_NAME = 'quiz-v1';
const urlsToCache = [
  '/',
  '/static/css/style.css',
  '/static/js/app.js',
  '/static/manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('📦 缓存核心资源');
        return cache.addAll(urlsToCache);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        // 只对 API 请求发起网络请求，但 API 在离线时不可用，我们让前端用 localStorage
        // 所以大部分请求都尝试网络，如果失败则返回离线提示
        return fetch(event.request).catch(() => {
          return new Response('离线状态，部分功能不可用。', {
            status: 503,
            statusText: 'Offline'
          });
        });
      })
  );
});