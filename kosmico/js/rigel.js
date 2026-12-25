// La voce di Kosmico (Rigel): legge, a mezza voce, l'apertura, le schede, i viaggi guidati, la contemplazione, il Sole e l'origine del Sistema Solare.
// È solo una voce: non si presenta e non parla di sé.
// È una voce sola, quella registrata: «Iapetus» di Google (Gemini), registrata in anticipo con tools/kosmico/voce/ e messa in kosmico/voce/
// (indice.json: viaggi, apertura…; indice-schede.json: le schede, che si carica quando serve).
// Non c'è nessun'altra voce, nemmeno quella del telefono: un testo che non ha tutte le registrazioni (testi che cambiano con il luogo e l'ora, schede generate al volo,
// inglese, schede non ancora registrate) resta da leggere, e il tasto per ascoltarlo non compare. Una lettura è tutta registrata, mai a metà (le schede: la parte registrata, dal principio).
// Calda e pacata: frasi intere, una pausa tra l'una e l'altra. Mentre parla, la musica si abbassa.
// Nei video dello Studio in tempo reale la voce entra (recStart): i file registrati passano da un contesto Web Audio e finiscono nella stessa traccia della musica.
// Il lavoro sul testo e sulle registrazioni è in voci.js (senza dipendenze, provato da tools/kosmico/prova-voce.mjs).
import { el, PC, C_KMS } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { fmtDist } from './util.js';
import { windName } from './sky.js';
import * as SE from './skyevents.js';
import { rigelAvatar } from './hub.js';
import { speakable as speakText, parts, blocchi, gapAfter, migrateVoiceCfg, clipKeys, clipPath, FRASI, passo, silenzio } from './voci.js';

export { parts };
export const speakable = (text, lang = getLang()) => speakText(text, lang);

