// La voce di Kosmico: legge, a mezza voce, dove siamo, le schede e i viaggi guidati. È solo una voce: non si presenta e non parla di sé.
// Dove c'è la registrazione parla quella: la voce «Iapetus» di Google (Gemini), registrata in anticipo con tools/kosmico/voce/ e messa in kosmico/voce/.
// Una lettura è tutta registrata o tutta del telefono, mai a metà. Negli altri casi (testi che cambiano con il luogo e l'ora, schede generate al volo,
// inglese, registrazione che non parte) usa la sintesi vocale del telefono (speechSynthesis): le voci sono quelle che il telefono ha per la lingua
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
import { speakable as speakText, parts, gapAfter, voiceId, voiceLabel, voiceGender, sortVoices, pickVoice, describeVoice, summarizeVoices, migrateVoiceCfg, clipKeys, clipPath, FRASI, VOICE_DEFAULTS } from './voci.js';

export { parts };
export const speakable = (text, lang = getLang()) => speakText(text, lang);

const KEY = 'kosmico.voice';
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
    this.clips = null; this.audio = typeof Audio !== 'undefined' ? new Audio() : null; this._blobs = new Map(); this._live = false; this._unl = null; this._cancelClip = null;
    if (this.audio) { try { this.audio.preservesPitch = true; this.audio.volume = 1; } catch (e) { /* niente */ } this._loadClips(); this._unlock(); }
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
  // `o.phone`: solo la voce del telefono (serve a sentire quella scelta in Impostazioni).
  say(input, o = {}) {
    const L = o.lang || getLang();
    const list = (Array.isArray(input) ? input : parts(input)).filter(Boolean);
    const plan = o.phone ? null : this._plan(list, L);                          // le registrazioni, se ci sono tutte
    if (!plan && !this.synth) return Promise.resolve(false);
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
          if (!this.synth) { done(); return; }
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
        this._clip(key, L, clamp(this.cfg.rate * (o.rate || 1) / VOICE_DEFAULTS.rate, 0.75, 1.3), this.clips[L][key], () => token === this._tok, done, phone);       // se la registrazione non parte, parla il telefono
      };
      setTimeout(next, 90);                                                     // dopo cancel() Chrome ha bisogno di un attimo
    });
  }
  // ------------------------------------------------------------------------------------- la voce registrata
  _loadClips() {
    if (typeof fetch === 'undefined') return;
    try { fetch(new URL('../voce/indice.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.clip) this.clips = j.clip; }).catch(() => { /* niente registrazioni: parla il telefono */ }); } catch (e) { /* niente */ }
  }
  hasRecordings(lang = getLang()) { return !!(this.audio && this.clips && this.clips[lang] && Object.keys(this.clips[lang]).length); }
  // le chiavi delle registrazioni per questo elenco di frasi, se ci sono tutte (e la voce registrata è accesa); altrimenti null
  _plan(list, lang) {
    if (!this.audio || this.cfg.rec === false || !this.clips || !this.clips[lang]) return null;
    const p = clipKeys(list, lang, this.clips[lang]); return p.ok ? p : null;
  }
  // chi chiama può chiedere se un elenco è tutto registrato, per scegliere cosa far leggere
  hasRecording(list, lang = getLang()) { return !!this._plan(list, lang); }
  // quanto pesano le registrazioni in una lingua (a 64 kbit/s, circa 8 KB al secondo di voce)
  recMB(lang = 'it') { const c = this.clips && this.clips[lang]; return c ? Math.max(1, Math.round(Object.values(c).reduce((x, y) => x + y, 0) / 1000 * 8 / 1024)) : 0; }
  // le scarica tutte, così la voce funziona anche senza rete: passano dal service worker, che le tiene da parte (se la pagina non è ancora sotto il suo controllo, le scarica lui)
  async preload(onProgress, lang = 'it') {
    const all = this.clips && this.clips[lang] ? Object.keys(this.clips[lang]) : [], urls = all.map((k) => new URL('../' + clipPath(k, lang), import.meta.url).href), total = urls.length;
    if (!total) return { n: 0, bad: 0 };
    let n = 0, bad = 0; const q = urls.slice();
    try { if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) { const reg = await navigator.serviceWorker.ready; if (reg && reg.active) reg.active.postMessage({ warm: urls.slice(0, 400) }); } } catch (e) { /* niente */ }
    const work = async () => { while (q.length) { const u = q.pop(); try { const r = await fetch(u); if (!r.ok) bad++; else await r.arrayBuffer(); } catch (e) { bad++; } n++; if (onProgress) onProgress(n, total, bad); } };
    await Promise.all([work(), work(), work(), work()]);
    return { n: total, bad };
  }
  // un tocco qualsiasi sblocca l'elemento audio (su iPhone solo così può parlare dopo, quando la frase successiva parte da sola)
  _unlock() {
    const SILENZIO = 'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
    const go = () => {
      document.removeEventListener('click', go, true); document.removeEventListener('touchend', go, true);
      const a = this.audio; if (!a || this._live) return;
      try { a.muted = true; a.src = SILENZIO; const p = a.play(); this._unl = (p && p.then ? p.then(() => { a.pause(); }) : Promise.resolve()).catch(() => { /* pazienza */ }).then(() => { a.muted = false; this._unl = null; }); } catch (e) { a.muted = false; }
    };
    document.addEventListener('click', go, true); document.addEventListener('touchend', go, true);
  }
  // una registrazione: si scarica (di solito è già nella cache del service worker), si suona, e al termine si passa oltre.
  // Se non parte entro 12 secondi o dà errore, `onFail` fa parlare il telefono al suo posto.
  _clip(key, L, rate, ms, alive, onEnd, onFail) {
    const a = this.audio; let over = false, dog = 0;
    const stopDog = () => clearTimeout(dog);
    this._cancelClip = () => { over = true; stopDog(); };                                   // se la lettura si ferma o viene sostituita, il controllo di questo pezzo non deve più scattare
    const fail = () => { if (over) return; over = true; stopDog(); this._live = false; try { a.pause(); } catch (e) { /* niente */ } if (alive()) onFail(); };
    dog = setTimeout(fail, 12000);
    this._url(key, L).then((url) => (this._unl || Promise.resolve()).then(() => {
      if (over || !alive()) { over = true; stopDog(); return; }
      a.onended = () => { if (over) return; over = true; stopDog(); this._live = false; this._cancelClip = null; this._forget(key); onEnd(); };
      a.onerror = fail;
      a.onpause = () => { if (!over && !a.ended && this._live) { over = true; stopDog(); this._live = false; this.stop(); } };         // «pausa» dai comandi del telefono: ferma anche la lettura
      a.onplaying = () => { stopDog(); dog = setTimeout(fail, (ms || 8000) / rate + 5000); };                                        // partita: si controlla solo che finisca
      try { a.defaultPlaybackRate = rate; } catch (e) { /* niente */ }
      this._live = true; a.src = url; try { a.playbackRate = rate; } catch (e) { /* niente */ }
      const p = a.play(); if (p && p.catch) p.catch(fail);
    })).catch(fail);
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
  _forget(key) { const p = this._blobs.get(key); if (!p) return; this._blobs.delete(key); p.then((u) => URL.revokeObjectURL(u), () => { /* niente */ }); }
  _stopClip() {
    if (this._cancelClip) { this._cancelClip(); this._cancelClip = null; }
    this._live = false; const a = this.audio;
    if (a) { a.onended = a.onerror = a.onpause = a.onplaying = null; try { a.pause(); } catch (e) { /* niente */ } }
    for (const k of [...this._blobs.keys()]) this._forget(k);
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
  _syncButtons() { for (const b of document.querySelectorAll('[data-rg-listen]')) { const on = this._speaking && b.dataset.rgListen === (this._cur && this._cur.id); b.classList.toggle('on', !!on); b.innerHTML = (on ? ICONS.pause : ICONS.volume) + `<span>${on ? T('Ferma', 'Stop') : T('Ascolta', 'Listen')}</span>`; } }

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
  // legge la scheda aperta: titolo, riassunto e i primi paragrafi delle sezioni principali
  readCard(root, id = 'card') {
    if (!root) return;
    if (this._speaking && this._cur && this._cur.id === id) { this.stop(); return; }
    const title = root.querySelector('.card-title'), lead = root.querySelector('.card-lead');
    const paras = [];
    for (const key of ['origin', 'principle', 'story', 'rhythm', 'analogy']) { const sec = root.querySelector(`.sec[data-sec="${key}"]`); if (sec) for (const p of sec.querySelectorAll(':scope > p')) paras.push(p); }
    const nodes = []; let chars = 0;
    if (title) nodes.push(title); if (lead) { nodes.push(lead); chars += lead.textContent.length; }
    const head = nodes.length;
    for (const p of paras) { if (chars > 1300) break; nodes.push(p); chars += p.textContent.length; }
    const build = (n) => { const list = [], owner = []; nodes.slice(0, n).forEach((x, ni) => { for (const y of parts(x.textContent)) { list.push(y); owner.push(ni); } }); return { list, owner }; };
    let r = build(nodes.length);
    if (head) { const short = build(head); if (this.hasRecording(short.list)) r = short; }       // con la voce registrata si leggono il titolo e il riassunto, che sono quelli registrati
    const mark = (idx) => { root.querySelectorAll('.rg-read').forEach((n) => n.classList.remove('rg-read')); if (idx >= 0 && nodes[r.owner[idx]]) nodes[r.owner[idx]].classList.add('rg-read'); };
    this.say(r.list, { id, hl: mark }).then((ok) => { if (!ok) mark(-1); });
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
  // una frase qualunque, senza presentazioni: serve solo a sentire com'è la voce
  demo(o = {}) { this.say(parts(T(FRASI.demo.it, FRASI.demo.en)), { id: 'demo', phone: !!o.phone }); }
  // che voce è in uso e, se non è quella che si vorrebbe (maschile, naturale), come averne una migliore: sul telefono, nelle impostazioni di Android
  _voiceNote(list) {
    const it = getLang() === 'it', s = summarizeVoices(list), cur = this.voiceFor();
    const rec = !this.hasRecordings() ? '' : this.cfg.rec !== false
      ? T('Voce registrata: Iapetus, una voce di Google registrata in anticipo e salvata nell’app (dopo il primo ascolto funziona anche senza rete). Dove manca la registrazione, per esempio nei testi che cambiano con il luogo e con l’ora, parla la voce del telefono. ', 'Recorded voice: Iapetus, a Google voice recorded in advance and kept in the app (after the first listen it works offline too). Where there is no recording, for example in texts that change with the place and the time, the phone voice speaks. ')
      : T('Voce registrata spenta: parla solo la voce del telefono. ', 'Recorded voice off: only the phone voice speaks. ');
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
    const rows = [h.toggle(T('Racconta i viaggi a voce', 'Narrate journeys aloud'), !!this.cfg.auto, (v) => { this.setAuto(v); h.rebuild(); })];
    if (rec) rows.push(h.toggle(T('Voce registrata (Iapetus)', 'Recorded voice (Iapetus)'), this.cfg.rec !== false, (v) => { this.set('rec', !!v); h.rebuild(); }));
    if (this.synth) {
      const dup = {}, seen = {}; for (const v of list) dup[v.name] = (dup[v.name] || 0) + 1;       // due voci con lo stesso nome si numerano
      const sel = el('select', { class: 'set-sel', 'aria-label': it ? 'Voce del telefono' : 'Phone voice', onchange: (e) => { this.set('name', e.target.value); note.textContent = this._voiceNote(list); this.demo({ phone: true }); } });      // scelta una voce, la si ascolta subito
      sel.append(el('option', { value: '' }, it ? 'Automatica (maschile, se c’è)' : 'Automatic (male, if there is one)'));
      for (const v of list) { const n = dup[v.name] > 1 ? (seen[v.name] = (seen[v.name] || 0) + 1) : 0; sel.append(el('option', { value: voiceId(v) }, voiceLabel(v, it, n))); }
      const mine = this.cfg.name && list.find((v) => voiceId(v) === this.cfg.name || v.name === this.cfg.name);
      sel.value = mine ? voiceId(mine) : '';
      rows.push(h.rowl(rec ? T('Voce del telefono', 'Phone voice') : T('Voce', 'Voice'), sel));
    }
    rows.push(h.rowl(T('Velocità', 'Speed'), rng('rate', 0.6, 1.2)));
    if (this.synth) rows.push(h.rowl(T('Tono (telefono)', 'Pitch (phone)'), rng('pitch', 0.5, 1.3)));
    rows.push(el('div', { class: 'seg' }, el('button', { onclick: () => this.demo() }, T('Prova la voce', 'Try the voice'))));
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
    return { n, on: this.cfg.rec !== false, audio: !!this.audio, line: !this.audio ? 'nessun elemento audio' : !this.clips ? 'indice non caricato' : `${n} frammenti in ${lang}, ${this.cfg.rec !== false ? 'accesa' : 'spenta'}` };
  }
}
