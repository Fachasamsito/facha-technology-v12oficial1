const CACHE = "facha-ultra-workspace-v11-chatgpt";
const CORE = [
  "/", "/index.html", "/ftx-ultra.css?v=11", "/ftx-ultra.js?v=11", "/ftx-admin.js?v=11", "/ftx-ai.js?v=11",
  "/tarjeta.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/.netlify/functions/")) return;
  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok && response.type !== "opaque") {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request))
  );
});
