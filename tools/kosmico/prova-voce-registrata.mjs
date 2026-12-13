// Prova della voce registrata (kosmico/voce/): ogni frammento che l'app dice ha la sua registrazione, i file e l'indice si corrispondono,
// i file sono MP3 veri e di peso sensato, nessuna chiave si ripete per testi diversi. Senza browser, senza rete.
// Se un testo dei viaggi, della contemplazione, del Sole o dell'Origine cambia, la sua registrazione non c'è più e questa prova lo dice:
// per rifarla, `node tools/kosmico/voce/genera.mjs` (vedi docs/kosmico-stato.md). Intanto l'app, per quel frammento, parla con la voce del telefono.
// Uso: node tools/kosmico/prova-voce-registrata.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { raccogli, PACCHETTI } from './voce/testi.mjs';

let fail = 0;
const ok = (nome, cond, extra) => { console.log((cond ? 'ok   ' : 'FAIL ') + nome + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) fail++; };
const VOCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../kosmico/voce');
let ix = null; try { ix = JSON.parse(fs.readFileSync(path.join(VOCE, 'indice.json'), 'utf8')); } catch (e) { /* sotto */ }
ok('l’indice c’è ed è nel formato giusto', !!ix && ix.v === 1 && ix.voce === 'Iapetus' && ix.clip && typeof ix.clip.it === 'object', ix && { v: ix.v, voce: ix.voce });
if (!ix) { console.log('\nSenza indice non si può continuare.'); process.exit(1); }

for (const lang of Object.keys(ix.clip)) {
  const dir = path.join(VOCE, lang), chiavi = Object.keys(ix.clip[lang]);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)) : [];
  if (!chiavi.length && !files.length) continue;
  ok(`[${lang}] ogni voce dell’indice ha il suo file, e ogni file la sua voce`, chiavi.every((k) => files.includes(k)) && files.every((k) => k in ix.clip[lang]), { indice: chiavi.length, file: files.length, senzaFile: chiavi.filter((k) => !files.includes(k)).slice(0, 3), senzaVoce: files.filter((k) => !(k in ix.clip[lang])).slice(0, 3) });
  // i file: MP3 veri (intestazione ID3 o sincronismo di frame), peso coerente con la durata a 64 kbit/s (≈ 8 KB al secondo), mai enormi
  let mp3Veri = 0, pesoStrano = [], totale = 0;
  for (const k of chiavi) {
    let b; try { b = fs.readFileSync(path.join(dir, k + '.mp3')); } catch (e) { continue; }
    totale += b.length; if (b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) mp3Veri++;
    const att = ix.clip[lang][k] * 8; if (b.length < 600 || b.length > 400 * 1024 || b.length < att * 0.6 || b.length > att * 1.5 + 4000) pesoStrano.push(k);
  }
  ok(`[${lang}] sono tutti MP3 veri`, mp3Veri === chiavi.length, { veri: mp3Veri, di: chiavi.length });
  ok(`[${lang}] pesi coerenti con la durata (nessuno vuoto, nessuno enorme)`, pesoStrano.length === 0, pesoStrano.slice(0, 5));
  ok(`[${lang}] durate sensate (tra 0,3 e 40 secondi)`, chiavi.every((k) => ix.clip[lang][k] >= 300 && ix.clip[lang][k] <= 40000), chiavi.filter((k) => ix.clip[lang][k] < 300 || ix.clip[lang][k] > 40000).slice(0, 5));
  ok(`[${lang}] in tutto meno di 40 MB (ora ${(totale / 1048576).toFixed(1)} MB)`, totale < 40 * 1048576);
}

// la copertura: tutto ciò che l'app dice dai suoi testi fissi, nel pacchetto 1, ha la registrazione
{
  const { items, conta } = await raccogli('it', 1);
  const mancano = items.filter((x) => !(x.key in ix.clip.it));
  ok('i frammenti del pacchetto 1 sono tutti registrati (' + items.length + ')', mancano.length === 0, mancano.slice(0, 4).map((x) => x.gruppo + ': ' + x.base.slice(0, 50)));
  ok('il pacchetto 1 ha tutti i suoi gruppi', PACCHETTI[1].every((g) => conta[g] > 0), conta);
  ok('testi diversi hanno chiavi diverse', new Set(items.map((x) => x.key)).size === new Set(items.map((x) => x.base)).size);
  ok('«Rigel» si pronuncia «Righel» solo nel testo mandato alla voce', items.filter((x) => /\bRigel\b/.test(x.base)).every((x) => /\bRighel\b/.test(x.testo) && !/\bRigel\b/.test(x.testo)) && items.filter((x) => !/\bRigel\b/.test(x.base)).every((x) => x.testo === x.base));
  const ghost = Object.keys(ix.clip.it).filter((k) => !items.some((x) => x.key === k));
  console.log(`      (${ghost.length} registrazioni non servono più al pacchetto 1: ${ghost.length ? 'sono di un altro pacchetto o di testi cambiati' : 'nessuna'})`);
}
console.log(fail ? `\n${fail} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(fail ? 1 : 0);
