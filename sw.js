// خلص ورقك offline cache v245. NETWORK-FIRST (fresh when online, cache when offline/slow). Never touches /go/ or analytics pings.
const CACHE = 'kw-offline-v245-r2';
const PRECACHE = ["/","/app.v245.js","/app.v245.css","/static/styles.css","/manifest.webmanifest","/icons/icon-64.png","/icons/icon-192.png","/icons/icon-512.png","/photos/brand.png","/assets/fonts/aime-300.woff2","/assets/fonts/aime-400.woff2","/assets/fonts/aime-700.woff2","/assets/fonts/aime-800.woff2","/assets/fonts/melange-grotesk-350.woff2","/assets/fonts/melange-grotesk-400.woff2","/assets/fonts/melange-grotesk-500.woff2","/assets/fonts/melange-grotesk-600.woff2"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => fetch(u, { cache: 'reload' }).then((r) => { if (r.ok) return c.put(u, r); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
async function withStaleFlag(res) {
  const at = res.headers.get('X-KW-Cached-At') || '';
  try {
    const html = await res.clone().text();
    const tag = '<script>window.__KW_STALE_AT__=' + JSON.stringify(at) + ';</script>';
    const out = html.indexOf('</body>') >= 0 ? html.replace('</body>', tag + '</body>') : html + tag;
    const h = new Headers(res.headers);
    h.delete('X-KW-Cached-At');
    h.set('Cache-Control', 'no-store');
    return new Response(out, { status: res.status, headers: h });
  } catch (e) { return res; }
}
function offlinePage() {
  const html = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>مفيش نت | خلص ورقك</title><style>body{font-family:system-ui,Tahoma,sans-serif;background:#16213e;color:#fff;margin:0;padding:28px 20px;line-height:1.9}h1{font-size:20px;margin:0 0 10px}p{font-size:15px;opacity:.85;margin:0 0 18px}button{font:inherit;background:#f5c518;color:#16213e;border:0;border-radius:12px;padding:12px 22px;font-weight:700}a{color:#f5c518}</style></head><body><h1>مفيش نت</h1><p>الصفحة دي مش محفوظة على جهازك. وصّل النت وافتحها تاني.</p><p><button onclick="location.reload()">جرّب تاني</button></p><p><a href="/">الرئيسية</a></p></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/go/') || url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // One cache entry per page address. A failed request must never be answered with
      // a different page: if this exact address is not cached we show the offline page.
      const key = url.origin + url.pathname;
      try {
        const r = await Promise.race([fetch(req), timeout(5000)]);
        const ct = r.headers.get('content-type') || '';
        if (ct.includes('text/html') && r.ok) {
          // stamp the copy with when it was taken, so the page can say how old it is
          const body = await r.clone().blob();
          const h = new Headers(r.headers);
          h.set('X-KW-Cached-At', new Date().toISOString());
          cache.put(key, new Response(body, { status: r.status, statusText: r.statusText, headers: h })).catch(() => {});
        }
        return r;
      } catch (err) {
        const hit = await cache.match(key);
        if (hit) return withStaleFlag(hit);
        return offlinePage();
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
