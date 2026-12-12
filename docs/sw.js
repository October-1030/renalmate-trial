
const scope = self.registration.scope;
const cachePrefix = 'renalmate-shell:' + scope + ':';
const cacheName = cachePrefix + "bd1f6a4133ef";
const assets = ["brand.svg","icon-192.png","icon-512.png","images/recipe-apple.webp","images/recipe-berries.webp","images/recipe-pancakes.webp","images/recipe-rice.webp","images/recipe-salad.webp","images/recipe-salmon.webp","images/salmon-hero.webp","images/shop-nepro.webp","images/shop-novasource.webp","images/shop-prosource.webp","manifest.webmanifest","assets/index-WMJr59EB.css","assets/index-DZMWfXMa.js","index.html"].map(file => new URL(file, scope).href);
const home = new URL('index.html', scope).href;
const api = new URL('api/', scope).href;
self.addEventListener('install', event => {
  const fresh = assets.map(url => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(fresh)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(scope) || url.href.startsWith(api)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const request = event.request.mode === 'navigate' ? home : event.request;
    return await cache.match(request, { ignoreVary: true }) || fetch(event.request);
  }));
});
