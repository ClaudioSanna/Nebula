#!/usr/bin/env node
// Prova dei sistemi di esopianeti: nessuna scheda con «0 anni luce» o numeri mancanti, e nessun sistema messo a una distanza inventata. Solo Node, niente browser.
//   node tools/kosmico/prova-esopianeti.mjs
import { readFileSync } from 'node:fs';
import { ExoSystems, DISTANZE } from '../../kosmico/js/exo.js';
import { autoCard } from '../../kosmico/js/cardsauto.js';
const data = JSON.parse(readFileSync(new URL('../../kosmico/data/exoplanets.json', import.meta.url), 'utf8')), exo = new ExoSystems({ world: null }, data), app = { catalog: { exo } }, PC = 3.0856775814913673e13;
let bad = 0, n = 0; const ok = (c, t) => { if (!c) { bad++; if (bad < 25) console.log('✗ ' + t); } };
const senza = [];
for (const h of exo.hosts.values()) {
  const pc = Math.hypot(...exo.posOf(h)) / PC; if (!(h.dist > 0)) senza.push(h.name); else ok(Math.abs(pc / h.dist - 1) < 1e-6, `${h.name}: disegnato a ${pc.toFixed(1)} pc, ma è a ${h.dist}`);
  const nome = { it: h.name, en: h.name };
  for (const e of [{ kind: 'system', id: 'exo:' + h.name, name: nome, host: h }, ...h.planets.map((p) => ({ kind: 'exoplanet', id: 'exop:' + p.pl_name, name: { it: p.pl_name, en: p.pl_name }, host: h, planet: p }))]) {
    n++; const c = autoCard(app, e, null);
    for (const l of ['it', 'en']) {
      const t = [c.lead, ...c.facts.flatMap((f) => [f.v, f.c])].filter(Boolean).map((x) => x[l] ?? x);
      ok(!t.some((x) => /—|NaN|undefined|null|(^|\s)0 (anni luce|ly|light|pc)/.test(x)), `${e.id} (${l}): ${t.find((x) => /—|NaN|undefined|null|(^|\s)0 (anni luce|ly|light|pc)/.test(x))}`);
    }
  }
}
ok(senza.join() === 'OGLE-2016-BLG-1227L', `sistemi senza distanza: ${senza.join(', ')} (atteso solo OGLE-2016-BLG-1227L). Se l'archivio è stato aggiornato, completare DISTANZE in exo.js`);
for (const k of Object.keys(DISTANZE)) ok(exo.hosts.has(k), `DISTANZE: ${k} non è nell'archivio`);
const L = exo.hosts.get('Luhman 16 A'), ly = L.dist * 3.26156; ok(ly > 6.4 && ly < 6.6, `Luhman 16 a ${ly} anni luce`);
if (process.argv.includes('-v')) for (const k of [...Object.keys(DISTANZE), 'OGLE-2016-BLG-1227L']) { const h = exo.hosts.get(k), c = autoCard(app, { kind: 'system', id: 'exo:' + k, name: { it: k, en: k }, host: h }, null), p = autoCard(app, { kind: 'exoplanet', id: 'x', name: { it: '', en: '' }, host: h, planet: h.planets[0] }, null); console.log(k, '|', c.lead.it, '|', p.lead.it, '|', (c.facts.find((f) => /Distanza/.test(f.l.it)) || { c: { it: '' } }).c.it); }
console.log(bad ? `${bad} problemi su ${n} schede` : `tutto ok: ${exo.hosts.size} sistemi, ${n} schede`); process.exit(bad ? 1 : 0);
