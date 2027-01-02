/* Keeps the game on the phone. It opens from the saved copy at once, and a newer version is fetched quietly for next time. */
const C = 'rickshaw-v14';
const FILES = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(C);
    await c.add(new Request('/', { cache: 'no-cache' }));
    await Promise.all(FILES.slice(1).map(f => c.add(f).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/.well-known/')) return;
  const home = r.mode === 'navigate' && (u.pathname === '/' || u.pathname === '/index.html');
  if (r.mode === 'navigate' && !home) return;
  const key = home ? '/' : u.pathname;
  if (!home && !FILES.includes(key)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), old = await c.match(key);
    const fresh = fetch(key, { cache: 'no-cache' }).then(async n => {
      if (n.ok && !n.redirected) await c.put(key, n.clone());
      return n;
    });
    if (old) { e.waitUntil(fresh.catch(() => {})); return old; }
    return fresh;
  })());
});
