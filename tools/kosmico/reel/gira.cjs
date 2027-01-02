// La fabbrica dei reel. Uso:
//   node tools/kosmico/reel/gira.cjs provini <reel> [quanti]      un foglio con i fotogrammi piccoli, scritte comprese (mezzo minuto)
//   node tools/kosmico/reel/gira.cjs gira <reel> [--pezzi 9] [--insieme 3]   le immagini pulite e la musica: il video si divide in pezzi, e tre processi se li dividono (quelli pesanti non fanno aspettare gli altri)
//                                                                 --solo 8,3 rigira solo quei pezzi (poi si rimonta); --svelto accorcia la rincorsa (solo per i video lunghi), --muto non registra di nuovo la musica
//   node tools/kosmico/reel/gira.cjs monta <reel>                 scritte, voce, musica, volume: esce il video pronto (un paio di minuti)
//                                                                 --youtube: lo stesso reel con la chiusa per gli Shorts («su kosmico.app»: lì non c'è una bio), in <fuori>/youtube
//   node tools/kosmico/reel/gira.cjs suono <reel>                 rifà solo il suono e lo unisce alle immagini già montate (pochi secondi; anche con --youtube)
//   node tools/kosmico/reel/gira.cjs tutto <reel>                 riprese e montaggio di fila
//   node tools/kosmico/reel/gira.cjs giri <reel> [--volte 2]      uno Short a giro continuo (giri.mjs) ripetuto di fila in un file solo, <reel>-giri.mp4: per vedere e sentire la giunta
//   node tools/kosmico/reel/gira.cjs riduci <video> --largo       il file da consegnare: dentro i 100 MB (--mega 98 --alto 1440 --passo medium)
//   node tools/kosmico/reel/gira.cjs copertina <video> --largo    la copertina per YouTube (--a 18,35: più fotogrammi fra cui scegliere; --pulito: i fotogrammi interi, 1920×1080, senza scritte)
//   node tools/kosmico/reel/gira.cjs scritte <reel> --a 5,8      le sole scritte a quei secondi, in PNG trasparenti: si posano su un fotogramma già girato (un quarto di minuto)
//   node tools/kosmico/reel/gira.cjs copertina <reel>            la copertina verticale di uno Short, 2160×3840, con il titolo pubblicato (copertine.mjs; anche con --a 5,8 e --bozza 4)
//   node tools/kosmico/reel/gira.cjs corsa <video> --largo        di quanti pixel si sposta il bordo dell'immagine in un fotogramma, ogni mezzo secondo: dove si corre servono le `scie`
// I video lunghi (lunghi.mjs) sono orizzontali: --largo. Con --bozza 3 le immagini si disegnano tre volte più piccole: brutte, ma bastano per vedere tempi e salti
// Un capitolo fatto di molte scene (prima.mjs) si può provare una scena per volta: --parti rimbalzo,zenone
// Per provare un'altra copia dell'app prima di metterla nel repository: --radice <cartella che contiene index.html>
// Dove: --fuori <cartella> (se no, la cartella temporanea del sistema). I video non vanno nel repository: pesano.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn, spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), [cosa, id, quanti] = process.argv.slice(2), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, APP = path.resolve(arg('radice', path.join(ROOT, 'kosmico'))), FUORI = path.resolve(arg('fuori', path.join(os.tmpdir(), 'kosmico-reel'))), LAV = path.join(FUORI, 'lavoro', id || ''); fs.mkdirSync(LAV, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
const corpo = (q) => new Promise((si, no) => { const L = []; q.on('data', (d) => L.push(d)); q.on('end', () => si(Buffer.concat(L))); q.on('error', no); });
const ff = []; let voci = '{}', inglesi = '{}';
const srv = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname);
  try {
    if (p === '/__reel/voci.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(voci); }
    if (p === '/__reel/voci-en.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(inglesi); }
    if (p === '/__reel/f') { const b = await corpo(q); const v = ff[+u.searchParams.get('p') || 0]; await new Promise((si, no) => v.stdin.write(b, (e) => (e ? no(e) : si()))); r.writeHead(200); return r.end(); }
    if (p === '/__reel/foto') { fs.writeFileSync(path.join(FUORI, path.basename(u.searchParams.get('nome'))), await corpo(q)); r.writeHead(200); return r.end(); }
    if (p === '/__reel/wav') { fs.writeFileSync(path.join(LAV, path.basename(u.searchParams.get('nome')) + '.wav32'), await corpo(q)); r.writeHead(200); return r.end(); }
    if (p.startsWith('/__reel/fuori/')) { const f = path.join(FUORI, path.basename(p)); r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); return r.end(fs.readFileSync(f)); }      // la copertina di un film, che nel repository non c'è
    if (p === '/__reel/musica.wav32') { r.writeHead(200); return fs.createReadStream(path.join(LAV, 'musica.wav32')).pipe(r); }
    const q1 = p.endsWith('/') ? p + 'index.html' : p, mia = q1.startsWith('/kosmico/'); let f = mia ? path.join(APP, q1.slice(8)) : path.join(ROOT, q1); if (!f.startsWith(mia ? APP : ROOT)) throw 0;
    if (q1.startsWith('/kosmico/voce/it/') && !fs.existsSync(f)) f = path.join(__dirname, 'voce', path.basename(f));      // la voce registrata solo per i video sta accanto alla fabbrica, non nell'app
    const d = fs.readFileSync(f); r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d);
  } catch (e) { r.writeHead(e && e.code === 'ENOENT' ? 404 : 500); r.end(); }
}).listen(0);
const LARGO = process.argv.includes('--largo'), YT = process.argv.includes('--youtube'), RGBA = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', LARGO ? '1920x1080' : '1080x1920', '-r', '30'], COL = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const avvia = (a, p = 0) => { const f = ff[p] = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...a], { stdio: ['pipe', 'inherit', 'inherit'] }); f.stdin.on('error', () => {}); return new Promise((si, no) => f.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : si()))); }, chiudi = async (p, fine) => { ff[p].stdin.end(); await fine; };
const chiama = (pg, che, x) => pg.evaluate(([c, i, n]) => window.__reel[c](i, n), [che, id, x]), dove = (pg) => pg.evaluate(() => window.__passo).catch(() => '');
async function lavora(B, che) {
  const pezzo = (p) => path.join(LAV, `pezzo${p}.mp4`), elenco = path.join(LAV, 'pezzi.txt'), muto = path.join(LAV, YT ? 'muto-youtube.mp4' : 'muto.mp4'), out = path.join(FUORI, YT ? 'youtube' : '', id + '.mp4'), t0 = Date.now(), aperte = new Map(); let r, fatti = 0;
  const t = setInterval(async () => console.log(id, che, ((Date.now() - t0) / 60000).toFixed(0) + ' min', che === 'gira' ? `pezzi finiti ${fatti}` : '', (await Promise.all([...aperte].map(async ([p, pg]) => `${p}: ${await dove(pg)}`))).join('  ')), 180000);
  if (che === 'provini') r = await chiama(await pagina(B[0]), che, { n: +quanti || 12, passi: +arg('passi', 3), tempiFissi: arg('a') ? arg('a').split(',').map(Number) : null, pulito: process.argv.includes('--pulito'), lato: +arg('lato', 0) });
  if (che === 'scritte') r = await chiama(await pagina(B[0]), 'soloScritte', { secondi: arg('a').split(',').map(Number) });
  if (che === 'copertina') r = await chiama(await pagina(B[0]), che, { a: arg('a') ? arg('a').split(',').map(Number) : null, pulito: process.argv.includes('--pulito'), titolo: (await import('./canale.mjs')).CORTI[id], bozza: +arg('bozza', 1) });
  if (che === 'corsa') r = await chiama(await pagina(B[0]), che, {});
  if (che === 'gira') {
    const N = +arg('pezzi', 9), coda = arg('solo') ? arg('solo').split(',').map(Number) : [N - 1, ...Array(N - 1).keys()]; r = [];      // l'ultimo pezzo per primo: attraversa tutto il video e registra la musica
    await Promise.all(B.map(async (b) => {
      while (coda.length) { const p = coda.shift(), pg = await pagina(b); aperte.set(p, pg); const fine = avvia([...RGBA, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '7', '-threads', '1', '-pix_fmt', 'yuv420p', ...COL, pezzo(p)], p); r[p] = await chiama(pg, che, { p, pezzi: N, da: +arg('da', 0), a: +arg('fino', 0), bozza: +arg('bozza', 1), svelto: process.argv.includes('--svelto'), muto: process.argv.includes('--muto') }); await chiudi(p, fine); aperte.delete(p); await pg.context().close(); fatti++; }
    }));
    fs.writeFileSync(elenco, Array.from({ length: N }, (_, p) => `file 'pezzo${p}.mp4'`).join('\n'));
  }
  if (che === 'monta' || che === 'suono') {
    const pg = await pagina(B[0]); if (che === 'monta') { const fine = avvia(['-f', 'concat', '-safe', '0', '-i', elenco, ...RGBA, '-i', '-', '-filter_complex', '[1:v]scale=in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuva420p[t];[0:v][t]overlay=shortest=1:format=yuv420' + (LARGO ? '' : ',noise=c0s=3:c0f=t+u') + '[v]', '-map', '[v]', '-c:v', 'libx264', ...(LARGO ? ['-preset', 'veryfast', '-crf', '11', '-g', '60'] : ['-preset', 'slow', '-crf', '17', '-g', '120', '-maxrate', '12M', '-bufsize', '18M']), '-x264-params', 'aq-mode=3:deblock=-1,-1', '-pix_fmt', 'yuv420p', ...COL, muto]); r = await chiama(pg, che, { invito: YT ? 'Esploralo gratis su kosmico.app' : undefined }); await chiudi(0, fine); } r = { ...r, suono: await chiama(pg, 'suono') }; fs.mkdirSync(path.dirname(out), { recursive: true });
    // niente `loudnorm`: con la musica bassa alza le pause da solo e rovina le proporzioni. Il volume è già giusto, resta da fermare le punte (a 192 kHz, così non sfuggono fra un campione e l'altro)
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', muto, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', path.join(LAV, 'mix.wav32'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'aresample=192000,alimiter=limit=0.80:attack=4:release=80:level=false,aresample=48000,apad', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out]);
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-ss', '0.9', '-i', out, '-frames:v', '1', '-q:v', '2', out.replace(/mp4$/, 'jpg')]); console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
  }
  if (che === 'giri') { const n = +arg('volte', 2), dopo = path.join(FUORI, id + '-giri.mp4'), mix = path.join(LAV, 'mix.wav32'); execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-stream_loop', n - 1, '-i', muto, '-stream_loop', n - 1, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'aresample=192000,alimiter=limit=0.80:attack=4:release=80:level=false,aresample=48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', dopo].map(String)); r = { file: dopo, MB: +(fs.statSync(dopo).size / 1e6).toFixed(1) }; }
  // un video lungo esce pesante, da archivio: qui diventa quello che si consegna, dentro i 100 MB che Buffer accetta. Due passate, più bit al buio, 1440 righe: YouTube a quel formato dà una compressione migliore a tutti
  if (che === 'riduci') {
    const D = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).stdout, kb = Math.floor((+arg('mega', 98) * 8e6 / D - 2e5) / 1000), alto = arg('alto', '1440'), dopo = path.join(FUORI, `${id}-${alto}.mp4`), st = path.join(LAV, 'passata.log'), x = (n) => ['-vf', `scale=-2:${alto}:flags=lanczos+accurate_rnd,format=yuv420p10le`, '-c:v', 'libx265', '-preset', arg('passo', 'medium'), '-b:v', kb + 'k', ...COL, '-x265-params', `log-level=error:pass=${n}:stats=${st}:aq-mode=3:deblock=-1,-1:keyint=90:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited`];
    for (const a of [[...x(1), '-an', '-f', 'null', '-'], [...x(2), '-tag:v', 'hvc1', '-c:a', 'copy', '-movflags', '+faststart', dopo]]) await new Promise((si, no) => spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', out, ...a], { stdio: 'inherit' }).on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : si())));
    r = { file: dopo, MB: +(fs.statSync(dopo).size / 1e6).toFixed(1), kb };
  }
  clearInterval(t); console.log(che, ((Date.now() - t0) / 60000).toFixed(1) + ' min', JSON.stringify(r, null, 1));
}
async function pagina(b) {
  const pg = await (await b.newContext({ viewport: LARGO ? { width: 960, height: 540 } : { width: 360, height: 640 }, deviceScaleFactor: LARGO ? 2 : 3, locale: 'it-IT', serviceWorkers: 'block' })).newPage(); pg.on('pageerror', (e) => console.log('ERRORE', e.message)); pg.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall|swiftshader|KHR_parallel/i.test(m.text())) console.log(m.type(), m.text().slice(0, 300)); });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/kosmico/?v=earth${LARGO ? '&largo' : ''}${arg('parti') ? '&parti=' + arg('parti') : ''}`); await pg.waitForFunction(() => window.__k && window.__k.ready, null, { timeout: 90000 }); await pg.addScriptTag({ type: 'module', url: '/tools/kosmico/reel/regia.mjs' }); await pg.waitForFunction(() => window.__reel, null, { timeout: 30000 });
  // Playwright si terrebbe una copia di ogni fotogramma spedito (otto megabyte l'uno): in un video lungo la memoria finisce. Da qui in poi non deve più guardare la rete
  await Promise.resolve().then(() => pg._connection.toImpl(pg).delegate._mainFrameSession._client.send('Network.disable')).catch((e) => console.log('attenzione: la memoria può non bastare per i video lunghi (' + e.message + ')')); return pg;
}
(async () => {
  const { raccogli } = await import('../voce/testi.mjs'); const it = (await raccogli('it', 'tutti')).items; const miei = path.join(__dirname, 'voce', 'testi.json'); voci = JSON.stringify({ ...Object.fromEntries(it.map((x) => [x.key, x.base])), ...(fs.existsSync(miei) ? JSON.parse(fs.readFileSync(miei, 'utf8')) : {}) });      // più le frasi registrate solo per i video (voce/): quelle di un racconto non stanno nell'app
  if (LARGO) { const per = (L) => L.reduce((m, x) => { const k = x.fonti[0].replace(/#.*/, ''); (m[k] ||= []).push(x); return m; }, {}), A = per(it), B = per((await raccogli('en', 'tutti')).items); inglesi = JSON.stringify(Object.fromEntries(Object.keys(A).filter((k) => B[k] && B[k].length === A[k].length).flatMap((k) => A[k].map((x, i) => [x.key, B[k][i].base])))); }      // le frasi inglesi stanno nello stesso ordine delle italiane
  while (fs.existsSync(path.join(FUORI, 'ferma'))) await new Promise((y) => setTimeout(y, 5000));      // un file di nome «ferma» nella cartella dei video mette in attesa il reel successivo
  // un processo per pezzo: senza scheda grafica ognuno usa un solo processore
  const avv = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), n = cosa === 'gira' || cosa === 'tutto' ? Math.min(+arg('insieme', 3), +arg('pezzi', 9)) : cosa === 'riduci' || cosa === 'giri' ? 0 : 1, B = []; let ok = true;
  try { for (let i = 0; i < n; i++) B.push(await avv()); for (const c of cosa === 'tutto' ? ['gira', 'monta'] : [cosa]) await lavora(B, c); } catch (e) { ok = false; console.log('NON RIUSCITO:', e.message); }
  await Promise.all(B.map((b) => b.close().catch(() => {}))); srv.close(); process.exit(ok ? 0 : 1);
})();
