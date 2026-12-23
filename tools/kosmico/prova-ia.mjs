#!/usr/bin/env node
// Prova di api/ask.js con un Google finto (non chiama nessuno, non costa): risposta, modelli di riserva, credito finito, chiave mancante.
//   node tools/kosmico/prova-ia.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), CHIAVE = 'chiave-finta-da-non-mostrare';
process.env.GEMINI_API_KEY = CHIAVE; for (const k of ['ASK_MODEL', 'ASK_RISERVE', 'ASK_PER_ORA']) delete process.env[k];
let falliti = 0, copione = [], chiamate = [], registro = ''; const vero = console.error; console.error = (...a) => { registro += a.join(' ') + '\n'; };
globalThis.fetch = async (u) => {
  chiamate.push(String(u).match(/models\/([^:]+):/)[1]); const x = copione.shift();
  if (x === 'rete') throw new Error('fetch failed');
  const corpo = typeof x === 'string' ? { candidates: [{ finishReason: x.startsWith('TRONCA:') ? 'MAX_TOKENS' : 'STOP', content: { parts: [{ text: x.replace('TRONCA:', '') }] } }] } : { error: { code: x[0], message: x[1] } };
  return new Response(JSON.stringify(corpo), { status: typeof x === 'string' ? 200 : x[0] });
};
const chiedi = require('../../api/ask.js'); let ip = 0;
async function prova(nome, passi, atteso) {
  copione = [...passi]; chiamate = []; registro = '';
  const res = { statusCode: 0, h: {}, setHeader(k, v) { this.h[k] = v; }, end(t) { this.testo = t || ''; } };
  await chiedi({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.' + ++ip }, body: { q: 'Che cos’è una pulsar?' } }, res);
  const j = JSON.parse(res.testo), ok = res.statusCode === atteso.stato && chiamate.join() === atteso.modelli.join() && (!atteso.error || j.error === atteso.error) && (!atteso.text || j.text === atteso.text) && !(res.testo + registro).includes(CHIAVE) && !/high demand|project/.test(res.testo);
  if (!ok) falliti++; console.log(ok ? 'ok  ' : 'FAIL', nome, ok ? '' : JSON.stringify({ stato: res.statusCode, j, chiamate }));
}
const A = 'gemini-3.8-flash', B = 'gemini-3.7-flash', C = 'gemini-3.5-flash', PIENO = [503, 'This model is currently experiencing high demand.'];
await prova('risponde il primo modello', ['Una stella.'], { stato: 200, modelli: [A], text: 'Una stella.' });
await prova('primo sovraccarico: risponde la riserva', [PIENO, 'Una stella.'], { stato: 200, modelli: [A, B], text: 'Una stella.' });
await prova('due sovraccarichi: risponde la seconda riserva', [PIENO, [500, 'Internal'], 'Una stella.'], { stato: 200, modelli: [A, B, C], text: 'Una stella.' });
await prova('rete caduta: si riprova', ['rete', 'Una stella.'], { stato: 200, modelli: [A, B], text: 'Una stella.' });
await prova('modello ritirato: si passa alla riserva', [[404, 'not found'], 'Una stella.'], { stato: 200, modelli: [A, B], text: 'Una stella.' });
await prova('limite del solo modello: si passa alla riserva', [[429, 'You exceeded your current quota'], 'Una stella.'], { stato: 200, modelli: [A, B], text: 'Una stella.' });
await prova('tutti sovraccarichi: «servizio», non «non attivo»', [PIENO, PIENO, PIENO], { stato: 502, modelli: [A, B, C], error: 'servizio' });
await prova('tetto di spesa: ci si ferma subito', [[429, 'Your project 123 has exceeded its monthly spending cap']], { stato: 402, modelli: [A], error: 'credito' });
await prova('richiesta sbagliata: ci si ferma subito', [[400, 'invalid argument, project 123']], { stato: 502, modelli: [A], error: 'servizio' });
const LUNGA = 'La Luna gira su se stessa nello stesso tempo in cui gira attorno a noi. '.repeat(5).trim(), ACC = LUNGA.replace('La Luna', 'Così la Luna');
await prova('risposta tronca: si ferma all’ultima frase intera', ['TRONCA:' + ACC + ' Per questo il suo'], { stato: 200, modelli: [A], text: ACC });
await prova('risposta tronca quasi subito: si chiede alla riserva', ['TRONCA:Così la Luna. Per compiere un', ACC], { stato: 200, modelli: [A, B], text: ACC });
await prova('senza accenti: si chiede alla riserva', [LUNGA, ACC], { stato: 200, modelli: [A, B], text: ACC });
await prova('senza accenti e riserve ferme: meglio quella che niente', [LUNGA, PIENO, PIENO], { stato: 200, modelli: [A, B, C], text: LUNGA });
await prova('risposta vuota da tutti: «servizio»', ['', '', ''], { stato: 502, modelli: [A, B, C], error: 'servizio' });
delete process.env.GEMINI_API_KEY; await prova('senza chiave: «non attivo», nessuna chiamata', [], { stato: 503, modelli: [], error: 'non attivo' });
console.error = vero; console.log(falliti ? `\n${falliti} PROVE FALLITE` : '\nTUTTE LE PROVE SUPERATE'); process.exit(falliti ? 1 : 0);
