// Kosmico: service worker. Pagina, codice, stile e dati (l'elenco CORE) formano una versione sola: si scaricano tutti insieme quando la versione si installa
// e poi si leggono solo da lì, così non capita mai una pagina vecchia con il codice nuovo (il 22/12/2026 l'app non partiva per questo).
// Perciò OGNI modifica pubblicata deve cambiare VERSION qui e BUILD in js/util.js, altrimenti non arriva a chi ha già aperto l'app;
// un file nuovo va aggiunto a CORE. Controlla tutto tools/kosmico/prova-aggiornamento.mjs.
// Una versione nuova aspetta: la attiva la pagina, all'apertura successiva o con il tocco su «Nuova versione pronta», e subito dopo si ricarica.
// Texture e altre immagini si salvano la prima volta che servono e si aggiornano in sottofondo (stale-while-revalidate).
// Il manifest e le icone fanno eccezione: si chiedono prima alla rete (con un tempo massimo di 4 s, poi vale la copia salvata),
// così un'icona nuova arriva subito anche all'installazione dell'app; senza rete si usa la copia salvata.
const VERSION = 'kosmico-21';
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
const CORE = [
  'css/kosmico.css', 'data/constellations.json', 'data/credits-images.json', 'data/exoplanets.json', 'data/map-coste.json', 'data/names.json', 'data/solar.json',
  'data/stars-names.json', 'data/stars.bin', 'data/stars.meta.json', 'js/ask.js', 'js/askcore.js', 'js/astro.js', 'js/bodies.js', 'js/calendar.js', 'js/calm.js',
  'js/cards.js', 'js/cards/cosmo.js', 'js/cards/deep.js', 'js/cards/exo.js', 'js/cards/galaxy.js', 'js/cards/solar-comets.js', 'js/cards/solar-earth.js', 'js/cards/solar-far-moons.js',
  'js/cards/solar-minor.js', 'js/cards/solar-moons.js', 'js/cards/solar-outer.js', 'js/cards/solar-probes.js', 'js/cards/solar-saturn-minor.js',
  'js/cards/solar-small.js', 'js/cards/solar-uranus-moons.js', 'js/cards/solar.js', 'js/cards/stars.js', 'js/cardsauto.js', 'js/catalog.js', 'js/compare.js',
  'js/cosmos.js', 'js/deepfield.js', 'js/deepsky.js', 'js/diag.js', 'js/editor.js', 'js/exo.js', 'js/galaxy.js', 'js/galmodel.js', 'js/gravity.js', 'js/harmony.js', 'js/here.js',
  'js/hub.js', 'js/i18n.js', 'js/icons.js', 'js/intro.js', 'js/introtesti.js', 'js/kit.js', 'js/lab.js', 'js/labdata.js', 'js/main.js', 'js/names.js', 'js/nav.js',
  'js/nebulae.js', 'js/orbit.js', 'js/origin.js', 'js/place.js', 'js/render.js', 'js/rigel.js', 'js/shaders.js', 'js/share.js', 'js/sky.js', 'js/skyevents.js',
  'js/solarspecs.js', 'js/sound.js', 'js/stars.js', 'js/studio.js', 'js/studioaudio.js', 'js/sundata.js', 'js/sunlife.js', 'js/synth.js', 'js/tours.js', 'js/ui.js',
  'js/util.js', 'js/voci.js', 'js/volumes.js', 'js/world.js', 'vendor/astronomy-engine/astronomy.js', 'vendor/mp4-muxer/mp4-muxer.mjs',
  'vendor/three/addons/postprocessing/ClearPass.js', 'vendor/three/addons/postprocessing/EffectComposer.js', 'vendor/three/addons/postprocessing/MaskPass.js',
  'vendor/three/addons/postprocessing/OutputPass.js', 'vendor/three/addons/postprocessing/Pass.js', 'vendor/three/addons/postprocessing/RenderPass.js',
  'vendor/three/addons/postprocessing/ShaderPass.js', 'vendor/three/addons/postprocessing/UnrealBloomPass.js', 'vendor/three/addons/shaders/CopyShader.js',
  'vendor/three/addons/shaders/LuminosityHighPassShader.js', 'vendor/three/addons/shaders/OutputShader.js', 'vendor/three/three.core.js', 'vendor/three/three.module.js',
  'voce/indice.json', 'voce/indice-schede.json'
];
const BASE = new URL('./', self.location), PAGE = BASE.href, url = (p) => new URL(p, BASE).href;
const IN_CORE = new Set(CORE.map(url));
const isPage = (r, u) => r.mode === 'navigate' && (u.origin + u.pathname === PAGE || u.origin + u.pathname === url('index.html'));
// fino alla 13 le versioni mescolavano file vecchi e nuovi: chi viene da lì passa subito a questa, e la pagina aperta si ricarica una volta da sola
const oldScheme = async () => (await caches.keys()).some((k) => { const m = /^kosmico-(\d+)$/.exec(k); return m && +m[1] < 14; });
async function installAll() {
  const c = await caches.open(VERSION), todo = ['./', ...CORE];
  const one = async (p) => {
    const res = await fetch(url(p), { cache: 'no-cache' });
    if (!res.ok || res.type !== 'basic') throw new Error(p + ' ' + res.status);
    // il server può avere già questo file e ancora il codice di prima: allora si rinuncia, e il browser riprova alla prossima apertura
    if (p === 'js/util.js' && !(await res.clone().text()).includes(`BUILD = '${VERSION}'`)) throw new Error('versioni diverse');
    await c.put(url(p), res);
  };
  try {
    await one('js/util.js');
    await Promise.all(Array.from({ length: 8 }, async () => { while (todo.length) await one(todo.shift()); }));
  } catch (err) { todo.length = 0; await caches.delete(VERSION); throw err; }
}
self.addEventListener('install', (e) => {
  e.waitUntil(installAll().then(async () => { if (await oldScheme()) await self.skipWaiting(); }));
});
// La pagina manda l'elenco di ciò che ha già caricato (la prima visita non passava dal service worker): lo si salva se non c'è già.
self.addEventListener('message', (e) => {
  if (e.data && e.data.skip) { self.skipWaiting(); return; }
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
  e.waitUntil((async () => {
    const old = await oldScheme();
    for (const k of await caches.keys()) if (k !== VERSION && k !== CLIPS) await caches.delete(k);
    await self.clients.claim();
    // non si aspetta la fine: la pagina che si ricarica passa da qui, e resterebbero in attesa l'una dell'altra
    if (old) for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => {});
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (FRESH.test(u.pathname)) { e.respondWith(networkFirst(r)); return; }
  if (VOCE.test(u.pathname)) { e.respondWith(cacheFirst(r)); return; }
  const page = isPage(r, u);
  if (page || IN_CORE.has(u.origin + u.pathname)) {
    e.respondWith((async () => (await (await caches.open(VERSION)).match(page ? PAGE : u.origin + u.pathname)) || fetch(r))());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(r);
    const net = fetch(r).then((res) => { if (res.ok && res.type === 'basic') c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('', { status: 504, statusText: 'offline' });
  })());
});
