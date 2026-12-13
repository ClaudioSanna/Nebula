// La voce di Kosmico (Rigel): legge, a mezza voce, l'apertura, le schede, i viaggi guidati, la contemplazione, il Sole e l'origine del Sistema Solare, e dice dove siamo.
// È solo una voce: non si presenta e non parla di sé.
// Dove c'è la registrazione parla quella: la voce «Iapetus» di Google (Gemini), registrata in anticipo con tools/kosmico/voce/ e messa in kosmico/voce/
// (indice.json: viaggi, apertura…; indice-schede.json: le schede, che si carica quando serve).
// Una lettura è tutta registrata o tutta del telefono, mai a metà (le schede: la parte registrata, dal principio). Negli altri casi (testi che cambiano con il
// luogo e l'ora, schede generate al volo, inglese, registrazione che non parte) usa la sintesi vocale del telefono (speechSynthesis): le voci sono quelle che il telefono ha per la lingua
// (su Android: «Sintesi vocale»): se ce n'è una maschile e naturale la sceglie da sola; altrimenti si sceglie dall'elenco in Impostazioni.
// Calda e pacata: frasi intere, una pausa tra l'una e l'altra. Mentre parla, la musica si abbassa.
// La voce NON entra nei video dello Studio (la sintesi del telefono non si può catturare; i file registrati si potrebbero mescolare, ma non è fatto).
// Il lavoro sul testo e sulla scelta della voce è in voci.js (senza dipendenze, provato da tools/kosmico/prova-voce.mjs).
import { el, clamp, PC, C_KMS } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { fmtDist } from './util.js';
import { windName } from './sky.js';
import * as SE from './skyevents.js';
import { rigelAvatar } from './hub.js';
import { speakable as speakText, parts, blocchi, gapAfter, voiceId, voiceLabel, voiceGender, sortVoices, pickVoice, describeVoice, summarizeVoices, migrateVoiceCfg, clipKeys, clipPath, FRASI, VOICE_DEFAULTS } from './voci.js';

export { parts };
export const speakable = (text, lang = getLang()) => speakText(text, lang);

const KEY = 'kosmico.voice';
const SILENZIO = 'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
const CARD_SECS = ['origin', 'principle', 'rhythm', 'story', 'etym', 'analogy', 'thought'];       // le sezioni di una scheda che raccontano, nell'ordine in cui compaiono
const T = (it, en) => (getLang() === 'it' ? it : en);
const S2 = (it, en) => ({ it, en });
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;

// «da» con l'articolo giusto per i nomi più comuni (la Terra, il Sole, la Via Lattea…); per gli altri vale il nome nudo (da Marte, da Sirio)
const FEM = /^(Terra|Luna|Via|Nebulosa|Galassia|Costellazione|Cintura|Nube|Stella|Supernova|Cometa|Fascia|Regione|Testa|Piccola|Grande Nube)\b/;
const MASC = /^(Sole|Gruppo|Ammasso|Sistema|Braccio|Buco|Superammasso|Centro|Nucleo|Alone|Lago|Filamento|Vuoto|Muro)\b/;
const da = (n) => (FEM.test(n) ? 'dalla ' + n : MASC.test(n) ? 'dal ' + n : 'da ' + n);
const timeWords = (sec) => {
  const it = getLang() === 'it', n = (x) => Math.round(x).toLocaleString(it ? 'it-IT' : 'en-GB').replace(/[  .]/g, '');
  if (sec < 90) return it ? `${n(sec)} secondi` : `${n(sec)} seconds`;
  if (sec < 5400) return it ? `${n(sec / 60)} minuti` : `${n(sec / 60)} minutes`;
  if (sec < 172800) return it ? `${n(sec / 3600)} ore` : `${n(sec / 3600)} hours`;
  if (sec < 86400 * 700) return it ? `${n(sec / 86400)} giorni` : `${n(sec / 86400)} days`;
  const y = sec / 31557600; return y < 1000 ? (it ? `${n(y)} anni` : `${n(y)} years`) : (it ? `${n(y)} anni` : `${n(y)} years`);
};
const MOON = [[22.5, 'La Luna è nuova.', 'The Moon is new.'], [67.5, 'La Luna è un falcetto che cresce.', 'The Moon is a waxing crescent.'], [112.5, 'La Luna è al primo quarto.', 'The Moon is at first quarter.'], [157.5, 'La Luna è gibbosa, quasi piena.', 'The Moon is waxing gibbous.'],
  [202.5, 'La Luna è piena.', 'The Moon is full.'], [247.5, 'La Luna è gibbosa e sta calando.', 'The Moon is waning gibbous.'], [292.5, 'La Luna è all’ultimo quarto.', 'The Moon is at last quarter.'], [337.5, 'La Luna è un falcetto che cala.', 'The Moon is a waning crescent.'], [361, 'La Luna è nuova.', 'The Moon is new.']];
const moonLine = (angle) => { const a = ((angle % 360) + 360) % 360, m = MOON.find((x) => a < x[0]); return getLang() === 'it' ? m[1] : m[2]; };

