// Kosmico: service worker minimo. Le risorse dell'app (codice, dati, texture) si salvano alla prima visita e si riaprono anche senza rete;
// a ogni apertura con rete si aggiornano in sottofondo (stale-while-revalidate). Per forzare un aggiornamento, cambia VERSION.
const VERSION = 'kosmico-1';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(r);
    const net = fetch(r).then((res) => { if (res.ok && res.type === 'basic') c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('', { status: 504, statusText: 'offline' });
  })());
});