const KEY = 'kosmico.voice';
const SILENZIO = silenzio();                              // non un silenzio qualunque: vedi voci.js
const CARD_SECS = ['vista', 'origin', 'principle', 'rhythm', 'story', 'etym', 'analogy', 'thought'];       // le sezioni di una scheda che raccontano, nell'ordine in cui compaiono
const T = (it, en) => (getLang() === 'it' ? it : en);
const S2 = (it, en) => ({ it, en });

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
    let c = null; try { c = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* niente */ }
    this.cfg = migrateVoiceCfg(c);                        // chi aveva la voce di prima (più grave e rapida, metallica) passa a quella calda e pacata
    this._tok = 0; this._speaking = false; this._hl = null; this._cur = null;
    // la voce registrata: un solo elemento audio, sempre lo stesso (sbloccato da un tocco, suona anche quando la frase dopo parte da sola), e l'indice di ciò che c'è
    this.clips = null; this.audio = typeof Audio !== 'undefined' ? new Audio() : null; this._blobs = new Map(); this._keep = new Set(); this._live = false; this._unl = null; this._cancelClip = null;
    this._ready = null; this._cards = null; this._core = null;
    if (this.audio) { try { this.audio.preservesPitch = true; } catch (e) { /* niente */ } this._forza(); this._loadClips(); this._unlock(); setTimeout(() => this.cardsReady(), 4000); }
    // se la pagina va in secondo piano, la voce tace
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    onLang(() => { this.stop(); if (this.bubbleEl) this.hideBubble(); });
  }
  // la voce di Rigel c'è: il browser sa suonare l'audio e, per la lingua in uso, ci sono registrazioni (finché l'elenco non è arrivato si dà per buono)
  get supported() { return !!this.audio && (!this.clips || this.hasRecordings()); }
  get auto() { return this.supported && !!this.cfg.auto; }
  get speaking() { return this._speaking; }
  legge(id) { return this._speaking && !!this._cur && this._cur.id === id; }
  // a che secondo è la registrazione che si sente adesso (null finché non è partita): i film si regolano su di lei
  get punto() { const a = this.audio; return this._speaking && this._live && a && !a.paused && a.readyState > 2 ? a.currentTime : null; }
  get andatura() { return passo(this.cfg.rate); }                             // di quanto va più svelta o più lenta della registrazione
  _save() { try { localStorage.setItem(KEY, JSON.stringify(this.cfg)); } catch (e) { /* niente */ } }
  setAuto(v) { this.cfg.auto = !!v; this._save(); if (!v) this.stop(); this.app.emit('audio'); }
  set(k, v) { this.cfg[k] = v; this._save(); if (k === 'vol') { this._forza(); this.app.emit('audio'); } }
  // il volume della voce: la stessa curva della musica, così a metà corsa si sentono a metà tutte e due. In un video entra sempre piena (come la musica, che non passa dal volume scelto qui)
  get forza() { return this._rec ? 1 : Math.pow(Math.max(0, Math.min(1, +this.cfg.vol)), 1.6); }
  _forza() { try { this.audio.volume = this.forza; } catch (e) { /* niente */ } }

  // ------------------------------------------------------------------------------------- parlare
  // `input` è un testo o un elenco di frasi; ritorna una promessa: true se ha finito di parlare, false se è stata fermata o se non c'è la registrazione
  // (in quel caso non parla nessuno: non c'è un'altra voce).
  // `o.da`: da quale secondo si comincia (vale per il primo pezzo): serve ai film, che si fermano e si scorrono.
  // `o.onSource(stato, perché)`: dice come va: 'none' (non c'è la registrazione: perché), poi a ogni pezzo 'rec' (parla Rigel) o 'fail' (la registrazione non è partita: perché).
  say(input, o = {}) {
    const L = o.lang || getLang();
    const list = (Array.isArray(input) ? input : parts(input)).filter(Boolean);
    const plan = this._plan(list, L);                                           // le registrazioni, se ci sono tutte
    const tell = (stato, why) => { if (o.onSource) { try { o.onSource(stato, why || ''); } catch (e) { /* niente */ } } };
    if (!plan) { tell('none', this._whyNot(L)); return Promise.resolve(false); }
    if (document.hidden) return Promise.resolve(false);                         // con l'app in secondo piano non si comincia mai a parlare
    this.stop(true);
    if (!list.length) return Promise.resolve(true);
    const token = ++this._tok;
    this._cur = { id: o.id || '', parts: list }; this._hl = o.hl || null;
    return new Promise((resolve) => {
      this._resolve = resolve;
      this._begin();
      let i = 0;
      const finish = (ok) => { if (token !== this._tok) return; this._end(); this._cur = null; if (this._hl) this._hl(-1); resolve(ok); };
      for (const k of plan.keys.slice(0, 2)) if (k) this._url(k, L).catch(() => { /* ci penserà il frammento */ });      // le prime due si scaricano subito
      const next = () => {
        if (token !== this._tok) return;
        if (i >= list.length) { finish(true); return; }
        const idx = i++, txt = list[idx];
        if (o.onPart) o.onPart(idx); if (this._hl) this._hl(idx);
        let fired = false;
        const done = () => { if (fired || token !== this._tok) return; fired = true; setTimeout(next, idx === list.length - 1 ? 0 : gapAfter(txt)); };      // una pausa lunga a fine frase, breve dopo una virgola
        const key = plan.keys[idx];
        if (!key) { done(); return; }                                           // un pezzo senza parole
        const next2 = plan.keys[idx + 1]; if (next2) this._url(next2, L).catch(() => { /* ci penserà il frammento */ });       // intanto si scarica il successivo
        tell('rec');
        this._clip(key, L, passo(this.cfg.rate, o.rate || 1), this.clips[L][key], () => token === this._tok, done,
          () => { tell('fail', this._why && this._why.key === key ? this._why.why : ''); done(); }, idx ? 0 : o.da || 0);       // se la registrazione non parte quel pezzo resta muto, e si va avanti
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
      }).catch(() => { /* niente registrazioni: nessuna voce */ });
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
  // le chiavi delle registrazioni per questo elenco di frasi, se ci sono tutte; altrimenti null
  _plan(list, lang) {
    if (!this.audio || !this.clips || !this.clips[lang]) return null;
    const p = clipKeys(list, lang, this.clips[lang]); return p.ok ? p : null;
  }
  // perché non c'è la registrazione (per dirlo a chi ascolta)
  _whyNot(lang) {
    return !this.audio ? T('questo browser non ha il lettore audio', 'this browser has no audio player')
      : !this.clips ? T('l’elenco delle registrazioni non è arrivato', 'the list of recordings did not arrive') : !Object.keys(this.clips[lang] || {}).length ? T('non ci sono registrazioni in questa lingua', 'there are no recordings in this language')
        : T('questo testo non è registrato', 'this text is not recorded');
  }
  // chi chiama può chiedere se un elenco è tutto registrato, per scegliere cosa far leggere
  hasRecording(list, lang = getLang()) { return !!this._plan(list, lang); }
  // quanto pesano, in MB, le registrazioni in una lingua (metà a 64 e metà a 80 kbit/s: in media 9,3 KB al secondo di voce)
  recMB(lang = 'it') { const c = this.clips && this.clips[lang], k = this._core && this._core[lang]; return c && k ? Math.max(1, Math.round(k.reduce((x, y) => x + (c[y] || 0), 0) / 1000 * 9.3 / 1000)) : 0; }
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
  // Il lettore di prova si chiude subito: finché resta aperto tiene occupata l'uscita audio, e la voce dopo dovrebbe passare dalla sua.
  probe() {
    if (!this.audio) return Promise.resolve(false);
    return new Promise((res) => {
      let a = null, detto = false;
      const fine = (ok) => { if (detto) return; detto = true; try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { /* niente */ } res(ok); };
      try {
        a = new Audio(SILENZIO); const p = a.play(); setTimeout(() => fine(false), 1500);
        if (!p || !p.then) { fine(true); return; }
        p.then(() => fine(true), () => fine(false));
      } catch (e) { fine(false); }
    });
  }
  // quanto dura, a voce, un elenco di frasi (millisecondi) se è tutto registrato; altrimenti 0. Serve a dare il ritmo all'apertura.
  planMs(list, lang = getLang()) {
    const l = list.filter(Boolean), p = this._plan(l, lang); if (!p) return 0;
    const f = passo(this.cfg.rate); let ms = 90;
    p.keys.forEach((k, i) => { if (k) ms += this.clips[lang][k] / f + (i < l.length - 1 ? gapAfter(l[i]) : 0); });
    return ms;
  }
  // scarica in anticipo le registrazioni di un elenco di frasi (l'apertura): restano pronte anche se nel frattempo parte un'altra lettura
  prefetch(list, lang = getLang()) {
    const p = this._plan(list.filter(Boolean), lang); if (!p) return false;
    for (const k of p.keys) if (k) { this._keep.add(k); this._url(k, lang).catch(() => { /* ci penserà il frammento */ }); }
    return true;
  }
  lascia(list, lang = getLang()) { for (const k of clipKeys(list, lang, {}).keys) if (this._keep.has(k)) this._forget(k); }       // non servono più: chi le aveva scaricate in anticipo se n'è andato
  // una registrazione: si scarica (di solito è già nella cache del service worker), si suona, e al termine si passa oltre.
  // Se non parte entro 12 secondi o dà errore, `onFail` lascia muto quel pezzo (non parla nessun'altra voce).
  _clip(key, L, rate, ms, alive, onEnd, onFail, da = 0) {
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
      a.onplaying = () => { stopDog(); dog = setTimeout(() => fail('non finisce in tempo'), ((ms || 8000) - da * 1000) / rate + 5000); };                                        // partita: si controlla solo che finisca
      try { a.defaultPlaybackRate = rate; } catch (e) { /* niente */ }
      if (this._vctx && this._vctx.state !== 'running') this._vctx.resume().catch(() => { /* pazienza */ });       // dopo una registrazione la voce passa dal contesto audio: deve essere acceso
      this._live = true; a.src = url; try { a.playbackRate = rate; if (da) a.currentTime = da; } catch (e) { /* niente */ }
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
  // il file di una registrazione, per chi la mette in un video
  registrazione(txt, lang = getLang()) { return fetch(new URL('../' + clipPath(clipKeys([txt], lang, {}).keys[0], lang), import.meta.url)).then((r) => { if (!r.ok) throw new Error('registrazione non trovata'); return r.arrayBuffer(); }); }
  // si libera dopo qualche secondo: chi ferma la voce appena partita la ferma mentre il lettore sta ancora aprendo quel file
  _forget(key) { this._keep.delete(key); const p = this._blobs.get(key); if (!p) return; this._blobs.delete(key); p.then((u) => setTimeout(() => URL.revokeObjectURL(u), 5000), () => { /* niente */ }); }
  _stopClip() {
    if (this._cancelClip) { this._cancelClip(); this._cancelClip = null; }
    this._live = false; const a = this.audio;
    if (a) { a.onended = a.onerror = a.onpause = a.onplaying = null; try { a.pause(); } catch (e) { /* niente */ } }
    for (const k of [...this._blobs.keys()]) if (!this._keep.has(k)) this._forget(k);                  // quelle scaricate in anticipo restano
  }
  stop(quiet) {
    this._tok++;
    this._stopClip();
    if (this._resolve) { const r = this._resolve; this._resolve = null; r(false); }
    if (this._hl) this._hl(-1);
    this._cur = null;
    if (!quiet) this._end(); else this._speakingOff();
  }
  _speakingOff() { const era = this._speaking; this._speaking = false; document.body.classList.remove('rg-talk'); this._syncButtons(); if (era) this.app.emit('audio'); }
  _begin() {
    this._speaking = true; document.body.classList.add('rg-talk');
    const so = this.app.sound; if (so && so.on && so.duck) { try { so.duck(true); } catch (e) { /* niente */ } }
    this._syncButtons(); this.app.emit('audio');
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
    const list = parts(text);
    if (!this.auto || !this.hasRecording(list)) return null;                    // senza registrazione il viaggio fa come se la voce fosse spenta
    return this.say(list, { id, hl: node && node._rgHl });
  }

  // ------------------------------------------------------------------------------------- per i video
  // Mette la voce (e, se c'è, la traccia della musica) in una sola traccia audio da affiancare alle immagini del registratore.
  // L'elemento audio si collega una volta sola a un contesto Web Audio (da quel momento la voce passa da lì, anche per chi ascolta). Ritorna { track, stop } o null.
  recStart(musicTrack) {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!this.audio || !AC) return null;
    try {
      if (!this._vctx) { this._vctx = new AC(); this._vsrc = this._vctx.createMediaElementSource(this.audio); this._vsrc.connect(this._vctx.destination); }
      const ctx = this._vctx; ctx.resume().catch(() => { /* pazienza */ });
      const dest = ctx.createMediaStreamDestination(); this._vsrc.connect(dest);
      let ms = null; if (musicTrack) { ms = ctx.createMediaStreamSource(new MediaStream([musicTrack])); ms.connect(dest); }
      this._rec = true; this._forza();
      return { track: dest.stream.getAudioTracks()[0], stop: () => { this._rec = false; this._forza(); try { this._vsrc.disconnect(dest); } catch (e) { /* già staccato */ } try { if (ms) ms.disconnect(); } catch (e) { /* già staccato */ } dest.stream.getTracks().forEach((t) => t.stop()); } };
    } catch (e) { console.warn('voce nel video', e); return null; }
  }
  // Il racconto di un corpo per un video: titolo, riassunto e poi le sezioni, finché le registrazioni ci sono e non si superano `maxMs`. Ritorna { list, ms } (list vuoto: niente da dire).
  async videoScript(root, maxMs = 42000) {
    await this.cardsReady();
    const nodes = this.cardNodes(root), [da, a] = this._recRun(nodes), list = [];
    let ms = 0;
    for (const x of nodes.slice(da, a)) {
      const bl = blocchi(x.n.textContent), m = this.planMs(bl);
      if (list.length && ms + m > maxMs) break;
      list.push(...bl); ms += m;
    }
    return { list, ms: list.length ? this.planMs(list) : 0 };
  }

  // ------------------------------------------------------------------------------------- le schede
  // I pezzi di una scheda che si leggono, nell'ordine in cui compaiono: titolo, riassunto, poi i paragrafi delle sezioni che raccontano
  // (non i numeri, le fonti, le etichette né gli approfondimenti chiusi). È l'unico posto che decide cosa si legge: lo usa anche lo strumento che registra le schede.
  cardNodes(root) {
    const out = [], one = (sec, n) => { if (n && n.textContent.trim()) out.push({ sec, n }); };
    one('title', root.querySelector('.card-title')); one('lead', root.querySelector('.card-lead'));
    for (const key of CARD_SECS) { const sec = root.querySelector(`.sec[data-sec="${key}"]`); if (sec) for (const p of sec.querySelectorAll(':scope > p, :scope > .thought > p, :scope > .etym > p')) if (!p.querySelector('.badge')) one(key, p); }
    return out;
  }
  // dei pezzi, quanti (dal primo) hanno la registrazione. Basta un pezzo che manca e la lettura registrata si ferma lì.
  _recCount(nodes, lang = getLang()) {
    if (!this.audio || !this.clips || !this.clips[lang]) return 0;
    let n = 0; for (const x of nodes) { if (!clipKeys(blocchi(x.n.textContent), lang, this.clips[lang]).ok) break; n++; } return n;
  }
  // quali pezzi si leggono con la voce: dal primo (dal secondo, se a mancare è solo il titolo) fino al primo che manca. Ritorna [da, a): vuoto se non c'è nulla di registrato.
  _recRun(nodes, lang = getLang()) {
    if (!this.audio || !this.clips || !this.clips[lang]) return [0, 0];
    const has = (x) => clipKeys(blocchi(x.n.textContent), lang, this.clips[lang]).ok;
    let a = 0; if (nodes.length > 1 && nodes[0].sec === 'title' && !has(nodes[0])) a = 1;
    let b = a; while (b < nodes.length && has(nodes[b])) b++;
    return [a, b];
  }
  // legge la scheda aperta (o solo i pezzi `only`, una sezione): dal titolo in poi, tutto ciò che è registrato (si ferma al primo pezzo che manca; se manca solo il titolo, parte dal riassunto).
  // Se non c'è nulla di registrato, non parla nessuno.
  readCard(root, id = 'card', only = null, again = false) {
    if (!root) return;
    if (this.legge(id)) { this.stop(); return; }
    if (!this._cardsOk && !again) { this.cardsReady().then(() => this.readCard(root, id, only, true)); return; }       // l'elenco delle registrazioni delle schede non è ancora arrivato
    const nodes = only || this.cardNodes(root), [da, a] = this._recRun(nodes);
    if (a <= da) return;
    this.leggi(nodes.slice(da, a).map((x) => ({ t: x.n.textContent, n: x.n })), id);
  }
  // legge un elenco di pezzi [{ t: il testo, n: il nodo che si accende mentre lo si ascolta (se c'è) }]; se sta già leggendo proprio questo, si ferma
  leggi(pezzi, id) {
    if (this.legge(id)) { this.stop(); return; }
    const list = [], di = []; for (const x of pezzi) for (const y of blocchi(x.t)) { list.push(y); di.push(x.n); }
    const mark = (i) => { for (const n of di) if (n) n.classList.remove('rg-read'); const n = i >= 0 && di[i]; if (n) { n.classList.add('rg-read'); this._reveal(n); } };
    this.say(list, { id, hl: mark }).then((ok) => { if (!ok) mark(-1); });
  }
  // l'altoparlante che legge quei pezzi: solo l'icona accanto al titolo di una parte, o il tasto intero «Ascolta»; niente, se non sono registrati
  tasto(pezzi, id, intero = false) {
    if (!this.hasRecording(pezzi.flatMap((x) => blocchi(x.t)))) return '';
    const b = el('button', { class: intero ? 'btn rg-listen' : 'sec-listen', 'data-rg-listen': id, onclick: () => this.leggi(pezzi, id) }); if (!intero) b.dataset.rgIcon = '1'; return b;
  }
  // se il pezzo che si sta leggendo è fuori dalla parte visibile della scheda, la scheda scorre fino a lui
  _reveal(n) {
    try {
      const sc = n.closest('#sheet-body, .kp-b'); if (!sc) return;
      const a = n.getBoundingClientRect(), b = sc.getBoundingClientRect(), top = Math.max(b.top, 0), bot = Math.min(b.bottom, window.innerHeight) - 60;
      if (a.top < top + 6 || a.bottom > bot) n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) { /* niente */ }
  }
  // accanto al titolo di ogni sezione che ha la registrazione: un altoparlante per ascoltare solo quella. `main` è il tasto di tutta la scheda: compare solo se qualcosa è registrato
  async decorateCard(root, main = null) {
    if (!root || !this.audio) return;
    await this.cardsReady(); if (!root.isConnected) return;
    const all = this.cardNodes(root);
    if (main) { const [da, a] = this._recRun(all); main.hidden = a <= da; }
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
    const name = tr(tg.name), dist = nav.dist, nodes = app.ui ? app.ui._lineage(tg, true) : [];
    out.push(it ? `Siamo a ${fmtDist(dist, 'it')} ${da(name)}.` : `We are ${fmtDist(dist, 'en')} from ${name}.`);
    if (nodes.length > 1) { const addr = nodes.slice().reverse().map((n) => tr(n.name)); out.push(it ? `Il suo indirizzo: ${addr.join(', ')}.` : `Its address: ${addr.join(', ')}.`); }
    const dSunKm = (app.fades && app.fades.dSun != null ? app.fades.dSun : 0) * PC;
    if (dSunKm > 1e6 && dSunKm < 1e17) out.push(it ? `La luce del Sole ci mette ${timeWords(dSunKm / C_KMS)} ad arrivare fin qui.` : `Sunlight takes ${timeWords(dSunKm / C_KMS)} to reach this spot.`);
    const tier = dSunKm < 5e9 ? 0 : dSunKm < 1e13 ? 1 : dSunKm < 1e17 ? 2 : dSunKm < 1e20 ? 3 : dSunKm < 1.5e21 ? 4 : dSunKm < 2.5e23 ? 5 : dSunKm < 7e24 ? 6 : 7;
    const L = [
      [S2('Da qui i mondi sembrano vicini. Non lo sono: tra l’uno e l’altro c’è quasi solo vuoto.', 'From here the worlds look close. They are not: between one and the next there is almost nothing.'), S2('Tutto ciò che conosci ci sta in questo pezzetto di spazio. Ed è già grandissimo.', 'Everything you know fits in this little patch of space. And it is already huge.')],
      [S2('Il Sole, da qui, è solo la stella più brillante. Tutto il resto del Sistema Solare è un granello.', 'From here the Sun is just the brightest star. The rest of the Solar System is a speck.'), S2('Ogni pianeta qui è un puntino. Eppure ognuno è un mondo intero.', 'Every planet here is a dot. Yet each one is a whole world.')],
      [S2('Qui le stelle non sono più sfondo: sono i vicini di casa. Ognuna ha la sua storia e la sua età.', 'Here the stars are no longer a backdrop: they are the neighbours. Each has its own story and age.'), S2('Tra una stella e l’altra, in media, ci sono anni luce di niente. Eppure la galassia è piena.', 'Between one star and the next there are light-years of nothing. Yet the galaxy is full.')],
      [S2('Siamo nella Via Lattea, in mezzo a centinaia di miliardi di stelle.', 'We are in the Milky Way, among hundreds of billions of stars.'), S2('Da qui si capisce che la galassia ha una forma. Una spirale, e noi ci abitiamo.', 'From here you can tell the galaxy has a shape. A spiral, and we live in it.')],
      [S2('Ogni puntino è una galassia, non una stella. Quello che vedi è il passato: la luce qui è partita milioni di anni fa.', 'Every dot is a galaxy, not a star. What you see is the past: this light left millions of years ago.'), S2('Siamo così lontani che il tempo stesso si legge nella luce. Tutto ciò che è qui, è già successo.', 'We are so far that time itself can be read in the light. Everything here has already happened.')],
      [S2('Le galassie non sono sparse a caso: si tengono per mano in fili lunghissimi, e in mezzo c’è il vuoto. Qui la parola «cosmo» torna al suo primo significato: ordine.', 'Galaxies are not scattered at random: they hold hands in very long threads, with emptiness in between. Here the word “cosmos” returns to its first meaning: order.'), S2('Ognuno di questi punti è una galassia con miliardi di soli. Più è rossa, più la sua luce viene da lontano nel tempo.', 'Each of these dots is a galaxy with billions of suns. The redder it is, the further back in time its light comes from.')],
      [S2('Questo è tutto ciò che possiamo vedere. Il bordo non è un muro: è il momento in cui la luce ha cominciato a viaggiare.', 'This is everything we can see. The edge is not a wall: it is the moment when light began to travel.'), S2('Noi stiamo al centro, ma non è un privilegio: chiunque, da qualunque galassia, è al centro del proprio orizzonte.', 'We are at the centre, but it is no privilege: anyone, in any galaxy, is at the centre of their own horizon.')],
      [S2('Qui finisce ciò che sappiamo e comincia ciò che immaginiamo con la matematica. Per questo i contorni sono tratteggiati.', 'Here what we know ends, and what we imagine with mathematics begins. That is why the outlines are dashed.'), S2('Forse ogni bolla è un universo con le sue leggi. Forse no: per ora nessuno sa come controllare.', 'Perhaps each bubble is a universe with laws of its own. Perhaps not: for now nobody knows how to check.')],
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
    const it = getLang() === 'it', p = el('p', {}), can = this.hasRecording(parts(text));             // il fumetto parla solo se tutto ciò che dice è registrato (di solito no: cambia con il luogo e con l'ora)
    this.decorate(p, text, 'bubble');
    const listen = can ? el('button', { class: 'rg-b', 'data-rg-listen': 'bubble', 'aria-label': it ? 'Ascolta' : 'Listen', onclick: () => { if (this._speaking && this._cur && this._cur.id === 'bubble') this.stop(); else this.say(parts(text), { id: 'bubble', hl: p._rgHl }); } }) : '';
    const close = el('button', { class: 'rg-b', 'aria-label': it ? 'Chiudi' : 'Close', html: ICONS.close, onclick: () => this.hideBubble() });
    const box = el('div', { class: 'rg-bubble', role: 'status' }, rigelAvatar(40), el('div', { class: 'rg-txt' }, el('b', {}, opts.title || 'Rigel'), p), el('div', { class: 'rg-btns' }, listen, close));
    document.getElementById('app').append(box); this.bubbleEl = box;
    if (can && opts.speak !== false) this.say(parts(text), { id: 'bubble', hl: p._rgHl });
    this._syncButtons();
    clearTimeout(this._bt); this._bt = setTimeout(() => { if (!this._speaking) this.hideBubble(); else this._bt = setTimeout(() => this.hideBubble(), 9000); }, 9000 + text.length * 60);
  }
  hideBubble() {
    clearTimeout(this._bt);
    if (this.bubbleEl) { const b = this.bubbleEl; this.bubbleEl = null; if (this._cur && this._cur.id === 'bubble') this.stop(); b.classList.add('out'); setTimeout(() => b.remove(), 220); }
  }

  // ------------------------------------------------------------------------------------- impostazioni
  // una frase qualunque, senza presentazioni: serve solo a sentire com'è la voce. `o.onSource` dice com'è andata
  demo(o = {}) { return this.say(parts(T(FRASI.demo.it, FRASI.demo.en)), { id: 'demo', onSource: o.onSource }); }
  // quando Rigel non può parlare, e perché
  _noVoice() {
    return !this.audio ? T('Questo browser non ha il lettore audio: la voce di Rigel non è disponibile. I testi restano da leggere.', 'This browser has no audio player: Rigel’s voice is not available. The texts stay to read.')
      : getLang() !== 'it' ? T('La voce di Rigel parla solo italiano, per ora: in inglese i testi restano da leggere.', 'Rigel’s voice speaks Italian only, for now: in English the texts stay to read.')
        : T('La voce di Rigel non è ancora arrivata: servono la rete e qualche secondo, la prima volta.', 'Rigel’s voice has not arrived yet: it needs the network and a few seconds, the first time.');
  }
  settingsGroup(h) {
    const title = T('Voce', 'Voice');
    if (!this.hasRecordings()) return h.grp(title, el('p', { class: 'set-note' }, this._noVoice()));
    const rng = (k, min, max) => el('input', { type: 'range', min, max, step: 0.02, value: this.cfg[k], 'aria-label': k, oninput: (e) => this.set(k, +e.target.value) });
    const stato = el('p', { class: 'set-note rg-state', role: 'status', 'aria-live': 'polite' });                  // com'è andata la prova: ha parlato Rigel? se no, perché
    const prova = () => {
      stato.textContent = '…'; let guaio = null;
      this.demo({ onSource: (s, why) => { if (s === 'rec') stato.textContent = T('Rigel sta parlando…', 'Rigel is speaking…'); else if (!guaio) guaio = why || T('motivo ignoto', 'unknown reason'); } }).then((ok) => {
        stato.textContent = guaio ? T('Rigel non ha potuto parlare', 'Rigel could not speak') + ' (' + guaio + ').' : ok ? T('Hai sentito Rigel.', 'You heard Rigel.') : '';
      });
    };
    const rows = [];
    rows.push(h.toggle(T('Racconta i viaggi a voce', 'Narrate journeys aloud'), !!this.cfg.auto, (v) => { this.setAuto(v); h.rebuild(); }));
    rows.push(h.toggle(T('Racconta l’apertura a voce', 'Narrate the opening aloud'), this.cfg.introVoice !== false, (v) => { this.set('introVoice', !!v); h.rebuild(); }));
    rows.push(h.rowl(T('Volume', 'Volume'), rng('vol', 0.05, 1)));
    rows.push(h.rowl(T('Velocità', 'Speed'), rng('rate', 0.6, 1.2)));
    rows.push(el('div', { class: 'seg' }, el('button', { onclick: prova }, T('Ascolta Rigel', 'Hear Rigel'))), stato);
    const btn = el('button', { onclick: async () => {
      btn.disabled = true; const r = await this.preload((n, t) => { btn.textContent = T(`Scarico… ${n} di ${t}`, `Downloading… ${n} of ${t}`); });
      btn.disabled = false; btn.textContent = r.bad ? T(`Scaricate, ma ${r.bad} no: riprova`, `Downloaded, but ${r.bad} failed: try again`) : T('Scaricate: la voce funziona anche senza rete', 'Downloaded: the voice works offline');
    } }, T(`Scarica la voce per usarla senza rete (${this.recMB()} MB)`, `Download the voice for offline use (${this.recMB()} MB)`));
    rows.push(el('div', { class: 'seg' }, btn));
    rows.push(el('p', { class: 'set-note' }, T('Rigel è la voce registrata, e non ce n’è un’altra: una voce di Google, «Iapetus», registrata in anticipo e salvata nell’app (dopo il primo ascolto funziona anche senza rete). Dove manca la registrazione (i testi che cambiano con il luogo e con l’ora, le schede generate al momento e l’inglese) il testo resta da leggere e il tasto per ascoltarlo non compare. Nei video la voce entra solo registrando in tempo reale.',
      'Rigel is the recorded voice, and there is no other: a Google voice, “Iapetus”, recorded in advance and kept in the app (after the first listen it works offline too). Where there is no recording (texts that change with the place and the time, cards made on the fly, and English) the text stays to read and the listen button does not appear. In videos the voice is included only when recording in real time.')));
    return h.grp(title, ...rows);
  }
  // per il rapporto di diagnostica: com'è messa la voce registrata
  recReport(lang = 'it') {
    const n = this.clips && this.clips[lang] ? Object.keys(this.clips[lang]).length : 0;
    const w = this._why, last = w ? `; ultimo guaio ${Math.round((Date.now() - w.t) / 1000)} s fa: ${w.why}` : '';
    return { n, audio: !!this.audio, why: w ? w.why : '', line: !this.audio ? 'nessun elemento audio' : !this.clips ? 'indice non caricato' : `${n} frammenti in ${lang}${last}` };
  }
}
