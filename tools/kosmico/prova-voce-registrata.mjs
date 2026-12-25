// Prova della voce registrata (kosmico/voce/): ogni frammento che l'app dice ha la sua registrazione, i file e gli indici si corrispondono,
// i file sono MP3 veri e di peso sensato, nessuna chiave si ripete per testi diversi. Senza browser, senza rete.
// Due pacchetti: 1 = ciò che serve subito (viaggi, contemplazione, Sole, Origine, apertura) → indice.json, deve essere tutto registrato;
// 2 = le schede dei corpi (molte ore) → indice-schede.json, si registra a fasi: la prova ne dice a che punto è, e controlla ciò che c'è.
// Se un testo cambia, la sua registrazione non c'è più e questa prova lo dice: per rifarla, `node tools/kosmico/voce/genera.mjs` (vedi docs/kosmico-stato.md).
// Intanto l'app, per quel frammento, parla con la voce del telefono.
// Uso: node tools/kosmico/prova-voce-registrata.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { raccogli, PACCHETTI } from './voce/testi.mjs';

let fail = 0;
const ok = (nome, cond, extra) => { console.log((cond ? 'ok   ' : 'FAIL ') + nome + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!cond) fail++; };
const QUI = path.dirname(fileURLToPath(import.meta.url)), VOCE = path.resolve(QUI, '../../kosmico/voce'), KOS = path.resolve(QUI, '../../kosmico');
const leggi = (f) => { try { return JSON.parse(fs.readFileSync(path.join(VOCE, f), 'utf8')); } catch (e) { return null; } };
const ix1 = leggi('indice.json'), ix2 = leggi('indice-schede.json') || { v: 1, voce: 'Iapetus', clip: { it: {} } };
ok('l’indice c’è ed è nel formato giusto', !!ix1 && ix1.v === 1 && ix1.voce === 'Iapetus' && ix1.clip && typeof ix1.clip.it === 'object', ix1 && { v: ix1.v, voce: ix1.voce });
if (!ix1) { console.log('\nSenza indice non si può continuare.'); process.exit(1); }
ok('l’indice delle schede, se c’è, è nel formato giusto', ix2.v === 1 && ix2.voce === 'Iapetus' && typeof ix2.clip.it === 'object');

// la versione del codice e quella del service worker sono la stessa (altrimenti un aggiornamento non raggiunge chi ha la pagina in cache)
{
  const sw = fs.readFileSync(path.join(KOS, 'sw.js'), 'utf8'), ut = fs.readFileSync(path.join(KOS, 'js/util.js'), 'utf8');
  const a = /const VERSION = '([^']+)'/.exec(sw), b = /export const BUILD = '([^']+)'/.exec(ut);
  ok('sw.js VERSION e util.js BUILD coincidono', !!a && !!b && a[1] === b[1], { sw: a && a[1], build: b && b[1] });
}

const sonoMp3 = (b) => b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
for (const lang of Object.keys(ix1.clip)) {
  const dir = path.join(VOCE, lang), c1 = ix1.clip[lang] || {}, c2 = (ix2.clip && ix2.clip[lang]) || {}, chiavi = [...Object.keys(c1), ...Object.keys(c2)];
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)) : [];
  if (!chiavi.length && !files.length) continue;
  const tutte = new Set(chiavi), suDisco = new Set(files);
  ok(`[${lang}] ogni voce degli indici ha il suo file, e ogni file la sua voce`, chiavi.every((k) => suDisco.has(k)) && files.every((k) => tutte.has(k)), { indici: chiavi.length, file: files.length, senzaFile: chiavi.filter((k) => !suDisco.has(k)).slice(0, 3), senzaVoce: files.filter((k) => !tutte.has(k)).slice(0, 3) });
  ok(`[${lang}] nessuna chiave sta in tutti e due gli indici`, Object.keys(c1).every((k) => !(k in c2)), Object.keys(c1).filter((k) => k in c2).slice(0, 3));
  // i file: MP3 veri (intestazione ID3 o sincronismo di frame), peso coerente con la durata (pacchetto 1: 64 kbit/s ≈ 8 KB al secondo; schede: 48 kbit/s ≈ 6 KB al secondo), mai enormi
  for (const [nome, c, kbs] of [['pacchetto 1', c1, 8], ['schede', c2, 6]]) {
    const ks = Object.keys(c); if (!ks.length) continue;
    let veri = 0, strani = [], tot = 0;
    for (const k of ks) {
      let b; try { b = fs.readFileSync(path.join(dir, k + '.mp3')); } catch (e) { continue; }
      tot += b.length; if (sonoMp3(b)) veri++;
      const att = c[k] * kbs; if (b.length < 600 || b.length > 600 * 1024 || b.length < att * 0.6 || b.length > att * 1.5 + 4000) strani.push(k);
    }
    ok(`[${lang}] ${nome}: sono tutti MP3 veri (${ks.length})`, veri === ks.length, { veri, di: ks.length });
    ok(`[${lang}] ${nome}: pesi coerenti con la durata (nessuno vuoto, nessuno enorme)`, strani.length === 0, strani.slice(0, 5));
    ok(`[${lang}] ${nome}: durate sensate (tra 0,3 e ${nome === 'schede' ? 60 : 40} secondi)`, ks.every((k) => c[k] >= 300 && c[k] <= (nome === 'schede' ? 60000 : 40000)), ks.filter((k) => c[k] < 300 || c[k] > (nome === 'schede' ? 60000 : 40000)).slice(0, 5));
    ok(`[${lang}] ${nome}: in tutto meno di ${nome === 'schede' ? 600 : 40} MB (ora ${(tot / 1048576).toFixed(1)} MB)`, tot < (nome === 'schede' ? 600 : 40) * 1048576);
  }
}

