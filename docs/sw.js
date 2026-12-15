
const scope = self.registration.scope;
const cachePrefix = 'renalmate-shell:' + scope + ':';
const cacheName = cachePrefix + "14e71ad94342";
const assets = ["brand.svg","icon-192.png","icon-512.png","images/catalog/kate-front.webp","images/catalog/nepro-berry-front.jpg","images/catalog/nepro-pecan-front.jpg","images/catalog/nepro-vanilla-front.jpg","images/catalog/nova-cafe-front.jpg","images/catalog/nova-strawberry-front.jpg","images/catalog/nova-vanilla-front.jpg","images/catalog/pro-neutral.jpg","images/catalog/vit-dialyvite-front.webp","images/catalog/vit-mason-facts.jpg","images/catalog/vit-mason-front.jpg","images/catalog/vit-renaplex-front.png","images/recipe-apple.webp","images/recipe-berries.webp","images/recipe-cn-beef.webp","images/recipe-cn-cabbage.webp","images/recipe-cn-cauliflower.webp","images/recipe-cn-celery.webp","images/recipe-cn-chicken-rice.webp","images/recipe-cn-chicken.webp","images/recipe-cn-cold-noodles.webp","images/recipe-cn-crepes.webp","images/recipe-cn-cucumber.webp","images/recipe-cn-custard.webp","images/recipe-cn-dumplings.webp","images/recipe-cn-eggplant.webp","images/recipe-cn-eggwhite.webp","images/recipe-cn-fish.webp","images/recipe-cn-lettuce.webp","images/recipe-cn-melon.webp","images/recipe-cn-pepper-pork.webp","images/recipe-cn-radish-cake.webp","images/recipe-cn-radish.webp","images/recipe-cn-shrimp.webp","images/recipe-cn-spring-roll.webp","images/recipe-cn-sprouts.webp","images/recipe-cn-tofu.webp","images/recipe-cn-tomato-noodles.webp","images/recipe-cn-tomato.webp","images/recipe-cn-veg-rice.webp","images/recipe-cn-zucchini.webp","images/recipe-pancakes.webp","images/recipe-rice.webp","images/recipe-salad.webp","images/recipe-salmon.webp","images/salmon-hero.webp","images/shop-dialyvite.webp","images/shop-kate.webp","images/shop-mason-label.webp","images/shop-mason.webp","images/shop-nepro-berry.webp","images/shop-nepro-pecan.webp","images/shop-nepro-vanilla.webp","images/shop-nepro.webp","images/shop-nova-cafe.webp","images/shop-nova-strawberry.webp","images/shop-nova-vanilla.webp","images/shop-novasource.webp","images/shop-prosource.webp","images/shop-renaplex.webp","manifest.webmanifest","assets/index-Ctzf7rMZ.css","assets/index-C6UL1hq4.js","index.html"].map(file => new URL(file, scope).href);
const home = new URL('index.html', scope).href;
const api = new URL('api/', scope).href;
const gallery = new URL('images/catalog/', scope).href;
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
    const saved = await cache.match(request, { ignoreVary: true });
    if (saved) return saved;
    const response = await fetch(event.request);
    if (url.href.startsWith(gallery) && response.ok && response.headers.get('content-type')?.startsWith('image/')) {
      try { await cache.put(request, response.clone()); } catch {}
    }
    return response;
  }));
});
