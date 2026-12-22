#!/usr/bin/env node
/* Costruisce la versione "Artifact" di Kosmico: una pagina senza <html>/<head>/<body>, un solo file JavaScript
 * (three.js incluso), caratteri incorporati nel CSS e i dati accanto, pronti da pubblicare con lo strumento Artifact.
 *
 * Uso:  node build-artifact.mjs --out /percorso/dist [--no-fonts]
 * Serve esbuild (npm install esbuild nella cartella tools/kosmico).
 * Scrive anche  files.json  con la mappa {percorso pubblicato: file locale} da passare al campo "files".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '..', '..', 'kosmico');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : d; };
const OUT = path.resolve(opt('out', path.join(here, 'dist-artifact')));

let esbuild;
try { esbuild = await import('esbuild'); } catch (e) {
  const alt = process.env.ESBUILD_DIR;
  if (!alt) { console.error('esbuild non trovato: npm install esbuild (oppure ESBUILD_DIR=/percorso/node_modules/esbuild)'); process.exit(1); }
  const m = await import(path.join(alt, 'lib', 'main.js')); esbuild = m.default || m;
}
esbuild = esbuild.default && esbuild.default.build ? esbuild.default : esbuild;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------------------------------------- JavaScript
await esbuild.build({
  entryPoints: [path.join(SRC, 'js', 'main.js')],
  bundle: true, format: 'esm', splitting: true, minify: true, target: 'es2022', legalComments: 'none',
  outdir: OUT, entryNames: 'kosmico', chunkNames: 'c/[name]-[hash]',
  alias: { three: path.join(SRC, 'vendor/three/three.module.js'), 'three/addons': path.join(SRC, 'vendor/three/addons') },
  define: { __KOSMICO_B64__: 'true' },
  logLevel: 'warning',
});

// ---------------------------------------------------------------------------------------------- CSS (caratteri incorporati)
let css = fs.readFileSync(path.join(SRC, 'css', 'kosmico.css'), 'utf8');
if (!opt('no-fonts', false)) {
  css = css.replace(/url\((?:'|")?\.\.\/fonts\/([^)'"]+)(?:'|")?\)/g, (m, f) => {
    const b = fs.readFileSync(path.join(SRC, 'fonts', f));
    return `url(data:font/woff2;base64,${b.toString('base64')})`;
  });
}

// ---------------------------------------------------------------------------------------------- pagina
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const title = (html.match(/<title>([^<]*)<\/title>/) || [, 'Kosmico'])[1];
const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
let body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
body = body.replace(/<script type="module" src="[^"]*"><\/script>/, '').trim();
const page = `<title>${title}</title>
<meta name="description" content="${desc}">
<style>
${css}
</style>
${body}
<script type="module" src="kosmico.js"></script>
`;
fs.writeFileSync(path.join(OUT, 'page.html'), page);

// ---------------------------------------------------------------------------------------------- dati e texture (copiati accanto alla pagina)
const list = [];
const copyDir = (rel, exts) => {
  const dir = path.join(SRC, rel);
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { copyDir(path.join(rel, f), exts); continue; }
    if (exts && !exts.some((e) => f.endsWith(e))) continue;
    const to = path.join(OUT, rel, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(p, to);
    list.push(path.posix.join(rel.split(path.sep).join('/'), f));
  }
};
copyDir('data', ['.json']);
// il catalogo stellare binario viaggia come testo base64 (i file .bin non sono ammessi dall'Artifact)
fs.writeFileSync(path.join(OUT, 'data', 'stars.b64.txt'), fs.readFileSync(path.join(SRC, 'data', 'stars.bin')).toString('base64'));
list.push('data/stars.b64.txt');
copyDir('assets/tex', ['.jpg', '.png']);
copyDir('assets/neb', ['.webp']);
list.push('kosmico.js');
const chunks = path.join(OUT, 'c');
if (fs.existsSync(chunks)) for (const f of fs.readdirSync(chunks)) list.push('c/' + f);

// elenco pronto per il campo "files" dello strumento Artifact (con il tipo dichiarato dove non si deduce dall'estensione)
const TYPES = {};
const entries = list.map((p) => (TYPES[path.extname(p)] ? { path: p, contentType: TYPES[path.extname(p)] } : { path: p }));
fs.writeFileSync(path.join(OUT, 'files.json'), JSON.stringify(entries));
let total = fs.statSync(path.join(OUT, 'page.html')).size;
for (const p of list) total += fs.statSync(path.join(OUT, p)).size;
console.log(`pagina ${(fs.statSync(path.join(OUT, 'page.html')).size / 1024).toFixed(0)} kB · ${list.length} file · totale ${(total / 1048576).toFixed(1)} MB → ${OUT}`);
