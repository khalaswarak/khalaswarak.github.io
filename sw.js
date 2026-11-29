// خلص ورقك offline cache v53. NETWORK-FIRST (fresh when online, cache when offline/slow). Never touches /go/ or analytics pings.
const CACHE = 'kw-offline-v53';
const PRECACHE = ["/","/app.v53.css","/app.v53.js","/static/styles.css","/manifest.webmanifest","/icons/icon-64.png","/icons/icon-192.png","/icons/icon-512.png","/photos/brand.png","/assets/fonts/aime-300.woff2","/assets/fonts/aime-400.woff2","/assets/fonts/aime-700.woff2","/assets/fonts/aime-800.woff2","/assets/fonts/melange-grotesk-350.woff2","/assets/fonts/melange-grotesk-400.woff2","/assets/fonts/melange-grotesk-500.woff2","/assets/fonts/melange-grotesk-600.woff2"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => fetch(u, { cache: 'reload' }).then((r) => { if (r.ok) return c.put(u === '/' ? '/shell' : u, r); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/go/') || url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const r = await Promise.race([fetch(req), timeout(5000)]);
        const ct = r.headers.get('content-type') || '';
        if (ct.includes('text/html') && (r.ok || r.status === 404)) cache.put('/shell', r.clone());
        return r;
      } catch (err) {
        const hit = await cache.match('/shell');
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const versioned = /^\/app\.v\d+\.(js|css)$/.test(url.pathname);
    if (versioned) { const hit = await cache.match(req); if (hit) return hit; }
    try {
      const r = await Promise.race([fetch(req), timeout(6000)]);
      if (r.ok) cache.put(req, r.clone());
      return r;
    } catch (err) {
      const hit = await cache.match(req);
      if (hit) return hit;
      throw err;
    }
  })());
});
