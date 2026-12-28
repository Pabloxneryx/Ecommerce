// Réseau d'abord pour rester à jour, copie locale dès que le réseau manque ou tarde.
const C = "autonomie-v1", FILES = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? "./" : e.request;
  const net = fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(C)).put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise((ok) => setTimeout(ok, 3000));
  e.respondWith((async () => {
    const hit = await caches.match(key);
    if (!hit) return net;
    return (await Promise.race([net, slow]).catch(() => null)) || hit;
  })());
});
