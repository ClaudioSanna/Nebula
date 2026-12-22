#!/usr/bin/env node
// Prova «Chiedi a Rigel» senza browser: capisce la domanda (tipo, parole) e sceglie il paragrafo giusto sulle schede di tools/kosmico/voce/schede.json.
//   node tools/kosmico/prova-domande.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { intentOf, ngrams, keywords, pick } from '../../kosmico/js/askcore.js';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const S = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(AQUI, 'voce/schede.json'), 'utf8')).schede.map((c) => [c.id, c.n.map(([sec, text]) => ({ sec, text }))]));
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
// [domanda, id scheda, nome del soggetto, tipo atteso, sezione attesa ('' = nessuna risposta, 'numbers')]
const T = [
  ['Perché il Sole brilla?', 'sun', 'sole', 'principle', 'principle'],
  ['Come si è formata la Luna?', 'moon', 'luna', 'origin', 'origin'],
  ['Che cosa significa Betelgeuse?', 's:25821', 'betelgeuse', 'etym', 'etym'],
  ['Chi scoprì Nettuno?', 'neptune', 'nettuno', 'story', 'story'],
  ['Quanto è grande Giove?', 'jupiter', 'giove', 'numbers', 'numbers'],
  ['Cos’è Saturno?', 'saturn', 'saturno', 'what', 'lead'],
  ['Quanto tempo ci mette la Terra a girare intorno al Sole?', 'earth', 'terra', 'rhythm', 'rhythm'],
  ['Perché Marte è rosso?', 'mars', 'marte', 'principle', 'principle'],
  ['Che prezzo ha la pizza su Marte?', 'mars', 'marte', null, ''],
];
for (const [q, id, sub, want, sec] of T) {
  const it = intentOf(q); ok(it === want, `${q}: tipo ${it}, atteso ${want}`);
  ok(ngrams(q).some((g) => g.includes(sub)), `${q}: soggetto «${sub}» non tra ${ngrams(q).slice(0, 6)}`);
  const nodes = S[id]; if (!nodes) { ok(false, `${id}: manca la scheda`); continue; }
  const r = pick(nodes, q, sub, it);
  const got = r.kind === 'numbers' ? 'numbers' : r.kind === 'none' ? '' : r.paras[0] && r.paras[0].sec;
  ok(got === sec, `${q}: risposta da «${got}», attesa «${sec}»`);
  console.log(`${got === sec && it === want ? '✓' : '✗'} ${q} → ${r.kind}/${got}${r.paras[0] ? ' · ' + r.paras[0].text.slice(0, 70) + '…' : ''}`);
}
console.log(bad ? `${bad} problemi` : 'tutto ok'); process.exit(bad ? 1 : 0);