export class Rigel {
  constructor(app) {
    this.app = app;
    this.synth = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined' ? window.speechSynthesis : null;
    let c = null; try { c = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* niente */ }
    this.cfg = migrateVoiceCfg(c);                        // chi aveva la voce di prima (più grave e rapida, metallica) passa a quella calda e pacata
    this.voices = []; this._tok = 0; this._speaking = false; this._hl = null; this._cur = null;
    // la voce registrata: un solo elemento audio, sempre lo stesso (sbloccato da un tocco, suona anche quando la frase dopo parte da sola), e l'indice di ciò che c'è
    this.clips = null; this.audio = typeof Audio !== 'undefined' ? new Audio() : null; this._blobs = new Map(); this._keep = new Set(); this._live = false; this._unl = null; this._cancelClip = null;
    this._ready = null; this._cards = null; this._core = null;
    if (this.audio) { try { this.audio.preservesPitch = true; this.audio.volume = 1; } catch (e) { /* niente */ } this._loadClips(); this._unlock(); setTimeout(() => this.cardsReady(), 4000); }
    if (this.synth) {
      this._loadVoices();
      try { this.synth.addEventListener('voiceschanged', () => this._loadVoices()); } catch (e) { this.synth.onvoiceschanged = () => this._loadVoices(); }
    }
    // se la pagina va in secondo piano, la voce tace
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    onLang(() => { this.stop(); if (this.bubbleEl) this.hideBubble(); });
  }
  get supported() { return !!this.synth || (this.cfg.rec !== false && this.hasRecordings()); }
  get auto() { return this.supported && !!this.cfg.auto; }
  get speaking() { return this._speaking; }
  _save() { try { localStorage.setItem(KEY, JSON.stringify(this.cfg)); } catch (e) { /* niente */ } }
  setAuto(v) { this.cfg.auto = !!v; this._save(); if (!v) this.stop(); }
  set(k, v) { this.cfg[k] = v; this._save(); }
  _loadVoices() { try { this.voices = this.synth.getVoices() || []; } catch (e) { this.voices = []; } }
  // le voci disponibili per una lingua, dalla migliore: prima quelle da uomo, poi le più naturali (le regole sono in voci.js)
  voicesFor(lang = getLang()) {
    const l = lang === 'it' ? 'it' : 'en';
    return sortVoices(this.voices.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(l)), { online: online() });
  }
  // la voce da usare: quella scelta in Impostazioni, altrimenti la migliore (maschile se il telefono ne ha una)
  voiceFor(lang = getLang()) { return pickVoice(this.voicesFor(lang), this.cfg.name, { online: online() }); }
  // per il rapporto di diagnostica: le voci italiane con tutto ciò che il telefono ne dice
  voiceReport(lang = 'it') { const list = this.voicesFor(lang); return { ...summarizeVoices(list), lines: list.map(describeVoice), chosen: (this.voiceFor(lang) && describeVoice(this.voiceFor(lang))) || '' }; }

  // ------------------------------------------------------------------------------------- parlare
  // `input` è un testo o un elenco di frasi; ritorna una promessa: true se ha finito di parlare, false se è stata fermata.
  // `o.phone`: solo la voce del telefono (serve a sentire quella scelta in Impostazioni). `o.rec`: la voce registrata anche se in Impostazioni è spenta.
  // `o.recOnly`: o la voce registrata o niente, mai il telefono (l'apertura: se la registrazione manca, il volo prosegue in silenzio).
  // `o.onSource(chi, perché)`: a ogni pezzo dice chi parla ('rec' o 'phone') e, se è il telefono, perché la registrazione non c'è o non è partita.
  say(input, o = {}) {
    const L = o.lang || getLang();
    const list = (Array.isArray(input) ? input : parts(input)).filter(Boolean);
    const plan = o.phone ? null : this._plan(list, L, o.rec);                   // le registrazioni, se ci sono tutte
    if (!plan && (!this.synth || o.recOnly)) return Promise.resolve(false);
    this.stop(true);
    if (!list.length) return Promise.resolve(true);
    const token = ++this._tok;
    this._cur = { id: o.id || '', parts: list }; this._hl = o.hl || null;
    return new Promise((resolve) => {
      this._resolve = resolve;
      this._begin();
      let i = 0;
      const finish = (ok) => { if (token !== this._tok) return; this._end(); this._cur = null; if (this._hl) this._hl(-1); resolve(ok); };
      if (plan) for (const k of plan.keys.slice(0, 2)) if (k) this._url(k, L).catch(() => { /* ci penserà il frammento */ });      // le prime due si scaricano subito
      const next = () => {
        if (token !== this._tok) return;
        if (i >= list.length) { finish(true); return; }
        const idx = i++, txt = list[idx];
        if (o.onPart) o.onPart(idx); if (this._hl) this._hl(idx);
        let fired = false, dog = 0;
        const done = () => { if (fired || token !== this._tok) return; fired = true; clearTimeout(dog); setTimeout(next, idx === list.length - 1 ? 0 : gapAfter(txt)); };      // una pausa lunga a fine frase, breve dopo una virgola
        const phone = () => {
          if (!this.synth || o.recOnly) { done(); return; }
          if (o.onSource) { try { o.onSource('phone', o.phone ? '' : !plan ? this._whyNot(L, o) : (this._why && this._why.key === plan.keys[idx] ? this._why.why : '')); } catch (e) { /* niente */ } }
          try {
            const u = new SpeechSynthesisUtterance(speakable(txt, L));
            const v = this.voiceFor(L); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = L === 'it' ? 'it-IT' : 'en-GB';
            u.rate = clamp(this.cfg.rate * (o.rate || 1), 0.5, 1.4); u.pitch = clamp(this.cfg.pitch, 0.3, 1.6); u.volume = 1;
            u.onend = done; u.onerror = done;
            dog = setTimeout(done, 5000 + txt.length * 150);                    // se il browser non avvisa la fine, si va avanti lo stesso
            this.synth.speak(u);
          } catch (e) { done(); }
        };
        const key = plan && plan.keys[idx];
        if (plan && !key) { done(); return; }                                   // un pezzo senza parole
        if (!key) { phone(); return; }
        const next2 = plan.keys[idx + 1]; if (next2) this._url(next2, L).catch(() => { /* ci penserà il frammento */ });       // intanto si scarica il successivo
        if (o.onSource) { try { o.onSource('rec', ''); } catch (e) { /* niente */ } }
        this._clip(key, L, clamp(this.cfg.rate * (o.rate || 1) / VOICE_DEFAULTS.rate, 0.75, 1.3), this.clips[L][key], () => token === this._tok, done, phone);       // se la registrazione non parte, parla il telefono
      };
      setTimeout(next, 90);                                                     // dopo cancel() Chrome ha bisogno di un attimo
    });
  }
  // ------------------------------------------------------------------------------------- la voce registrata
  _loadClips() {
    if (typeof fetch === 'undefined') return;
    try {
      this._ready = fetch(new URL('../voce/indice.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).then((j) => {
        if (j && j.clip) { this.clips = j.clip; this._core = {}; for (const l of Object.keys(j.clip)) this._core[l] = Object.keys(j.clip[l]); }       // _core: ciò che serve subito (si può scaricare tutto)
      }).catch(() => { /* niente registrazioni: parla il telefono */ });
    } catch (e) { /* niente */ }
  }
  // l'elenco delle registrazioni è arrivato (o non arriva: si va avanti dopo `ms`)
  whenReady(ms = 2500) { return Promise.race([this._ready || Promise.resolve(), new Promise((r) => setTimeout(r, ms))]); }
  // le schede hanno tante registrazioni: il loro elenco è a parte e si carica una volta sola, appena serve (o dopo qualche secondo dall'avvio)
  cardsReady() {
    if (typeof fetch === 'undefined') return Promise.resolve();
    if (!this._cards) {
      this._cards = Promise.resolve(this._ready).then(() => fetch(new URL('../voce/indice-schede.json', import.meta.url))).then((r) => (r.ok ? r.json() : null)).then((j) => {
        if (j && j.clip && this.clips) { for (const l of Object.keys(j.clip)) this.clips[l] = Object.assign(this.clips[l] || {}, j.clip[l]); this._cardsOk = true; }
      }).catch(() => { this._cards = null; });
    }
    return this._cards;
  }
  hasRecordings(lang = getLang()) { return !!(this.audio && this.clips && this.clips[lang] && Object.keys(this.clips[lang]).length); }
  // le chiavi delle registrazioni per questo elenco di frasi, se ci sono tutte (e la voce registrata è accesa, o `force`); altrimenti null
  _plan(list, lang, force) {
    if (!this.audio || (this.cfg.rec === false && !force) || !this.clips || !this.clips[lang]) return null;
    const p = clipKeys(list, lang, this.clips[lang]); return p.ok ? p : null;
  }
  // perché non c'è la registrazione (per dirlo a chi ascolta)
  _whyNot(lang, o = {}) {
    return !this.audio ? T('questo browser non ha il lettore audio', 'this browser has no audio player') : (this.cfg.rec === false && !o.rec) ? T('la voce registrata è spenta', 'the recorded voice is off')
      : !this.clips ? T('l’elenco delle registrazioni non è arrivato', 'the list of recordings did not arrive') : !Object.keys(this.clips[lang] || {}).length ? T('non ci sono registrazioni in questa lingua', 'there are no recordings in this language')
        : T('questo testo non è registrato', 'this text is not recorded');
  }
  // chi chiama può chiedere se un elenco è tutto registrato, per scegliere cosa far leggere
  hasRecording(list, lang = getLang()) { return !!this._plan(list, lang); }
  // quanto pesano le registrazioni in una lingua (a 64 kbit/s, circa 8 KB al secondo di voce)
  recMB(lang = 'it') { const c = this.clips && this.clips[lang], k = this._core && this._core[lang]; return c && k ? Math.max(1, Math.round(k.reduce((x, y) => x + (c[y] || 0), 0) / 1000 * 8 / 1024)) : 0; }
  // le scarica tutte, così la voce funziona anche senza rete: passano dal service worker, che le tiene da parte (se la pagina non è ancora sotto il suo controllo, le scarica lui)
  async preload(onProgress, lang = 'it') {
    const all = this._core && this._core[lang] ? this._core[lang] : [], urls = all.map((k) => new URL('../' + clipPath(k, lang), import.meta.url).href), total = urls.length;
    if (!total) return { n: 0, bad: 0 };
    let n = 0, bad = 0; const q = urls.slice();
    try { if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) { const reg = await navigator.serviceWorker.ready; if (reg && reg.active) reg.active.postMessage({ warm: urls.slice(0, 400) }); } } catch (e) { /* niente */ }
    const work = async () => { while (q.length) { const u = q.pop(); try { const r = await fetch(u); if (!r.ok) bad++; else await r.arrayBuffer(); } catch (e) { bad++; } n++; if (onProgress) onProgress(n, total, bad); } };
    await Promise.all([work(), work(), work(), work()]);
    return { n: total, bad };
  }
  // un tocco qualsiasi sblocca l'elemento audio (su iPhone solo così può parlare dopo, quando la frase successiva parte da sola)
  _unlock() {
    const go = () => { document.removeEventListener('click', go, true); document.removeEventListener('touchend', go, true); this._silent(); };
    document.addEventListener('click', go, true); document.addEventListener('touchend', go, true);
  }
  // fa suonare un silenzio sul lettore, dentro il tocco in corso: così il lettore è sbloccato. Se non risponde entro 1,5 s si va avanti lo stesso,
  // senza fermare ciò che parte dopo (chi parte dopo aspetta questa promessa).
  _silent() {
    const a = this.audio; if (!a || this._live) return this._unl || Promise.resolve();
    try {
      a.muted = true; a.src = SILENZIO; const p = a.play(); let mio = true;
      const fine = () => { mio = false; a.muted = false; this._unl = null; };
      this._unl = Promise.race([(p && p.then ? p.then(() => { if (mio) a.pause(); }) : Promise.resolve()).catch(() => { /* pazienza */ }), new Promise((r) => setTimeout(r, 1500))]).then(fine);
    } catch (e) { a.muted = false; }
    return this._unl || Promise.resolve();
  }
  // da chiamare dentro un tocco (il pulsante «Tocca per cominciare»): il lettore audio è pronto a parlare
  unlockNow() { return this._silent().then(() => true); }
  // il browser lascia parlare senza un tocco (installata sulla schermata Home, o l'utente ha già toccato la pagina)? Si prova con un silenzio, col volume.
  probe() {
    if (!this.audio) return Promise.resolve(false);
    return new Promise((res) => {
      try {
        const a = new Audio(SILENZIO), p = a.play(); setTimeout(() => res(false), 1500);
        if (!p || !p.then) { res(true); return; }
        p.then(() => { try { a.pause(); } catch (e) { /* niente */ } res(true); }, () => res(false));
      } catch (e) { res(false); }
    });
  }
  // quanto dura, a voce, un elenco di frasi (millisecondi) se è tutto registrato; altrimenti 0. Serve a dare il ritmo all'apertura.
  planMs(list, lang = getLang()) {
    const l = list.filter(Boolean), p = this._plan(l, lang); if (!p) return 0;
    const f = clamp(this.cfg.rate / VOICE_DEFAULTS.rate, 0.75, 1.3); let ms = 90;
    p.keys.forEach((k, i) => { if (k) ms += this.clips[lang][k] / f + (i < l.length - 1 ? gapAfter(l[i]) : 0); });
    return ms;
  }
  // scarica in anticipo le registrazioni di un elenco di frasi (l'apertura): restano pronte anche se nel frattempo parte un'altra lettura
  prefetch(list, lang = getLang()) {
    const p = this._plan(list.filter(Boolean), lang); if (!p) return false;
    for (const k of p.keys) if (k) { this._keep.add(k); this._url(k, lang).catch(() => { /* ci penserà il frammento */ }); }
    return true;
  }
  // una registrazione: si scarica (di solito è già nella cache del service worker), si suona, e al termine si passa oltre.
  // Se non parte entro 12 secondi o dà errore, `onFail` fa parlare il telefono al suo posto.
  _clip(key, L, rate, ms, alive, onEnd, onFail) {
    const a = this.audio; let over = false, dog = 0;
    const stopDog = () => clearTimeout(dog);
    this._cancelClip = () => { over = true; stopDog(); };                                   // se la lettura si ferma o viene sostituita, il controllo di questo pezzo non deve più scattare
    const fail = (why) => { if (over) return; over = true; stopDog(); this._live = false; this._why = { t: Date.now(), why: String(why || 'motivo ignoto'), key }; try { a.pause(); } catch (e) { /* niente */ } if (alive()) onFail(); };      // il motivo si ricorda: la diagnostica lo mostra
    dog = setTimeout(() => fail('non parte entro 12 secondi'), 12000);
    this._url(key, L).then((url) => (this._unl || Promise.resolve()).then(() => {
      if (over || !alive()) { over = true; stopDog(); return; }
      a.onended = () => { if (over) return; over = true; stopDog(); this._live = false; this._cancelClip = null; this._forget(key); onEnd(); };
      a.onerror = () => fail('errore del file audio' + (a.error ? ' (codice ' + a.error.code + ')' : ''));
      a.onpause = () => { if (!over && !a.ended && this._live) { over = true; stopDog(); this._live = false; this.stop(); } };         // «pausa» dai comandi del telefono: ferma anche la lettura
      a.onplaying = () => { stopDog(); dog = setTimeout(() => fail('non finisce in tempo'), (ms || 8000) / rate + 5000); };                                        // partita: si controlla solo che finisca
      try { a.defaultPlaybackRate = rate; } catch (e) { /* niente */ }
      this._live = true; a.src = url; try { a.playbackRate = rate; } catch (e) { /* niente */ }
      const p = a.play(); if (p && p.catch) p.catch((e) => fail('il telefono non lascia partire l’audio: ' + (e && e.name || e)));
    })).catch((e) => fail('file non scaricabile: ' + (e && e.message || e)));
  }
  // le registrazioni si scaricano come file interi (così passano dal service worker e funzionano anche senza rete) e si suonano da un indirizzo locale
  _url(key, L) {
    let p = this._blobs.get(key);
    if (!p) {
      p = fetch(new URL('../' + clipPath(key, L), import.meta.url)).then((r) => { if (!r.ok) throw new Error('registrazione non trovata'); return r.blob(); }).then((b) => URL.createObjectURL(b));
      this._blobs.set(key, p); p.catch(() => { if (this._blobs.get(key) === p) this._blobs.delete(key); });
    }
    return p;
  }
  _forget(key) { this._keep.delete(key); const p = this._blobs.get(key); if (!p) return; this._blobs.delete(key); p.then((u) => URL.revokeObjectURL(u), () => { /* niente */ }); }
  _stopClip() {
    if (this._cancelClip) { this._cancelClip(); this._cancelClip = null; }
    this._live = false; const a = this.audio;
    if (a) { a.onended = a.onerror = a.onpause = a.onplaying = null; try { a.pause(); } catch (e) { /* niente */ } }
    for (const k of [...this._blobs.keys()]) if (!this._keep.has(k)) this._forget(k);                  // quelle scaricate in anticipo restano
  }
  stop(quiet) {
    this._tok++;
    if (this.synth) { try { this.synth.cancel(); } catch (e) { /* niente */ } }
    this._stopClip();
    if (this._resolve) { const r = this._resolve; this._resolve = null; r(false); }
    if (this._hl) this._hl(-1);
    this._cur = null;
    if (!quiet) this._end(); else this._speakingOff();
  }
  _speakingOff() { this._speaking = false; document.body.classList.remove('rg-talk'); this._syncButtons(); }
  _begin() {
    this._speaking = true; document.body.classList.add('rg-talk');
    const so = this.app.sound; if (so && so.on && so.duck) { try { so.duck(true); } catch (e) { /* niente */ } }
    this._syncButtons();
  }
  _end() {
    this._speakingOff();
    const so = this.app.sound; if (so && so.on && so.duck) { try { so.duck(false); } catch (e) { /* niente */ } }
  }
  _syncButtons() {
    for (const b of document.querySelectorAll('[data-rg-listen]')) {
      const on = this._speaking && b.dataset.rgListen === (this._cur && this._cur.id), solo = !!b.dataset.rgIcon;       // solo icona: l'altoparlante accanto al titolo di una sezione
      b.classList.toggle('on', !!on); b.innerHTML = (on ? ICONS.pause : ICONS.volume) + (solo ? '' : `<span>${on ? T('Ferma', 'Stop') : T('Ascolta', 'Listen')}</span>`);
      if (solo) b.setAttribute('aria-label', on ? T('Ferma', 'Stop') : T('Ascolta questa parte', 'Listen to this part'));
    }
  }

  // una riga di testo che si illumina frase per frase mentre Rigel la legge
  decorate(node, text, id) {
    const ps = parts(text); node.textContent = '';
    ps.forEach((p, i) => { node.append(el('span', { class: 'rg-s' }, p), i < ps.length - 1 ? ' ' : ''); });
    const hl = (idx) => { [...node.querySelectorAll('.rg-s')].forEach((s, i) => s.classList.toggle('now', i === idx)); };
    node._rgId = id || ''; node._rgHl = hl;
    if (this._cur && this._cur.id === id && this._hl !== hl) this._hl = hl;
    return node;
  }
  // il testo da leggere (per «voce nei viaggi»): se c'è la riga evidenziata, la usa
  narrate(text, node, id = 'tour') {
    if (!this.auto) return null;
    return this.say(parts(text), { id, hl: node && node._rgHl });
  }

  // ------------------------------------------------------------------------------------- le schede
  // I pezzi di una scheda che si leggono, nell'ordine in cui compaiono: titolo, riassunto, poi i paragrafi delle sezioni che raccontano
  // (non i numeri, le fonti né gli approfondimenti chiusi). È l'unico posto che decide cosa si legge: lo usa anche lo strumento che registra le schede.
  cardNodes(root) {
    const out = [], one = (sec, n) => { if (n && n.textContent.trim()) out.push({ sec, n }); };
    one('title', root.querySelector('.card-title')); one('lead', root.querySelector('.card-lead'));
    for (const key of CARD_SECS) { const sec = root.querySelector(`.sec[data-sec="${key}"]`); if (sec) for (const p of sec.querySelectorAll(':scope > p, :scope > .thought > p, :scope > .etym > p')) one(key, p); }
    return out;
  }
  // dei pezzi, quanti (dal primo) hanno la registrazione. Basta un pezzo che manca e la lettura registrata si ferma lì.
  _recCount(nodes, lang = getLang()) {
    if (!this.audio || this.cfg.rec === false || !this.clips || !this.clips[lang]) return 0;
    let n = 0; for (const x of nodes) { if (!clipKeys(blocchi(x.n.textContent), lang, this.clips[lang]).ok) break; n++; } return n;
  }
  // legge la scheda aperta (o solo i pezzi `only`, una sezione). Con la voce registrata legge tutto ciò che è registrato, dal titolo in poi (se la scheda è registrata
  // solo in parte, purché legga almeno quanto leggerebbe il telefono: mai meno di prima); altrimenti il telefono legge il titolo, il riassunto e i primi paragrafi
  // (non più di 1300 caratteri circa).
  readCard(root, id = 'card', only = null, again = false) {
    if (!root) return;
    if (this._speaking && this._cur && this._cur.id === id) { this.stop(); return; }
    if (!this._cardsOk && !again) { this.cardsReady().then(() => this.readCard(root, id, only, true)); return; }       // l'elenco delle registrazioni delle schede non è ancora arrivato
    const nodes = only || this.cardNodes(root);
    const build = (ns, split) => { const list = [], owner = []; ns.forEach((x, ni) => { for (const y of split(x.n.textContent)) { list.push(y); owner.push(ni); } }); return { list, owner }; };
    const chars = (ns) => ns.reduce((n, x) => n + x.n.textContent.length, 0);
    // i pezzi che leggerebbe il telefono
    let tel = [];
    if (only) tel = only;
    else {
      let n = 0;
      for (const x of nodes) if (x.sec === 'title' || x.sec === 'lead') { tel.push(x); if (x.sec === 'lead') n += x.n.textContent.length; }
      for (const key of ['origin', 'principle', 'story', 'rhythm', 'analogy']) for (const x of nodes) if (x.sec === key) { if (n > 1300) break; tel.push(x); n += x.n.textContent.length; }
    }
    const rc = this._recCount(nodes);
    const registrata = rc > 0 && (rc >= nodes.length || (!only && chars(nodes.slice(0, rc)) >= 0.9 * chars(tel)));
    let ns, r;
    if (registrata) { ns = nodes.slice(0, rc); r = build(ns, (t) => blocchi(t)); }                       // la parte registrata
    else { ns = tel; r = build(ns, (t) => parts(t)); }
    const mark = (idx) => { root.querySelectorAll('.rg-read').forEach((n) => n.classList.remove('rg-read')); const x = idx >= 0 && ns[r.owner[idx]]; if (x) { x.n.classList.add('rg-read'); this._reveal(x.n); } };
    this.say(r.list, { id, hl: mark }).then((ok) => { if (!ok) mark(-1); });
  }
  // se il pezzo che si sta leggendo è fuori dalla parte visibile della scheda, la scheda scorre fino a lui
  _reveal(n) {
    try {
      const sc = n.closest('#sheet-body'); if (!sc) return;
      const a = n.getBoundingClientRect(), b = sc.getBoundingClientRect(), top = Math.max(b.top, 0), bot = Math.min(b.bottom, window.innerHeight) - 60;
      if (a.top < top + 6 || a.bottom > bot) n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) { /* niente */ }
  }
  // accanto al titolo di ogni sezione che ha la registrazione: un altoparlante per ascoltare solo quella
  async decorateCard(root) {
    if (!root || !this.audio) return;
    await this.cardsReady(); if (!root.isConnected) return;
    const all = this.cardNodes(root);
    for (const key of CARD_SECS) {
      const ns = all.filter((x) => x.sec === key); if (!ns.length || this._recCount(ns) < ns.length) continue;
      const h = root.querySelector(`.sec[data-sec="${key}"] > h3`); if (!h || h.querySelector('.sec-listen')) continue;
      h.append(el('button', { class: 'sec-listen', 'data-rg-listen': 'sec-' + key, 'data-rg-icon': '1', onclick: () => this.readCard(root, 'sec-' + key, ns) }));
    }
    this._syncButtons();
  }

  // ------------------------------------------------------------------------------------- «dove siamo?»
  // Rigel descrive in poche frasi dove ti trovi: nel cielo di un luogo, oppure nello spazio, con il suo «indirizzo» cosmico
  where() {
    const app = this.app, it = getLang() === 'it', sky = app.sky, out = [];
    if (sky && sky.active && sky.onEarth) {
      const p = sky.place, nm = (p.name && (p.name[getLang()] || p.name.it)) || '';
      out.push(it ? `Siamo a ${nm}, sulla Terra.` : `We are at ${nm}, on Earth.`);
      const sa = sky.sunAlt;
      out.push(sa > 0 ? (it ? 'Il Sole è sopra l’orizzonte: le stelle ci sono, ma la luce dell’atmosfera le nasconde.' : 'The Sun is up: the stars are there, but the glow of the atmosphere hides them.')
        : sa > -6 ? (it ? 'È il crepuscolo: stanno comparendo le prime stelle.' : 'It is twilight: the first stars are appearing.')
          : sa > -18 ? (it ? 'Il cielo si sta facendo buio.' : 'The sky is getting dark.') : (it ? 'È notte piena: il cielo è tutto per noi.' : 'It is the dead of night: the sky is all ours.'));
      try { out.push(moonLine(SE.moonPhaseAt(app.jd).angle)); } catch (e) { /* niente */ }
      const v = sky.view, alt = Math.round(v.alt * 180 / Math.PI);
      out.push(it ? `Stai guardando verso ${windName(v.az)}, a ${alt} gradi sopra l’orizzonte.` : `You are looking ${windName(v.az)}, ${alt} degrees above the horizon.`);
      out.push(it ? 'Ogni punto che vedi è un sole lontano. Alcuni sono già spenti, e la loro luce viaggia ancora.' : 'Every point you see is a distant sun. Some are already gone, and their light is still travelling.');
      return out;
    }
    const nav = app.nav, tg = nav.target; if (!tg) return [it ? 'Siamo nello spazio, da qualche parte.' : 'We are somewhere in space.'];
    const name = tr(tg.name), dist = nav.dist, nodes = app.ui ? app.ui._lineage(tg) : [];
    out.push(it ? `Siamo a ${fmtDist(dist, 'it')} ${da(name)}.` : `We are ${fmtDist(dist, 'en')} from ${name}.`);
    if (nodes.length > 1) { const addr = nodes.slice().reverse().map((n) => tr(n.name)); out.push(it ? `Il suo indirizzo: ${addr.join(', ')}.` : `Its address: ${addr.join(', ')}.`); }
    const dSunKm = (app.fades && app.fades.dSun != null ? app.fades.dSun : 0) * PC;
    if (dSunKm > 1e6 && dSunKm < 1e17) out.push(it ? `La luce del Sole ci mette ${timeWords(dSunKm / C_KMS)} ad arrivare fin qui.` : `Sunlight takes ${timeWords(dSunKm / C_KMS)} to reach this spot.`);
    const tier = dSunKm < 5e9 ? 0 : dSunKm < 1e13 ? 1 : dSunKm < 1e17 ? 2 : dSunKm < 1e20 ? 3 : 4;
    const L = [
      [S2('Da qui i mondi sembrano vicini. Non lo sono: tra l’uno e l’altro c’è quasi solo vuoto.', 'From here the worlds look close. They are not: between one and the next there is almost nothing.'), S2('Tutto ciò che conosci ci sta in questo pezzetto di spazio. Ed è già grandissimo.', 'Everything you know fits in this little patch of space. And it is already huge.')],
      [S2('Il Sole, da qui, è solo la stella più brillante. Tutto il resto del Sistema Solare è un granello.', 'From here the Sun is just the brightest star. The rest of the Solar System is a speck.'), S2('Ogni pianeta qui è un puntino. Eppure ognuno è un mondo intero.', 'Every planet here is a dot. Yet each one is a whole world.')],
      [S2('Qui le stelle non sono più sfondo: sono i vicini di casa. Ognuna ha la sua storia e la sua età.', 'Here the stars are no longer a backdrop: they are the neighbours. Each has its own story and age.'), S2('Tra una stella e l’altra, in media, ci sono anni luce di niente. Eppure la galassia è piena.', 'Between one star and the next there are light-years of nothing. Yet the galaxy is full.')],
      [S2('Siamo nella Via Lattea, in mezzo a centinaia di miliardi di stelle.', 'We are in the Milky Way, among hundreds of billions of stars.'), S2('Da qui si capisce che la galassia ha una forma. Una spirale, e noi ci abitiamo.', 'From here you can tell the galaxy has a shape. A spiral, and we live in it.')],
      [S2('Ogni puntino è una galassia, non una stella. Quello che vedi è il passato: la luce qui è partita milioni di anni fa.', 'Every dot is a galaxy, not a star. What you see is the past: this light left millions of years ago.'), S2('Siamo così lontani che il tempo stesso si legge nella luce. Tutto ciò che è qui, è già successo.', 'We are so far that time itself can be read in the light. Everything here has already happened.')],
    ][tier];
    out.push(tr(L[Math.floor(Math.random() * L.length)]));
    return out;
  }
  tellHere() {
    const app = this.app; if (app.panels) { for (const id of ['hub']) { const p = app.panels.byId.get(id); if (p) p.close(); } }
    const lines = this.where(), text = lines.join(' ');
    this.showBubble(text);
  }

  // ------------------------------------------------------------------------------------- il fumetto di Rigel
  showBubble(text, opts = {}) {
    this.hideBubble();
    const it = getLang() === 'it', p = el('p', {});
    this.decorate(p, text, 'bubble');
    const listen = this.supported ? el('button', { class: 'rg-b', 'data-rg-listen': 'bubble', 'aria-label': it ? 'Ascolta' : 'Listen', onclick: () => { if (this._speaking && this._cur && this._cur.id === 'bubble') this.stop(); else this.say(parts(text), { id: 'bubble', hl: p._rgHl }); } }) : '';
    const close = el('button', { class: 'rg-b', 'aria-label': it ? 'Chiudi' : 'Close', html: ICONS.close, onclick: () => this.hideBubble() });
    const box = el('div', { class: 'rg-bubble', role: 'status' }, rigelAvatar(40), el('div', { class: 'rg-txt' }, el('b', {}, opts.title || 'Rigel'), p), el('div', { class: 'rg-btns' }, listen, close));
    document.getElementById('app').append(box); this.bubbleEl = box;
    if (this.supported && opts.speak !== false) this.say(parts(text), { id: 'bubble', hl: p._rgHl });
    this._syncButtons();
    clearTimeout(this._bt); this._bt = setTimeout(() => { if (!this._speaking) this.hideBubble(); else this._bt = setTimeout(() => this.hideBubble(), 9000); }, 9000 + text.length * 60);
  }
  hideBubble() {
    clearTimeout(this._bt);
    if (this.bubbleEl) { const b = this.bubbleEl; this.bubbleEl = null; if (this._cur && this._cur.id === 'bubble') this.stop(); b.classList.add('out'); setTimeout(() => b.remove(), 220); }
  }

  // ------------------------------------------------------------------------------------- impostazioni
  // una frase qualunque, senza presentazioni: serve solo a sentire com'è la voce. `o.phone`: quella del telefono; `o.rec`: Rigel, la registrata (anche se spenta)
  demo(o = {}) { this.say(parts(T(FRASI.demo.it, FRASI.demo.en)), { id: 'demo', phone: !!o.phone, rec: !!o.rec, onSource: o.onSource }); }
  // che voce è in uso e, se non è quella che si vorrebbe (maschile, naturale), come averne una migliore: sul telefono, nelle impostazioni di Android
  _voiceNote(list) {
    const it = getLang() === 'it', s = summarizeVoices(list), cur = this.voiceFor();
    const rec = !this.hasRecordings() ? '' : this.cfg.rec !== false
      ? T('Rigel è la voce registrata (una voce di Google, «Iapetus», registrata in anticipo e salvata nell’app: dopo il primo ascolto funziona anche senza rete). Dove manca la registrazione, per esempio nei testi che cambiano con il luogo e con l’ora, nelle schede generate al momento, nelle schede scritte a mano non ancora registrate e in inglese, parla la voce del telefono. ',
        'Rigel is the recorded voice (a Google voice, “Iapetus”, recorded in advance and kept in the app: after the first listen it works offline too). Where there is no recording, for example in texts that change with the place and the time, in cards made on the fly, in hand-written cards not yet recorded and in English, the phone voice speaks. ')
      : T('La voce di Rigel è spenta: parla solo la voce del telefono. ', 'Rigel’s voice is off: only the phone voice speaks. ');
    const end = T(' La voce non si registra nei video.', ' The voice is not recorded in videos.');
    if (!this.synth) return rec + end.trim();
    if (!list.length) return rec + T('Il telefono non ha una voce per questa lingua: in Android, Impostazioni → cerca «Sintesi vocale».', 'Your phone has no voice for this language: in Android, Settings → search “Text-to-speech”.') + end;
    const more = T('Per una voce maschile e più naturale: in Android, Impostazioni → cerca «Sintesi vocale» → come motore preferito scegli quello di Google, poi una voce italiana maschile.', 'For a more natural male voice: in Android, Settings → search “Text-to-speech” → pick Google’s engine as the preferred one, then a male voice for the language.');
    const male = cur && voiceGender(cur) === 'm';
    const advice = male ? T('Voce maschile in uso. Se non ti piace, provane un’altra dall’elenco.', 'Male voice in use. If you do not like it, try another from the list.')
      : s.hasMale ? T('Sul telefono c’è anche una voce maschile: scegli «Automatica» oppure una di quelle «maschile» dell’elenco.', 'Your phone also has a male voice: pick “Automatic” or one marked “male” in the list.')
        : s.allFemale ? T('Su questo telefono le voci per l’italiano sono tutte femminili. ', 'On this phone every voice for the language is female. ') + more
          : list.length === 1 ? T('Su questo telefono c’è una sola voce per l’italiano, quella di Android, e non dice se sia maschile o femminile. ', 'This phone has a single voice for the language, Android’s own, and it does not say whether it is male or female. ') + more
            : T('Il telefono non dice quali voci siano maschili o femminili: provale una per una. ', 'The phone does not say which voices are male or female: try them one by one. ') + more;
    return rec + T('Voce del telefono', 'Phone voice') + (cur ? ' (' + T('in uso: ', 'in use: ') + voiceLabel(cur, it) + ')' : '') + ': ' + advice + end;
  }
  settingsGroup(h) {
    const it = getLang() === 'it', title = T('Voce', 'Voice'), rec = this.hasRecordings();
    if (!this.synth && !rec) return h.grp(title, el('p', { class: 'set-note' }, T('Questo browser non ha la sintesi vocale: la voce non è disponibile. I testi restano tutti da leggere.', 'This browser has no speech synthesis: the voice is not available. All texts can still be read.')));
    const list = this.voicesFor(), note = el('p', { class: 'set-note' }, this._voiceNote(list));
    const rng = (k, min, max) => el('input', { type: 'range', min, max, step: 0.02, value: this.cfg[k], 'aria-label': k, oninput: (e) => this.set(k, +e.target.value) });
    const stato = el('p', { class: 'set-note rg-state', role: 'status', 'aria-live': 'polite' });                  // chi ha parlato davvero, e se non era Rigel, perché
    const chi = (src, why) => { stato.textContent = src === 'rec' ? T('Hai sentito Rigel: la voce registrata.', 'You heard Rigel: the recorded voice.') : T('Hai sentito la voce del telefono', 'You heard the phone voice') + (why ? ' (' + why + ')' : '') + '.'; };
    const prova = (kind) => { stato.textContent = T('…', '…'); this.demo({ phone: kind === 'phone', rec: kind === 'rigel', onSource: chi }); };
    const rows = [];
    if (rec) rows.push(h.rowl(T('Chi legge', 'Who reads'), h.seg([['rigel', 'Rigel'], ['phone', T('Telefono', 'Phone')]], this.cfg.rec !== false ? 'rigel' : 'phone', (k) => { this.set('rec', k === 'rigel'); h.rebuild(); })));
    rows.push(h.toggle(T('Racconta i viaggi a voce', 'Narrate journeys aloud'), !!this.cfg.auto, (v) => { this.setAuto(v); h.rebuild(); }));
    if (rec) rows.push(h.toggle(T('Racconta l’apertura a voce', 'Narrate the opening aloud'), this.cfg.introVoice !== false, (v) => { this.set('introVoice', !!v); h.rebuild(); }));
    rows.push(h.rowl(T('Velocità', 'Speed'), rng('rate', 0.6, 1.2)));
    const prv = [];
    if (rec) prv.push(el('button', { onclick: () => prova('rigel') }, T('Ascolta Rigel', 'Hear Rigel')));
    if (this.synth) prv.push(el('button', { onclick: () => prova('phone') }, rec ? T('Ascolta il telefono', 'Hear the phone') : T('Prova la voce', 'Try the voice')));
    rows.push(el('div', { class: 'seg' }, ...prv), stato);
    if (this.synth) {
      const dup = {}, seen = {}; for (const v of list) dup[v.name] = (dup[v.name] || 0) + 1;       // due voci con lo stesso nome si numerano
      const sel = el('select', { class: 'set-sel', 'aria-label': it ? 'Voce del telefono' : 'Phone voice', onchange: (e) => { this.set('name', e.target.value); note.textContent = this._voiceNote(list); prova('phone'); } });      // scelta una voce del telefono, la si ascolta subito
      sel.append(el('option', { value: '' }, it ? 'Automatica (maschile, se c’è)' : 'Automatic (male, if there is one)'));
      for (const v of list) { const n = dup[v.name] > 1 ? (seen[v.name] = (seen[v.name] || 0) + 1) : 0; sel.append(el('option', { value: voiceId(v) }, voiceLabel(v, it, n))); }
      const mine = this.cfg.name && list.find((v) => voiceId(v) === this.cfg.name || v.name === this.cfg.name);
      sel.value = mine ? voiceId(mine) : '';
      rows.push(h.rowl(rec ? T('Voce del telefono (di riserva)', 'Phone voice (fallback)') : T('Voce', 'Voice'), sel));
      rows.push(h.rowl(T('Tono (telefono)', 'Pitch (phone)'), rng('pitch', 0.5, 1.3)));
    }
    if (rec) {
      const btn = el('button', { onclick: async () => {
        btn.disabled = true; const r = await this.preload((n, t) => { btn.textContent = T(`Scarico… ${n} di ${t}`, `Downloading… ${n} of ${t}`); });
        btn.disabled = false; btn.textContent = r.bad ? T(`Scaricate, ma ${r.bad} no: riprova`, `Downloaded, but ${r.bad} failed: try again`) : T('Scaricate: la voce funziona anche senza rete', 'Downloaded: the voice works offline');
      } }, T(`Scarica la voce per usarla senza rete (${this.recMB()} MB)`, `Download the voice for offline use (${this.recMB()} MB)`));
      rows.push(el('div', { class: 'seg' }, btn));
    }
    rows.push(note);
    return h.grp(title, ...rows);
  }
  // per il rapporto di diagnostica: com'è messa la voce registrata
  recReport(lang = 'it') {
    const n = this.clips && this.clips[lang] ? Object.keys(this.clips[lang]).length : 0;
    const w = this._why, last = w ? `; ultimo ripiego sul telefono ${Math.round((Date.now() - w.t) / 1000)} s fa: ${w.why}` : '';
    return { n, on: this.cfg.rec !== false, audio: !!this.audio, why: w ? w.why : '', line: !this.audio ? 'nessun elemento audio' : !this.clips ? 'indice non caricato' : `${n} frammenti in ${lang}, ${this.cfg.rec !== false ? 'accesa' : 'spenta'}${last}` };
  }
}
