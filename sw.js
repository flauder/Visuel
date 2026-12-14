/* Service worker Studio Exécutif : l'application s'ouvre et fonctionne sans réseau.
   Les appels aux API (Gemini, OpenAI, Openverse, Pollinations) restent en ligne. */
const VERSION = "studio-executif-guide-v1-4-one";
const APP_SHELL = [
      "./",
      "assets/app.css",
      "assets/fonts.css",
      "fonts/inter-latin-400-normal.woff2",
      "fonts/inter-latin-500-normal.woff2",
      "fonts/inter-latin-600-normal.woff2",
      "fonts/inter-latin-700-normal.woff2",
      "fonts/inter-latin-800-normal.woff2",
      "fonts/inter-latin-ext-400-normal.woff2",
      "fonts/inter-latin-ext-500-normal.woff2",
      "fonts/inter-latin-ext-600-normal.woff2",
      "fonts/inter-latin-ext-700-normal.woff2",
      "fonts/inter-latin-ext-800-normal.woff2",
      "fonts/playfair-display-latin-500-normal.woff2",
      "fonts/playfair-display-latin-600-normal.woff2",
      "fonts/playfair-display-latin-700-normal.woff2",
      "fonts/playfair-display-latin-800-normal.woff2",
      "icons/apple-touch-icon.png",
      "icons/favicon-32.png",
      "icons/icon-192.png",
      "icons/icon-512.png",
      "icons/icon-maskable-512.png",
      "index.html",
      "studio.html",
      "studio.css",
      "studio.js",
      "studio-voice.js",
      "studio-cinema.js",
      "studio-mobile.js",
      "studio-mobile.css",
      "studio-mobile.webmanifest",
      "studio-guide.html",
      "studio-guide.css",
      "studio-guide.js",
      "studio-guide-bridge.js",
      "manifest.webmanifest",
      "vendor/html2canvas.min.js",
      "vendor/jspdf.umd.min.js",
      "vendor/pptxgen.bundle.js",
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('studio-executif-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(res => {
        if(res.ok){const copy = res.clone();caches.open(VERSION).then(c => c.put(req, copy));}
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
