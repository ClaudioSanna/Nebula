// Kosmico: service worker minimo. Le risorse dell'app (codice, dati, texture) si salvano alla prima visita e si riaprono anche senza rete;
// a ogni apertura con rete si aggiornano in sottofondo (stale-while-revalidate). Per forzare un aggiornamento, cambia VERSION.
// Il manifest e le icone fanno eccezione: si chiedono prima alla rete (con un tempo massimo di 4 s, poi vale la copia salvata),
// così un'icona nuova arriva subito anche all'installazione dell'app; senza rete si usa la copia salvata.
const VERSION = 'kosmico-2';
const FRESH = /\/(manifest\.webmanifest|assets\/icon[^/]*)$/;
async function networkFirst(r) {
  const c = await caches.open(VERSION);
  try {
    const res = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 4000))]);
    if (res.ok && res.type === 'basic') c.put(r, res.clone());
    return res;
  } catch (err) { return (await c.match(r)) || new Response('', { status: 504, statusText: 'offline' }); }
}
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (FRESH.test(u.pathname)) { e.respondWith(networkFirst(r)); return; }
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(r);
    const net = fetch(r).then((res) => { if (res.ok && res.type === 'basic') c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('', { status: 504, statusText: 'offline' });
  })());
});
