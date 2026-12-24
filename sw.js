/* Dùng được khi mất mạng: luôn lấy bản mới trên mạng trước, mạng hỏng mới dùng bản đã cất. */
const CACHE = "levang-offline";

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const pages = ["./", "listening.html", "huongdan.html"], files = new Set(pages);
    for (const p of pages) {
      const html = await (await fetch(p, { cache: "no-cache" })).text();
      for (const m of html.matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+\.(?:js|css|svg|png|json)(?:\?v=\d+)?)"/g)) files.add(m[1]);
    }
    await Promise.allSettled([...files].map(f => c.add(f)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await c.match(req) || await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
