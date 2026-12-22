// «Chiedi a Rigel», la voce delle risposte nuove: POST { text } → audio WAV con la stessa voce delle registrazioni (Gemini TTS, «Iapetus»).
const { cors, tetto, num, ipDi, gemini, corpoJson, perLaVoce } = require('./_comune');
const MODELLO = process.env.SPEAK_MODEL || 'gemini-3.8-flash-tts', VOCE = process.env.SPEAK_VOICE || 'Iapetus';
// Solo il testo, senza «note di regia»: a dicembre 2026 il modello legge ad alta voce le note (provato: 35 secondi per una frase da 10), mentre col testo nudo la voce Iapetus
// parla piano e naturale. Il ritmo calmo delle registrazioni (0,88) lo dà il lettore dell'app.
const wav = (pcm, hz = 24000) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(hz, 24); h.writeUInt32LE(hz * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); };

module.exports = async (req, res) => {
  const ok = cors(req, res);
  if (req.method === 'OPTIONS') { res.statusCode = ok ? 204 : 403; return res.end(); }
  if (!ok) { res.statusCode = 403; return res.end(JSON.stringify({ error: 'origine non autorizzata' })); }
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(JSON.stringify({ error: 'solo POST' })); }
  let b; try { b = await corpoJson(req); } catch (e) { res.statusCode = 400; return res.end(JSON.stringify({ error: 'richiesta non valida' })); }
  const text = perLaVoce(String(b.text || '').replace(/\s+/g, ' ').trim()).slice(0, 1800);
  const jerr = (code, error) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify({ error })); };
  if (text.length < 3) return jerr(400, 'testo vuoto');
  const stop = tetto('speak', ipDi(req), num(process.env.SPEAK_PER_ORA, 12), num(process.env.SPEAK_AL_GIORNO, 150));
  if (stop) return jerr(429, 'limite');
  const r = await gemini(MODELLO, {
    contents: [{ parts: [{ text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOCE } } } },
  }, 55000);
  const part = r.json && r.json.candidates && r.json.candidates[0] && r.json.candidates[0].content && r.json.candidates[0].content.parts && r.json.candidates[0].content.parts[0];
  if (!part || !part.inlineData) {
    const msg = String((r.json && r.json.error && r.json.error.message) || '');
    return jerr(r.code === 503 ? 503 : (r.code === 402 || r.code === 429 || /spending cap|prepayment|credits|quota/i.test(msg)) ? 402 : 502, r.code === 503 ? 'non attivo' : 'servizio');
  }
  res.statusCode = 200; res.setHeader('Content-Type', 'audio/wav'); res.end(wav(Buffer.from(part.inlineData.data, 'base64')));
};
