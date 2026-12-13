// La voce di Kosmico: legge, a mezza voce, dove siamo, le schede e i viaggi guidati. È solo una voce: non si presenta e non parla di sé.
// Usa la sintesi vocale del telefono (speechSynthesis): nessun file audio, nessun server. Le voci sono quelle che il telefono ha per la lingua
// (su Android: «Sintesi vocale»): se ce n'è una maschile e naturale la sceglie da sola; altrimenti si sceglie dall'elenco in Impostazioni.
// Calda e pacata: un filo più lenta, frasi intere, una pausa tra l'una e l'altra. Mentre parla, la musica si abbassa.
// La voce NON entra nei video dello Studio: il browser non permette di registrarla.
// Il lavoro sul testo e sulla scelta della voce è in voci.js (senza dipendenze, provato da tools/kosmico/prova-voce.mjs).
import { el, clamp, PC, C_KMS } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { fmtDist } from './util.js';
import { windName } from './sky.js';
import * as SE from './skyevents.js';
import { rigelAvatar } from './hub.js';
import { speakable as speakText, parts, gapAfter, voiceId, voiceLabel, voiceGender, sortVoices, pickVoice, describeVoice, summarizeVoices, migrateVoiceCfg } from './voci.js';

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
    if (this.synth) {
      this._loadVoices();
      try { this.synth.addEventListener('voiceschanged', () => this._loadVoices()); } catch (e) { this.synth.onvoiceschanged = () => this._loadVoices(); }
    }
    // se la pagina va in secondo piano, la voce tace
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    onLang(() => { this.stop(); if (this.bubbleEl) this.hideBubble(); });
  }
  get supported() { return !!this.synth; }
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
  // `input` è un testo o un elenco di frasi; ritorna una promessa: true se ha finito di parlare, false se è stata fermata
  say(input, o = {}) {
    if (!this.supported) return Promise.resolve(false);
    this.stop(true);
    const L = o.lang || getLang();
    const list = (Array.isArray(input) ? input : parts(input)).filter(Boolean);
    if (!list.length) return Promise.resolve(true);
    const token = ++this._tok;
    this._cur = { id: o.id || '', parts: list }; this._hl = o.hl || null;
    return new Promise((resolve) => {
      this._resolve = resolve;
      this._begin();
      let i = 0;
      const finish = (ok) => { if (token !== this._tok) return; this._end(); this._cur = null; if (this._hl) this._hl(-1); resolve(ok); };
      const next = () => {
        if (token !== this._tok) return;
        if (i >= list.length) { finish(true); return; }
        const idx = i++, txt = list[idx];
        if (o.onPart) o.onPart(idx); if (this._hl) this._hl(idx);
        let fired = false, dog = 0;
        const done = () => { if (fired || token !== this._tok) return; fired = true; clearTimeout(dog); setTimeout(next, idx === list.length - 1 ? 0 : gapAfter(txt)); };      // una pausa lunga a fine frase, breve dopo una virgola
        try {
          const u = new SpeechSynthesisUtterance(speakable(txt, L));
          const v = this.voiceFor(L); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = L === 'it' ? 'it-IT' : 'en-GB';
          u.rate = clamp(this.cfg.rate * (o.rate || 1), 0.5, 1.4); u.pitch = clamp(this.cfg.pitch, 0.3, 1.6); u.volume = 1;
          u.onend = done; u.onerror = done;
          dog = setTimeout(done, 5000 + txt.length * 150);                      // se il browser non avvisa la fine, si va avanti lo stesso
          this.synth.speak(u);
        } catch (e) { done(); }
      };
      setTimeout(next, 90);                                                     // dopo cancel() Chrome ha bisogno di un attimo
    });
  }
  stop(quiet) {
    if (!this.supported) return;
    this._tok++;
    try { this.synth.cancel(); } catch (e) { /* niente */ }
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
    for (const p of paras) { if (chars > 1300) break; nodes.push(p); chars += p.textContent.length; }
    const list = [], owner = [];
    nodes.forEach((n, ni) => { for (const x of parts(n.textContent)) { list.push(x); owner.push(ni); } });
    const mark = (idx) => { root.querySelectorAll('.rg-read').forEach((n) => n.classList.remove('rg-read')); if (idx >= 0 && nodes[owner[idx]]) nodes[owner[idx]].classList.add('rg-read'); };
    this.say(list, { id, hl: mark }).then((ok) => { if (!ok) mark(-1); });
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
  demo() { this.say(parts(T('La luce del Sole impiega otto minuti per arrivare fino a noi. Quella della stella più vicina, più di quattro anni.', 'Sunlight takes eight minutes to reach us. Light from the nearest star takes more than four years.')), { id: 'demo' }); }
  // che voce è in uso e, se non è quella che si vorrebbe (maschile, naturale), come averne una migliore: sul telefono, nelle impostazioni di Android
  _voiceNote(list) {
    const it = getLang() === 'it', s = summarizeVoices(list), cur = this.voiceFor();
    if (!list.length) return T('Il telefono non ha ancora una voce per questa lingua: in Android, Impostazioni → cerca «Sintesi vocale». La voce non si registra nei video.', 'Your phone has no voice for this language yet: in Android, Settings → search “Text-to-speech”. The voice is not recorded in videos.');
    const more = T('Per una voce maschile e più naturale: in Android, Impostazioni → cerca «Sintesi vocale» → come motore preferito scegli quello di Google, poi una voce italiana maschile.', 'For a more natural male voice: in Android, Settings → search “Text-to-speech” → pick Google’s engine as the preferred one, then a male voice for the language.');
    const male = cur && voiceGender(cur) === 'm';
    const advice = male ? T('Voce maschile in uso. Se non ti piace, provane un’altra dall’elenco.', 'Male voice in use. If you do not like it, try another from the list.')
      : s.hasMale ? T('Sul telefono c’è anche una voce maschile: scegli «Automatica» oppure una di quelle «maschile» dell’elenco.', 'Your phone also has a male voice: pick “Automatic” or one marked “male” in the list.')
        : s.allFemale ? T('Su questo telefono le voci per l’italiano sono tutte femminili. ', 'On this phone every voice for the language is female. ') + more
          : T('Il telefono non dice quali voci siano maschili o femminili: provale una per una. ', 'The phone does not say which voices are male or female: try them one by one. ') + more;
    return (cur ? T('In uso: ', 'In use: ') + voiceLabel(cur, it) + '. ' : '') + advice + T(' La voce non si registra nei video.', ' The voice is not recorded in videos.');
  }
  settingsGroup(h) {
    const it = getLang() === 'it', title = T('Voce', 'Voice');
    if (!this.supported) return h.grp(title, el('p', { class: 'set-note' }, T('Questo browser non ha la sintesi vocale: la voce non è disponibile. I testi restano tutti da leggere.', 'This browser has no speech synthesis: the voice is not available. All texts can still be read.')));
    const list = this.voicesFor(), note = el('p', { class: 'set-note' }, this._voiceNote(list));
    const dup = {}, seen = {}; for (const v of list) dup[v.name] = (dup[v.name] || 0) + 1;       // due voci con lo stesso nome si numerano
    const sel = el('select', { class: 'set-sel', 'aria-label': it ? 'Voce' : 'Voice', onchange: (e) => { this.set('name', e.target.value); note.textContent = this._voiceNote(list); this.demo(); } });      // scelta una voce, la si ascolta subito
    sel.append(el('option', { value: '' }, it ? 'Automatica (maschile, se c’è)' : 'Automatic (male, if there is one)'));
    for (const v of list) { const n = dup[v.name] > 1 ? (seen[v.name] = (seen[v.name] || 0) + 1) : 0; sel.append(el('option', { value: voiceId(v) }, voiceLabel(v, it, n))); }
    const mine = this.cfg.name && list.find((v) => voiceId(v) === this.cfg.name || v.name === this.cfg.name);
    sel.value = mine ? voiceId(mine) : '';
    const rng = (k, min, max) => el('input', { type: 'range', min, max, step: 0.02, value: this.cfg[k], 'aria-label': k, oninput: (e) => this.set(k, +e.target.value) });
    return h.grp(title,
      h.toggle(T('Racconta i viaggi a voce', 'Narrate journeys aloud'), !!this.cfg.auto, (v) => { this.setAuto(v); h.rebuild(); }),
      h.rowl(T('Voce', 'Voice'), sel), h.rowl(T('Velocità', 'Speed'), rng('rate', 0.6, 1.2)), h.rowl(T('Tono', 'Pitch'), rng('pitch', 0.5, 1.3)),
      el('div', { class: 'seg' }, el('button', { onclick: () => this.demo() }, T('Prova la voce', 'Try the voice'))),
      note);
  }
}
