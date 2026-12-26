// Anteprima del link di Kosmico (Open Graph e Twitter card): i tag ci sono, gli indirizzi sono assoluti e puntano a file che esistono davvero,
// le immagini sono JPEG di 1200×630 px e abbastanza leggere (WhatsApp scarta le anteprime troppo pesanti).
// Uso: node tools/kosmico/prova-og.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASE = 'https://kosmico.app/';                                // l'indirizzo pubblico: la cartella kosmico/ ne è la radice (wrangler.jsonc)
const html = fs.readFileSync(path.join(R, 'kosmico/index.html'), 'utf8');
let bad = 0;
const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };

// i tag <meta property|name="…" content="…">
const meta = {}, tutti = [];
for (const m of html.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"\s*\/?>/g)) { meta[m[1]] = m[2]; tutti.push(m[1]); }
const canonical = (/<link\s+rel="canonical"\s+href="([^"]+)"/.exec(html) || [])[1];

for (const k of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:locale',
  'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt']) ok(`c'è ${k}`, !!meta[k] && meta[k].trim().length > 0);
ok('og:type è website', meta['og:type'] === 'website');
ok('twitter:card è summary_large_image (immagine larga)', meta['twitter:card'] === 'summary_large_image');
ok('og:title non troppo lungo (≤ 70)', (meta['og:title'] || '').length > 0 && meta['og:title'].length <= 70, (meta['og:title'] || '').length);
ok('og:description non troppo lunga (≤ 160)', (meta['og:description'] || '').length > 0 && meta['og:description'].length <= 160, (meta['og:description'] || '').length);
ok('Twitter ripete titolo, descrizione e immagine di Open Graph', meta['twitter:title'] === meta['og:title'] && meta['twitter:description'] === meta['og:description'] && meta['twitter:image'] === meta['og:image'] && meta['twitter:image:alt'] === meta['og:image:alt']);
ok('og:url e link canonico sono lo stesso indirizzo assoluto', meta['og:url'] === canonical && canonical === BASE, [meta['og:url'], canonical]);
ok('nella pagina non resta il vecchio indirizzo, con il nome di chi l’ha fatta', !/https?:\/\/[\w-]+\.github\.io/.test(html));
ok('nessun tag Open Graph ripetuto per sbaglio (a parte og:locale:alternate)', new Set(tutti.filter((k) => k !== 'og:locale:alternate')).size === tutti.filter((k) => k !== 'og:locale:alternate').length);

// l'immagine: indirizzo assoluto → file del repo
const img = meta['og:image'] || '';
ok('og:image è un indirizzo assoluto https dentro il sito pubblico', img.startsWith(BASE + 'assets/') && img.endsWith('.jpg'), img);
const file = path.join(R, 'kosmico', img.replace(BASE, ''));
ok('il file dell’immagine esiste nel repo', fs.existsSync(file), path.relative(R, file));

// JPEG: dimensioni dall'intestazione (marcatore SOF) e peso
function jpeg(f) {
  const b = fs.readFileSync(f);
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), kb: Math.round(b.length / 1024) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
for (const f of new Set([file, path.join(R, 'kosmico/assets/og.jpg'), path.join(R, 'kosmico/assets/og-cielo.jpg')])) {
  const nome = path.basename(f);
  if (!fs.existsSync(f)) { ok(`${nome}: manca`, false); continue; }
  const j = jpeg(f);
  ok(`${nome}: è un JPEG di 1200×630`, !!j && j.w === +meta['og:image:width'] && j.h === +meta['og:image:height'] && j.w === 1200 && j.h === 630, j);
  ok(`${nome}: pesa meno di 300 KB`, !!j && j.kb < 300, j && j.kb);
}
// i link dei canali (kosmico.app/youtube…): stessa immagine dell'app, titolo e testo loro, un solo indirizzo d'arrivo
const intestazioni = fs.readFileSync(path.join(R, 'kosmico/_headers'), 'utf8');
for (const [nome, arrivo] of [['youtube', 'https://www.youtube.com/@kosmico_app'], ['instagram', 'https://www.instagram.com/kosmico.app/'], ['facebook', 'https://www.facebook.com/1606545062534786']]) {
  const h = fs.readFileSync(path.join(R, `kosmico/${nome}.html`), 'utf8'), m = Object.fromEntries([...h.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"/g)].map((x) => [x[1], x[2]]));
  ok(`/${nome}: l’immagine è quella dell’app`, ['og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:card'].every((k) => m[k] === meta[k]));
  ok(`/${nome}: indirizzo, titolo e testo suoi`, m['og:url'] === BASE + nome && m['og:title'].startsWith('Kosmico su ') && m['og:title'] === m['twitter:title'] && m['og:description'].length <= 160 && [m['twitter:description'], m.description].every((d) => d === m['og:description']) && m['twitter:image'] === m['og:image'], m['og:title']);
  ok(`/${nome}: porta dove deve, senza tracce né contatori`, [...h.matchAll(/https:\/\/[^"\s]+/g)].map((x) => x[0]).filter((x) => !x.startsWith(BASE)).join() === arrivo && h.includes("location.replace(document.querySelector('a').href)") && intestazioni.includes(`\n/${nome}\n  Cache-Control: public, max-age=0, must-revalidate, no-transform`), arrivo);
}

ok('le immagini si possono rifare: ci sono gli script', ['make-og.cjs', 'fissati/scritte.cjs', 'fissati/componi.py'].every((f) => fs.existsSync(path.join(R, 'tools/kosmico', f))));

console.log(bad ? `\n${bad} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(bad ? 1 : 0);