// la copertura: tutto ciò che l'app dice dai suoi testi fissi, nel pacchetto 1, ha la registrazione
{
  const { items, conta } = await raccogli('it', 1);
  const mancano = items.filter((x) => !(x.key in ix1.clip.it));
  ok('i frammenti del pacchetto 1 sono tutti registrati (' + items.length + ')', mancano.length === 0, mancano.slice(0, 4).map((x) => x.gruppo + ': ' + x.base.slice(0, 50)));
  ok('il pacchetto 1 ha tutti i suoi gruppi', PACCHETTI[1].every((g) => conta[g] > 0), conta);
  ok('testi diversi hanno chiavi diverse', new Set(items.map((x) => x.key)).size === new Set(items.map((x) => x.base)).size);
  ok('«Rigel» si pronuncia «Righel» solo nel testo mandato alla voce', items.filter((x) => /\bRigel\b/.test(x.base)).every((x) => /\bRighel\b/.test(x.testo) && !/\bRigel\b/.test(x.testo)) && items.filter((x) => !/\bRigel\b/.test(x.base)).every((x) => x.testo === x.base));
  const usate = new Set(items.map((x) => x.key));
  const ghost = Object.keys(ix1.clip.it).filter((k) => !usate.has(k));
  ok('nessuna registrazione del pacchetto 1 è orfana', ghost.length === 0, ghost.slice(0, 4));
}
// le schede: a che punto è la registrazione, e che le registrazioni che ci sono servano a qualcosa
{
  const { items } = await raccogli('it', 2), c2 = ix2.clip.it || {};
  const usate = new Set(items.map((x) => x.key)), orfane = Object.keys(c2).filter((k) => !usate.has(k));
  const sch = items.filter((x) => x.gruppo === 'schede'), nom = items.filter((x) => x.gruppo === 'nomi'), teo = items.filter((x) => x.gruppo === 'teorie'), cer = items.filter((x) => x.gruppo === 'certo');
  const fasi = [1, 2, 3].map((f) => { const l = sch.filter((x) => x.fase === f); return `fase ${f}: ${l.filter((x) => x.key in c2).length}/${l.length}`; });
  console.log(`      (schede: ${sch.filter((x) => x.key in c2).length} frammenti su ${sch.length} registrati — ${fasi.join(', ')}; atlante dei nomi: ${nom.filter((x) => x.key in c2).length}/${nom.length})`);
  ok(`le teorie sulla nascita dell’universo e le risposte di Rigel sono tutte registrate (${teo.length})`, teo.length > 200 && teo.every((x) => x.key in c2), teo.filter((x) => !(x.key in c2)).slice(0, 4).map((x) => x.fonti[0] + ': ' + x.base.slice(0, 50)));
  ok(`la scheda «Che cosa è certo» di Monte d’Accoddi è tutta registrata (${cer.length})`, cer.length === 16 && cer.every((x) => x.key in c2), cer.filter((x) => !(x.key in c2)).map((x) => x.fonti[0] + ': ' + x.base.slice(0, 50)));
  ok('nessuna registrazione delle schede è orfana (un testo cambiato: `node tools/kosmico/voce/pota.mjs --fai`)', orfane.length === 0, orfane.slice(0, 4));
  ok('testi diversi hanno chiavi diverse (schede)', new Set(items.map((x) => x.key)).size === new Set(items.map((x) => x.base)).size);
  ok('nessun frammento di scheda è troppo lungo per una registrazione (≤ 650 caratteri)', items.every((x) => x.base.length <= 650), items.filter((x) => x.base.length > 650).slice(0, 3).map((x) => x.base.length));
}
console.log(fail ? `\n${fail} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE');
process.exit(fail ? 1 : 0);
