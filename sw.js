// خلص ورقك offline cache v118. NETWORK-FIRST (fresh when online, cache when offline/slow). Never touches /go/ or analytics pings.
const CACHE = 'kw-offline-v118';
const PRECACHE = ["/","/app.v118.css","/app.v118.js","/static/styles.css","/manifest.webmanifest","/icons/icon-64.png","/icons/icon-192.png","/icons/icon-512.png","/photos/brand.png","/assets/fonts/aime-300.woff2","/assets/fonts/aime-400.woff2","/assets/fonts/aime-700.woff2","/assets/fonts/aime-800.woff2","/assets/fonts/melange-grotesk-350.woff2","/assets/fonts/melange-grotesk-400.woff2","/assets/fonts/melange-grotesk-500.woff2","/assets/fonts/melange-grotesk-600.woff2"];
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

const PUSH_API = 'https://khalaswarak-push.khalaswarak.workers.dev';
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let m = { title: 'خلص ورقك', body: 'فيه تحديث جديد في التطبيق', url: '/' };
    try { const r = await fetch(PUSH_API + '/latest', { cache: 'no-store' }); if (r.ok) m = await r.json(); } catch (err) {}
    await self.registration.showNotification(m.title, { body: m.body, icon: '/icons/icon-192.png', badge: '/icons/icon-64.png', dir: 'rtl', lang: 'ar', tag: 'kw-' + (m.id || 'latest'), data: { url: m.url || '/' } });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
})
