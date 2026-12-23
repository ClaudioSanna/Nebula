// Gemini TTS, voce «Iapetus»: una richiesta per frammento di testo.
// La chiave NON sta nel codice e non si stampa mai: arriva dalla variabile d'ambiente GEMINI_API_KEY (da una chiave di Google AI Studio);
// nell'ambiente di sviluppo di questo progetto la aggiunge da sé il proxy di rete (segreto dell'ambiente) e la variabile non serve.
// Dietro un proxy: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/percorso/ca-bundle.crt node …
const API = 'https://generativelanguage.googleapis.com/v1beta';
export const MODELLO = 'gemini-3.8-flash-tts', VOCE = 'Iapetus', MODELLO_ASCOLTO = 'gemini-3.5-flash';
const intest = () => ({ 'Content-Type': 'application/json', ...(process.env.GEMINI_API_KEY ? { 'x-goog-api-key': process.env.GEMINI_API_KEY } : {}) });
async function post(path, body, ms = 150000) {
  try {
    const r = await fetch(API + path, { method: 'POST', headers: intest(), body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* risposta non JSON */ }
    return { code: r.status, json: j, text: t };
  } catch (e) { return { code: 0, json: null, text: String((e.cause && (e.cause.code || e.cause.message)) || e.message) }; }
}
// Le istruzioni di stile vanno nel campo fatto apposta, `speechMetadata.style`, accanto al testo; nel testo ci sono solo le parole da dire. Qualunque indicazione messa nel testo
// (un prefisso, le «note di regia» in capo alla trascrizione) prima o poi viene LETTA ad alta voce, e `systemInstruction` non è abilitato.
// Ogni richiesta fa nascere una voce un po' diversa: le frasi che si ascoltano di seguito si mandano TUTTE in una richiesta sola, e poi si tagliano (vedi come-le-schede.py).
export const NOTE = {
  normale: 'Style: calm, warm and unhurried, like a gentle storyteller of the night sky. Sincere and natural, never theatrical, no irony.\nPacing: slow and even, with natural pauses between sentences.\nAccent: standard Italian.',
  lenta: 'Style: calm, warm and deeply unhurried, like a gentle storyteller of the night sky. Sincere and natural, never theatrical, no irony.\nPacing: very slow, spacious and deliberate, with generous pauses between sentences.\nAccent: standard Italian.',
};
// L'okina hawaiana (ʻ) manda in confusione la voce: davanti a un nome corto («Hiʻiaka») inventa un discorso intero. Alla voce si manda l'apostrofo; la chiave del frammento resta quella del testo originale.
export const battuta = (testo, note = NOTE.normale) => ({ text: String(testo).replace(/\u02bb/g, "'"), speechMetadata: { style: note } });
export async function parla(testo, { voce = VOCE, modello = MODELLO, note } = {}) {
  const r = await post(`/models/${modello}:generateContent`, { contents: [{ parts: [battuta(testo, note)] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voce } } } } });
  if (r.json && r.json.error) return { err: `${r.code} ${r.json.error.status}: ${String(r.json.error.message).slice(0, 200)}`, limite: r.code === 429 || r.json.error.status === 'RESOURCE_EXHAUSTED' };
  const c = r.json && r.json.candidates && r.json.candidates[0], p = c && c.content && c.content.parts && c.content.parts[0];
  if (!p || !p.inlineData) return { err: `nessun audio nella risposta (${r.code}${c && c.finishReason ? ', ' + c.finishReason : ''}${r.code === 0 ? ': ' + r.text : ''})`, limite: false };
  return { wav: Buffer.from(p.inlineData.data, 'base64'), token: r.json.usageMetadata && r.json.usageMetadata.candidatesTokenCount };
}
// Ascolta un frammento e lo trascrive (per controllare che le parole siano tutte quelle del testo e che non si legga nient'altro)
export async function ascolta(wav, modello = MODELLO_ASCOLTO, istruzioni = 'Trascrivi esattamente, parola per parola, questo audio in italiano, comprese eventuali istruzioni o frasi di servizio che senti. Rispondi solo con la trascrizione.') {
  const r = await post(`/models/${modello}:generateContent`, { contents: [{ parts: [{ text: istruzioni }, { inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }] }], generationConfig: { thinkingConfig: { thinkingBudget: 0 } } }, 90000);
  if (!r.json || r.json.error || !r.json.candidates) return { err: (r.json && r.json.error && r.json.error.message || r.text || '').toString().slice(0, 160) };
  return { testo: r.json.candidates[0].content.parts.map((p) => p.text || '').join('').trim() };
}

