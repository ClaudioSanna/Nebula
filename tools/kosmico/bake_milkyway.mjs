// Cuoce il cielo della Via Lattea (vista dal Sole) dal modello analitico di kosmico/js/galmodel.js.
// Uso: node bake_milkyway.mjs /percorso/uscita.rgba   (poi bake_milkyway.py lo converte in JPEG)
import { bakeSky } from '../../kosmico/js/galmodel.js';
import fs from 'fs';
const W = 1024, H = 512;
const out = process.argv[2] || '/tmp/milkyway.rgba';
const sky = bakeSky(W, H, { gain: 0.30, dustK: 0.0010, dBase: 0.12, dClump: 1.1, floor: 0.045, gamma: 1.5, steps: 72 });
fs.writeFileSync(out, Buffer.from(sky.buffer));
console.log('ok', W, H, out);
