// Un reel finito sotto la lente. Uso: node tools/kosmico/reel/guarda.mjs <reel> [--fuori cartella] [--a 1,5.5,9]
// Misura durata, peso, formato, volume e fotogrammi; cerca i salti (un pezzo che non combacia, un lampo) e i fermi immagine; prepara un foglio con otto fotogrammi: visti/<reel>.jpg.
// Il foglio va GUARDATO: le misure non sanno se l'immagine racconta quello che dice la voce.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
const [id] = process.argv.slice(2), opz = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, FUORI = path.resolve(opz('fuori', path.join(os.tmpdir(), 'kosmico-reel'))), f = path.join(FUORI, id + '.mp4'); let ok = true;
const esito = (b, t) => { if (!b) ok = false; console.log((b ? 'ok   ' : 'NO   ') + t); };
if (!fs.existsSync(f)) { console.log('NO   manca ' + f); process.exit(1); }
const P = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,codec_type,width,height,r_frame_rate,pix_fmt,sample_rate', '-of', 'json', f]).stdout), v = P.streams.find((s) => s.codec_type === 'video') || {}, a = P.streams.find((s) => s.codec_type === 'audio') || {}, D = +P.format.duration, MB = P.format.size / 1e6;
esito(D >= 12 && D <= 60, `durata ${D.toFixed(1)} s (da 12 a 60)`); esito(MB < 100, `peso ${MB.toFixed(1)} MB (meno di 100)`);
// Instagram rifiuta oltre 25 megabit al secondo: conta il secondo più pieno, non la media
const alSecondo = {}; for (const r of spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time,size', '-of', 'csv=p=0', f], { maxBuffer: 1 << 26 }).stdout.toString().split('\n')) { const [t, n] = r.split(','); if (n) alSecondo[Math.floor(+t)] = (alSecondo[Math.floor(+t)] || 0) + +n * 8 / 1e6; }
const pieno = Math.max(...Object.values(alSecondo)); esito(pieno > 0 && pieno < 22, `secondo più pieno ${pieno.toFixed(1)} megabit (meno di 22: Instagram si ferma a 25)`);
esito(v.codec_name === 'h264' && v.width === 1080 && v.height === 1920 && v.r_frame_rate === '30/1' && v.pix_fmt === 'yuv420p', `immagine ${v.codec_name} ${v.width}×${v.height} ${v.r_frame_rate} ${v.pix_fmt}`);
const m = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.toString(), fine = m.slice(m.lastIndexOf('Summary')), I = +(/I:\s+(-?[\d.]+) LUFS/.exec(fine) || [])[1], T = +(/Peak:\s+(-?[\d.]+) dBFS/.exec(fine) || [])[1];
esito(a.codec_name === 'aac' && Math.abs(I + 14) <= 1 && T <= -0.9, `suono ${a.codec_name}, volume ${I} LUFS (−14), picco ${T} dBFS`);
// differenza media fra fotogrammi vicini, in piccolo: un salto spicca su quelli attorno
const W = 90, H = 160, N = W * H, d = [], luce = []; let resto = Buffer.alloc(0), prima = null;
await new Promise((si) => { const p = spawn('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-']); p.stdout.on('data', (b) => { resto = resto.length ? Buffer.concat([resto, b]) : b; let o = 0; for (; resto.length - o >= N; o += N) { const q = resto.subarray(o, o + N); let s = 0, l = 0; for (let i = 0; i < N; i++) { l += q[i]; if (prima) s += Math.abs(q[i] - prima[i]); } if (prima) d.push(s / N); luce.push(l / N); prima = Buffer.from(q); } resto = Buffer.from(resto.subarray(o)); }); p.on('close', si); });
esito(Math.abs(luce.length - D * 30) <= 6, `fotogrammi ${luce.length} (${(D * 30).toFixed(0)} attesi)`);
// i lampi e gli stacchi che la storia vuole (l'esplosione di una supernova, il buio fra due scene): reel.mjs si apre solo nel browser, qui se ne legge il testo
const copioni = fs.readFileSync(new URL('./reel.mjs', import.meta.url), 'utf8'), voluti = JSON.parse((copioni.match(new RegExp(`id: '${id}', lampi: (\\[[\\d., ]+\\])`)) || [, '[]'])[1]);
const media = (x) => [...x].sort((p, q) => p - q)[x.length >> 1], salti = d.map((x, i) => [i + 1, x, media(d.slice(Math.max(0, i - 8), i + 9))]).filter(([n, x, k]) => x > 2 && x > 4 * k + 0.6 && !voluti.some((t) => Math.abs(n / 30 - t) < 0.1)); let fermo = 0, max = 0; for (const x of d) { fermo = x < 0.004 ? fermo + 1 : 0; max = Math.max(max, fermo); }
esito(!salti.length, `salti fra un fotogramma e l’altro: ${salti.length ? salti.slice(0, 8).map(([n, x, k]) => `${(n / 30).toFixed(2)} s (${x.toFixed(1)} contro ${k.toFixed(1)})`).join(', ') : 'nessuno'}`); esito(max < 12, `immagine ferma al massimo per ${max} fotogrammi`); esito(luce[27] > 1.5, `copertina a 0,9 secondi: luce media ${luce[27] && luce[27].toFixed(1)}`);
const S = opz('a') ? opz('a').split(',').map(Number) : [0.9, ...[0.12, 0.26, 0.4, 0.55, 0.7, 0.84].map((x) => x * D), D - 1], V = path.join(FUORI, 'visti'); fs.mkdirSync(V, { recursive: true });
const q = S.map((s) => Math.min(luce.length - 1, Math.round(s * 30))), r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-vf', `select='${q.map((n) => `eq(n,${n})`).join('+')}',scale=400:-2,tile=4x${Math.ceil(q.length / 4)}`, '-frames:v', '1', '-fps_mode', 'passthrough', '-q:v', '3', path.join(V, id + '.jpg')]);
esito(r.status === 0, `foglio da guardare: ${path.join(V, id + '.jpg')}  (secondi ${q.map((n) => (n / 30).toFixed(1)).join(', ')})`); console.log(ok ? 'le misure sono a posto: ora guarda il foglio' : 'QUALCOSA NON VA'); process.exit(ok ? 0 : 1);