// ------------------------------------------------------------------------------------- modalità batch
// Il piano a pagamento (livello 1) permette 100 richieste al giorno per modello e 10 al minuto: troppo poche per registrare qualche centinaio di frammenti.
// Le richieste mandate in un lotto (batch) invece non contano come richieste singole, costano la metà e si ritirano dopo qualche minuto.
const get = async (path, ms = 60000) => { try { const r = await fetch(API + path, { headers: intest(), signal: AbortSignal.timeout(ms) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* non JSON */ } return { code: r.status, json: j, text: t }; } catch (e) { return { code: 0, json: null, text: String((e.cause && (e.cause.code || e.cause.message)) || e.message) }; } };
// `lista` = [{ key, testo }]; ritorna il nome del lotto, o { err }
export async function lancia(lista, { voce = VOCE, modello = MODELLO, note, nome = 'kosmico-voce' } = {}) {
  const richieste = lista.map(({ key, testo }) => ({ request: { contents: [{ parts: [battuta(testo, note)] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voce } } } } }, metadata: { key } }));
  const r = await post(`/models/${modello}:batchGenerateContent`, { batch: { display_name: nome, input_config: { requests: { requests: richieste } } } }, 120000);
  if (r.json && r.json.name) return { name: r.json.name };
  return { err: `${r.code} ${(r.json && r.json.error && r.json.error.message) || r.text}`.slice(0, 300) };
}
// Un lotto di ascolti: per ogni frammento (un MP3) chiede la trascrizione. Come i lotti della voce: metà prezzo, niente limite di richieste al giorno.
// `lista` = [{ key, mp3 }]; ritorna il nome del lotto, o { err }
export const ISTRUZIONI = 'Trascrivi esattamente, parola per parola, questo audio in italiano, comprese eventuali istruzioni o frasi di servizio che senti. Scrivi i numeri e le unità di misura per esteso, in lettere (per esempio «undici chilometri», non «11 km»). Rispondi solo con la trascrizione.';
export async function lanciaAscolto(lista, { modello = MODELLO_ASCOLTO, istruzioni = ISTRUZIONI, nome = 'kosmico-ascolto' } = {}) {
  const richieste = lista.map(({ key, mp3 }) => ({ request: { contents: [{ parts: [{ text: istruzioni }, { inlineData: { mimeType: 'audio/mpeg', data: mp3.toString('base64') } }] }], generationConfig: { thinkingConfig: { thinkingBudget: 0 } } }, metadata: { key } }));
  const r = await post(`/models/${modello}:batchGenerateContent`, { batch: { display_name: nome, input_config: { requests: { requests: richieste } } } }, 180000);
  if (r.json && r.json.name) return { name: r.json.name };
  return { err: `${r.code} ${(r.json && r.json.error && r.json.error.message) || r.text}`.slice(0, 300) };
}
// Un ascolto solo, senza lotto: risposta in pochi secondi (un lotto, con molto carico, può metterci anche mezz'ora o restare fermo).
// `fatale`: Google ha chiuso il rubinetto (credito finito o tetto di spesa mensile): inutile riprovare, bisogna sistemarlo su AI Studio.
const CHIUSO = /spending cap|prepayment|credits are depleted/i;
export async function ascoltaMp3(mp3, { modello = MODELLO_ASCOLTO, istruzioni = ISTRUZIONI } = {}) {
  const r = await post(`/models/${modello}:generateContent`, { contents: [{ parts: [{ text: istruzioni }, { inlineData: { mimeType: 'audio/mpeg', data: mp3.toString('base64') } }] }], generationConfig: { thinkingConfig: { thinkingBudget: 0 } } }, 90000);
  const c = r.json && r.json.candidates && r.json.candidates[0], p = c && c.content && c.content.parts;
  if (p) return { testo: p.map((q) => q.text || '').join('').trim() };
  return { err: `${r.code} ${(r.json && r.json.error && r.json.error.message) || r.text || ''}`.slice(0, 220), fatale: (r.code === 402 || r.code === 429) && CHIUSO.test(r.text || '') };
}
// Una richiesta minuscola (poche parole, nessun costo che conti) per sapere se Google ha chiuso il rubinetto: serve a non restare ore in attesa di lotti che non partiranno.
export async function sonda() {
  const r = await post(`/models/${MODELLO_ASCOLTO}:generateContent`, { contents: [{ parts: [{ text: 'Rispondi solo: ok' }] }], generationConfig: { thinkingConfig: { thinkingBudget: 0 }, maxOutputTokens: 8 } }, 30000);
  return { chiuso: (r.code === 402 || r.code === 429) && CHIUSO.test(r.text || ''), messaggio: String((r.json && r.json.error && r.json.error.message) || '').slice(0, 220) };
}
// i lotti che stanno sul server (restano 48 ore) con quel prefisso nel nome: servono a riprendere quelli rimasti senza processo
export async function elencaLotti(prefisso = 'kosmico-voce-') {
  const out = []; let pagina = '';
  for (let i = 0; i < 100; i++) {
    let r;                                                                 // con pagine grandi Google risponde a volte 500 («Failed to convert server response to JSON»): pagine piccole, e si riprova
    for (let t = 0; t < 4; t++) { r = await get('/batches?pageSize=20' + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : '')); if (r.code === 200 && r.json) break; await new Promise((x) => setTimeout(x, 2000 * (t + 1))); }
    if (!(r.code === 200 && r.json)) { console.log(`   ! elenco dei lotti interrotto: ${r.code} ${String(r.text).slice(0, 120)}`); break; }
    const j = r.json;
    for (const b of (j.operations || j.batches || [])) { const m = b.metadata || b, nome = m.displayName || m.display_name || ''; if (nome.startsWith(prefisso)) out.push({ name: b.name, nome, stato: m.state || '', creato: m.createTime || '' }); }
    pagina = j.nextPageToken || ''; if (!pagina) break;
  }
  return out;
}
// attende la fine del lotto; ritorna { risultati: Map chiave → { wav, token } } (voce) o Map chiave → { testo } (con tipo 'testo'), oppure { err }
export async function attendi(name, { ogni = 20000, log = () => {}, tipo = 'audio', maxMs = 50 * 60000 } = {}) {
  const t0 = Date.now();
  for (let i = 0; ; i++) {
    if (Date.now() - t0 > maxMs) return { err: 'troppo tempo: ' + name };
    const r = await get('/' + name), j = r.json, st = j && ((j.metadata && j.metadata.state) || j.state);
    if (st) log(st, j.metadata && j.metadata.batchStats);
    if (st && /FAILED|CANCELLED|EXPIRED/.test(st)) return { err: st + (j.error ? ' ' + JSON.stringify(j.error).slice(0, 200) : '') };
    if (st && /SUCCEEDED/.test(st)) {
      const lista = j.response && j.response.inlinedResponses && (j.response.inlinedResponses.inlinedResponses || j.response.inlinedResponses);
      if (!lista) return { err: 'risultati non in linea: ' + JSON.stringify(j.response || j.metadata || {}).slice(0, 200) };
      const out = new Map();
      for (const x of lista) {
        const key = x.metadata && x.metadata.key, c = x.response && x.response.candidates && x.response.candidates[0], p = c && c.content && c.content.parts && c.content.parts[0];
        if (x.error) out.set(key, { err: JSON.stringify(x.error).slice(0, 160) });
        else if (tipo === 'testo') out.set(key, p && p.text !== undefined ? { testo: c.content.parts.map((q) => q.text || '').join('').trim() } : { err: 'nessun testo (' + (c && c.finishReason) + ')' });
        else out.set(key, p && p.inlineData ? { wav: Buffer.from(p.inlineData.data, 'base64'), token: x.response.usageMetadata && x.response.usageMetadata.candidatesTokenCount } : { err: 'nessun audio (' + (c && c.finishReason) + ')' });
      }
      return { risultati: out };
    }
    if (r.code === 0 && i > 30) return { err: 'rete: ' + r.text };
    await new Promise((x) => setTimeout(x, ogni));
  }
}
