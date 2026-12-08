// Offline first: after one visit the whole app opens with no network.
const CACHE = "linkcortex-v2";
const FILES = ["./", "index.html", "style.css", "app.js", "rules.js", "understand.js", "agents.js", "vendor/qrcode.js", "vendor/jsQR.js", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // network probes must really hit the network
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
