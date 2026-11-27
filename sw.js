// One-shot kill switch: wipes every cache this origin's service workers ever
// stored, unregisters, and forces open tabs onto the network. No fetch handler,
// so nothing is ever intercepted or cached again.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
            .then(function () { return self.clients.claim(); })
            .then(function () { return self.registration.unregister(); })
            .then(function () { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }); })
            .then(function (clients) {
                clients.forEach(function (client) { client.navigate(client.url).catch(function () {}); });
            })
    );
});


