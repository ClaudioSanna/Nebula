// Kosmico: service worker minimo. Le risorse dell'app (codice, dati, texture) si salvano alla prima visita e si riaprono anche senza rete;
// a ogni apertura con rete si aggiornano in sottofondo (stale-while-revalidate). Per forzare un aggiornamento, cambia VERSION.
// Il manifest e le icone fanno eccezione: si chiedono prima alla rete (con un tempo massimo di 4 s, poi vale la copia salvata),
// così un'icona nuova arriva subito anche all'installazione dell'app; senza rete si usa la copia salvata.
const VERSION = 'kosmico-11';
const FRESH = /\/(manifest\.webmanifest|assets\/icon[^/]*)$/;
// Le registrazioni della voce (voce/it/<impronta del testo>.mp3) non cambiano mai con lo stesso nome: si prendono dalla copia salvata, senza richiederle ogni volta alla rete
// (se si rifà una registrazione basta cambiare VERSION). Una volta ascoltate, funzionano anche senza rete.
// Stanno in una cache loro, che non cambia con le versioni dell'app: una nuova versione non fa riscaricare ore di voce.
const VOCE = /\/voce\/[a-z]{2}\/[^/]+\.mp3$/, CLIPS = 'kosmico-voce';
async function cacheFirst(r) {
  const c = await caches.open(CLIPS), hit = await c.match(r); if (hit) return hit;
  try { const res = await fetch(r); if (res.ok && res.type === 'basic') c.put(r, res.clone()); return res; } catch (err) { return new Response('', { status: 504, statusText: 'offline' }); }
}
async function networkFirst(r) {
  const c = await caches.open(VERSION);
  try {
    const res = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 4000))]);
    if (res.ok && res.type === 'basic') c.put(r, res.clone());
    return res;
  } catch (err) { return (await c.match(r)) || new Response('', { status: 504, statusText: 'offline' }); }
}
// Ciò che l'app carica solo al bisogno (schede dei corpi, atlante dei nomi, il muxer per i video) si mette da parte subito, così funziona senza rete
// anche se non l'hai mai aperto prima. Se un file non arriva non si blocca nulla: lo si salverà alla prima volta che serve.
const LAZY = ['js/cards/solar.js', 'js/cards/solar-earth.js', 'js/cards/solar-outer.js', 'js/cards/solar-moons.js', 'js/cards/solar-far-moons.js', 'js/cards/solar-uranus-moons.js', 'js/cards/solar-saturn-minor.js',
  'js/cards/solar-small.js', 'js/cards/solar-minor.js', 'js/cards/solar-comets.js', 'js/cards/solar-probes.js', 'js/cards/stars.js', 'js/cards/exo.js', 'js/cards/deep.js', 'js/cards/galaxy.js',
  'data/names.json', 'vendor/mp4-muxer/mp4-muxer.mjs', 'js/voci.js', 'voce/indice.json', 'voce/indice-schede.json'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(LAZY.map((p) => fetch(new URL(p, self.location), { cache: 'no-cache' }).then((res) => { if (res.ok && res.type === 'basic') return c.put(new URL(p, self.location).href, res); }))))
    .catch(() => {}));
});
// La pagina manda l'elenco di ciò che ha già caricato (la prima visita non passava dal service worker): lo si salva se non c'è già.
self.addEventListener('message', (e) => {
  const urls = e.data && e.data.warm; if (!Array.isArray(urls)) return;
  e.waitUntil((async () => {
    const main = await caches.open(VERSION), clips = await caches.open(CLIPS);
    for (const raw of urls.slice(0, 400)) {
      try {
        const u = new URL(raw); if (u.origin !== location.origin || FRESH.test(u.pathname)) continue;
        const c = VOCE.test(u.pathname) ? clips : main;
        if (await c.match(u.href)) continue;
        const res = await fetch(u.href); if (res.ok && res.type === 'basic') await c.put(u.href, res);
      } catch (err) { /* sarà per la prossima volta */ }
    }
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION && k !== CLIPS) await caches.delete(k); await self.clients.claim(); })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (FRESH.test(u.pathname)) { e.respondWith(networkFirst(r)); return; }
  if (VOCE.test(u.pathname)) { e.respondWith(cacheFirst(r)); return; }
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(r);
    const net = fetch(r).then((res) => { if (res.ok && res.type === 'basic') c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('', { status: 504, statusText: 'offline' });
  })());
});
