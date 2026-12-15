import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import { gallery } from "./catalog.js";

function publicFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? publicFiles(file) : [file];
  });
}

let config;

export default defineConfig({
  plugins: [
    {
      name: "offline-app-shell",
      apply: "build",
      configResolved(resolved) {
        config = resolved;
      },
      generateBundle: {
        order: "post",
        handler(options, bundle) {
          const files = publicFiles(config.publicDir);
          const manifestFile = "manifest.webmanifest";
          const manifest = JSON.parse(
            readFileSync(path.join(config.publicDir, manifestFile), "utf8"),
          );
          if (config.base.startsWith("/")) manifest.id = config.base;
          const manifestSource = JSON.stringify(manifest, null, 2) + "\n";
          this.emitFile({
            type: "asset",
            fileName: manifestFile,
            source: manifestSource,
          });
          const hash = createHash("sha256");
          hash.update(manifestSource);
          for (const file of files) hash.update(readFileSync(file));
          for (const output of Object.values(bundle)) {
            hash.update(output.type === "asset" ? output.source : output.code);
          }
          const version = hash.digest("hex").slice(0, 12);
          // Cache covers and the existing Mason label up front. Other original
          // photos load only for the product the visitor actually opens.
          const covers = new Set(Object.values(gallery).map(photos =>
            "images/catalog/" + photos[0].file
          ));
          covers.add("images/catalog/vit-mason-facts.jpg");
          const urls = new Set([
            ...files.map(file => path.relative(config.publicDir, file).split(path.sep).join("/"))
              .filter(file => !file.startsWith("images/catalog/") || covers.has(file)),
            ...Object.keys(bundle),
          ]);
          if (config.mode === "trial") {
            this.emitFile({ type: "asset", fileName: ".nojekyll", source: "" });
          }
          this.emitFile({
            type: "asset",
            fileName: "sw.js",
            source: `
const scope = self.registration.scope;
const cachePrefix = 'renalmate-shell:' + scope + ':';
const cacheName = cachePrefix + ${JSON.stringify(version)};
const assets = ${JSON.stringify([...urls])}.map(file => new URL(file, scope).href);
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
`,
          });
        },
      },
    },
  ],
});
