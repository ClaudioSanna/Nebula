// Pezzi in comune delle due funzioni di «Chiedi a Rigel»: chi può chiamarle, quante volte, e la chiamata a Gemini.
// La chiave di Google sta SOLO nella variabile d'ambiente GEMINI_API_KEY del progetto su Vercel: non è mai nel sito né nel repository.
// Tetti (modificabili con variabili d'ambiente, senza toccare il codice):
//   ASK_PER_ORA (default 20) e SPEAK_PER_ORA (default 12): richieste per persona (per indirizzo) all'ora
//   ASK_AL_GIORNO (default 400) e SPEAK_AL_GIORNO (default 150): richieste di tutti, al giorno
//   ALLOWED_ORIGINS: altri siti autorizzati a chiamare, separati da virgole (oltre a quelli qui sotto)
// I contatori stanno in memoria della funzione: sono una prima barriera, non un conto esatto (Vercel può avviare più copie della funzione).
// Il vero tetto di spesa è quello di Google AI Studio (credito prepagato e «spending cap» mensile).
const API = 'https://generativelanguage.googleapis.com/v1beta';
const BASE = ['https://kosmico.app', 'https://claudiosanna.github.io', 'http://localhost', 'http://127.0.0.1'];

function consentita(origin, host) {
  if (!origin) return true;                                           // chiamata senza Origin (ad esempio da terminale): vale solo il tetto
  const extra = String(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  let o; try { o = new URL(origin); } catch (e) { return false; }
  if (host && o.host === host) return true;
  return [...BASE, ...extra].some((a) => { try { const u = new URL(a); return u.protocol === o.protocol && u.hostname === o.hostname && (!u.port || u.port === o.port) && (a.startsWith('http://') ? true : u.host === o.host); } catch (e) { return false; } });
}
function cors(req, res) {
  const origin = req.headers.origin, ok = consentita(origin, req.headers.host);
  if (origin && ok) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  return ok;
}
const ore = new Map(), giorni = new Map();
function tetto(nome, ip, perOra, alGiorno) {
  const now = Date.now(), k = nome + '|' + ip, v = (ore.get(k) || []).filter((t) => now - t < 3600e3);
  const dk = nome + '|' + new Date(now).toISOString().slice(0, 10);
  if (v.length >= perOra) return 'ora';
  if ((giorni.get(dk) || 0) >= alGiorno) return 'giorno';
  v.push(now); ore.set(k, v); giorni.set(dk, (giorni.get(dk) || 0) + 1);
  if (ore.size > 5000) ore.clear();
  return null;
}
const num = (v, d) => { const n = parseInt(v, 10); return n > 0 ? n : d; };
const ipDi = (req) => String(req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || '?').split(',')[0].trim();
async function gemini(modello, corpo, ms = 25000) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { code: 503, json: { error: { message: 'manca GEMINI_API_KEY' } } };
  try {
    const r = await fetch(`${API}/models/${modello}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(ms) });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* non JSON */ }
    return { code: r.status, json: j };
  } catch (e) { return { code: 0, json: { error: { message: String(e.message || e) } } }; }
}
async function corpoJson(req, max = 20000) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = ''; for await (const c of req) { s += c; if (s.length > max) throw new Error('troppo grande'); }
  return JSON.parse(s || '{}');
}
// «Rigel» va scritto «Righel» perché la voce lo legga bene (come nelle registrazioni dell'app)
const perLaVoce = (t) => String(t).replace(/\bRigel\b/g, 'Righel').replace(/\u02bb/g, "'");
module.exports = { cors, tetto, num, ipDi, gemini, corpoJson, perLaVoce };
