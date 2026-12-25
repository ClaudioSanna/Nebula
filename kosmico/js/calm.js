// Contemplazione: Kosmico che si guarda da solo. Lo schermo resta acceso, la camera vola piano da un luogo all'altro, la musica armonica va avanti
// e Rigel dice poche parole a ogni tappa. Un tocco mostra i comandi; la X (o «indietro» di Android) esce. Dopo il primo giro le parole tacciono:
// restano il volo, i nomi e i suoni.
import { el, jdFromMs, vnorm, vsub, clamp } from './util.js';
import { ICONS } from './icons.js';
import { getLang, onLang, tr } from './i18n.js';
import { awake } from './kit.js';
import { parts } from './rigel.js';
import { rigelAvatar } from './hub.js';

const S = (it, en) => ({ it, en });
const T = (it, en) => (getLang() === 'it' ? it : en);
const KEY = 'kosmico.calm';
const SOLAR = new Set(['planet', 'moon', 'dwarf', 'comet', 'probe']);        // corpi che hanno un lato illuminato dal Sole: la camera si mette da quella parte

// le tappe: dove andare, a che distanza (k × la distanza di inquadratura di quel corpo), la velocità del tempo se serve e le parole di Rigel
export const SCENES = [
  { to: 'earth', k: 1.7, it: 'Siamo qui. Un granello azzurro, appeso a un raggio di Sole. Prenditi un respiro: non c’è fretta.', en: 'We are here. A blue grain hanging from a ray of sunlight. Take a breath: there is no hurry.' },
  { to: 'moon', k: 1.5, it: 'La Luna si allontana di quasi quattro centimetri l’anno: una partenza lentissima, cominciata quattro miliardi e mezzo di anni fa.', en: 'The Moon drifts away by almost four centimetres a year: a very slow departure, under way for four and a half billion years.' },
  { to: 'sun', k: 1.6, it: 'La luce che ti scalda è partita dal Sole otto minuti fa. Prima, per migliaia di anni, ha cercato la strada per uscire dal cuore della stella.', en: 'The light warming you left the Sun eight minutes ago. Before that, for thousands of years, it was finding its way out of the heart of the star.' },
  { to: 'jupiter', k: 1.5, speed: 43200, it: 'Giove è tanto grande da contenere tutti gli altri pianeti. Le sue lune Io, Europa e Ganimede girano in rapporto uno, due, quattro: tre note, a un’ottava l’una dall’altra.', en: 'Jupiter is big enough to hold all the other planets. Its moons Io, Europa and Ganymede orbit in a ratio of one, two, four: three notes, an octave apart.' },
  { to: 'saturn', k: 1.5, it: 'Gli anelli di Saturno si estendono per centinaia di migliaia di chilometri, ma in certi punti sono spessi appena una decina di metri. Immensi, e sottilissimi.', en: 'Saturn’s rings stretch for hundreds of thousands of kilometres, yet in places they are barely ten metres thick. Immense, and impossibly thin.' },
  { to: 'neptune', k: 1.5, it: 'Nettuno, l’ultimo pianeta. Scoperto nel 1846, ha compiuto il suo primo giro intero attorno al Sole solo nel 2011.', en: 'Neptune, the last planet. Discovered in 1846, it only completed its first full circle around the Sun in 2011.' },
  { to: 'voyager1', k: 2, it: 'Voyager 1 è la cosa costruita da mani umane che è arrivata più lontano. Viaggia nel buio fra le stelle, e porta con sé un disco con i suoni della Terra.', en: 'Voyager 1 is the farthest thing ever made by human hands. It travels through the dark between the stars, carrying a record of the sounds of Earth.' },
  { to: 's:65258', k: 1.2, it: 'Alfa Centauri, a 4,4 anni luce: il sistema stellare più vicino. La luce impiega più di quattro anni ad arrivarci, e in mezzo c’è quasi solo vuoto.', en: 'Alpha Centauri, 4.4 light-years away: the nearest star system. Light takes more than four years to get there, and in between there is almost nothing.' },
  { to: 's:22576', k: 1.4, con: true, it: 'Rigel viene dall’arabo «rijl», il piede: è il piede sinistro del Cacciatore. Una supergigante azzurra, decine di migliaia di volte più luminosa del Sole.', en: 'Rigel comes from the Arabic “rijl”, the foot: the left foot of the Hunter. A blue supergiant, tens of thousands of times brighter than the Sun.' },
  { to: 's:25821', k: 1.6, con: true, it: 'Betelgeuse è così grande che, al posto del Sole, arriverebbe oltre l’orbita di Marte. Un giorno esploderà: per qualche mese brillerà come la Luna piena.', en: 'Betelgeuse is so big that, in the Sun’s place, it would reach beyond the orbit of Mars. One day it will explode: for a few months it will shine like the full Moon.' },
  { to: 'm42', k: 1, it: 'Nella Nebulosa di Orione, proprio adesso, nascono stelle nuove. Il calcio delle tue ossa, il ferro del tuo sangue: li hanno forgiati stelle di molto tempo fa, poi disperse.', en: 'In the Orion Nebula, right now, new stars are being born. The calcium in your bones and the iron in your blood were forged by stars long ago, then scattered.' },
  { to: 'm45', k: 1, it: 'Le Pleiadi, le «sette sorelle» che si vedono a occhio nudo: in realtà sono più di mille stelle, nate insieme cento milioni di anni fa. Il nome forse viene dal greco «plein», navigare: il loro sorgere annunciava la stagione per salpare.', en: 'The Pleiades, the “seven sisters” visible to the naked eye: really over a thousand stars, born together a hundred million years ago. The name may come from the Greek “plein”, to sail: their rising marked the sailing season.' },
  { to: 'm1', k: 1, it: 'La Nebulosa del Granchio è ciò che resta di una stella esplosa: la sua luce arrivò sulla Terra nel 1054, e per settimane si vide anche di giorno.', en: 'The Crab Nebula is what is left of an exploded star: its light reached Earth in 1054, and for weeks it could be seen even in daylight.' },
  { to: 'milkyway', k: 1, pitch: 1.15, it: 'La nostra galassia vista dall’alto: centinaia di miliardi di stelle. «Galassia» viene dal greco gála, latte. Il Sole le gira intorno in circa duecentotrenta milioni di anni.', en: 'Our galaxy seen from above: hundreds of billions of stars. “Galaxy” comes from the Greek gála, milk. The Sun circles it in about two hundred and thirty million years.' },
  { to: 'sgra', k: 1, it: 'Al centro, un buco nero di circa quattro milioni di soli. Le stelle gli girano attorno, come danzando intorno a un silenzio.', en: 'At the centre, a black hole of about four million Suns. Stars circle it, as if dancing around a silence.' },
  { to: 'm31', k: 1, it: 'Andromeda: la luce che vedi qui è partita due milioni e mezzo di anni fa. Ci viene incontro, e probabilmente fra qualche miliardo di anni le due galassie si fonderanno.', en: 'Andromeda: the light you see here left two and a half million years ago. It is coming towards us, and probably in a few billion years the two galaxies will merge.' },
  { to: 'earth', k: 3, it: 'Ora sai dove siamo. Siamo un modo in cui l’universo si guarda attorno.', en: 'Now you know where we are. We are one way the universe looks around.' },
];
export const BYE = S('Per ora è tutto. Il cielo resta qui: torna quando vuoi.', 'That is all for now. The sky stays here: come back whenever you like.');

export class Calm {
  constructor(app) {
    this.app = app; this.on = false; this.paused = false; this.i = 0; this.loop = 0; this.tok = 0; this.t0 = 0; this.pn = null;
    this.tArrive = 0; this.tNext = 0; this.ctlT = 0; this._capT = 0; this._cur = null; this.arrived = false; this._ending = false; this._saved = null;
    let c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* niente */ }
    this.cfg = Object.assign({ voice: true, music: true, minutes: 30 }, c);
    this._build();
    onLang(() => { if (this.on) { this._labels(); const c = this._cur; if (c && this.arrived) this._show(tr(c.ent.name), c.quiet ? '' : tr({ it: c.sc.it, en: c.sc.en })); } if (this.pn) { this._optBox && this._options(this._optBox); } });
    app.nav.on('interact', () => { if (this.on) this.touch(); });
    app.nav.on('flightend', () => { const f = this._arriveFn; if (this.on && f) f(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.on && this._muta && !this.paused) this._schedule(false); });       // si torna nell'app: Rigel ridice la tappa che aveva interrotto
  }
  get active() { return this.on; }
  _save() { try { localStorage.setItem(KEY, JSON.stringify(this.cfg)); } catch (e) { /* niente */ } }
  // musica e voce della contemplazione (la scelta si ricorda): i due tasti in alto e i comandi dell'audio passano da qui
  musica(v) { const s = this.app.sound; if (!s) return; s.enable(v); this.cfg.music = s.on; this._save(); this._labels(); }
  voce(v) {
    const c = this._cur; this.cfg.voice = !!v; this._save(); if (!v && this.app.rigel) this.app.rigel.stop();
    if (c && !c.quiet) { c.voice = this._voiceOn(); if (c.voice && this.arrived && !this.paused && !this._ending) this._schedule(false); }       // accesa a tappa cominciata: la racconta subito
    this._labels(); this.app.emit('audio');
  }
  _voiceOn() { const rg = this.app.rigel; return !!(this.cfg.voice && rg && rg.supported); }

  // ------------------------------------------------------------------------------------- struttura
  _build() {
    const btn = (k, icon, fn) => el('button', { class: 'calm-b' + (k === 'exit' ? ' calm-x' : ''), 'data-k': k, html: ICONS[icon], onclick: (e) => { e.stopPropagation(); fn(); this.touch(); } });
    const volumi = (k) => { const m = this.app.mixer; if (m && !m.aperto) m.apri(this.b[k]); };                 // insieme al tasto compaiono i volumi, e rientrano da soli
    this.b = {
      pause: btn('pause', 'pause', () => (this.paused ? this.resume() : this.pause())),
      next: btn('next', 'right', () => this.skip()),
      music: btn('music', 'note', () => { this.musica(!(this.app.sound && this.app.sound.on)); volumi('music'); }),
      voice: btn('voice', 'volume', () => { this.voce(!this.cfg.voice); volumi('voice'); }),
      exit: btn('exit', 'close', () => this.exit()),
    };
    this.nameEl = el('h2', { class: 'calm-n' }); this.textEl = el('p', { class: 'calm-t' });
    this.cap = el('div', { class: 'calm-cap out' }, rigelAvatar(30), this.nameEl, this.textEl);
    this.root = el('div', { id: 'calm', hidden: true }, el('div', { class: 'calm-top' }, ...Object.values(this.b)), this.cap);
    document.getElementById('app').append(this.root);
    document.addEventListener('keydown', (e) => { if (this.on && e.key === 'Escape' && !(this.app.mixer && this.app.mixer.aperto)) this.exit(); });
  }
  _labels() {
    const app = this.app, b = this.b, snd = app.sound, rg = app.rigel;
    b.pause.innerHTML = this.paused ? ICONS.play : ICONS.pause;
    b.pause.setAttribute('aria-label', this.paused ? T('Riprendi', 'Resume') : T('Pausa', 'Pause'));
    b.next.setAttribute('aria-label', T('Avanti', 'Next'));
    b.music.hidden = !snd; b.music.classList.toggle('off', !(snd && snd.on)); b.music.innerHTML = snd && snd.on ? ICONS.note : ICONS.noteOff; b.music.setAttribute('aria-label', T('Musica', 'Music'));
    b.voice.hidden = !(rg && rg.supported); b.voice.classList.toggle('off', !this.cfg.voice); b.voice.innerHTML = this.cfg.voice ? ICONS.volume : ICONS.soundOff; b.voice.setAttribute('aria-label', T('Voce', 'Voice'));
    b.exit.setAttribute('aria-label', T('Esci', 'Exit'));
  }

  // ------------------------------------------------------------------------------------- avvio: il pannello delle scelte
  start() {
    const app = this.app;
    if (this.on) return;
    if (app.paused) { app.panels.toast(T('Chiudi prima ciò che è aperto.', 'Close what is open first.')); return; }
    this.pn = app.panels.open({ id: 'calm', title: S('Contemplazione', 'Contemplation'), sub: S('Lascia che sia il cielo a muoversi', 'Let the sky do the moving'), icon: 'wave', hue: 238, cls: 'calm-p', onClose: () => { this.pn = null; this._optBox = null; }, build: (b) => this._options(b) });
  }
  _options(b) {
    this._optBox = b; b.innerHTML = '';
    const app = this.app, rg = app.rigel, snd = app.sound;
    const toggle = (label, on, fn) => el('button', { class: 'tg', role: 'switch', 'aria-checked': String(!!on), onclick: () => { fn(!on); this._options(b); } }, el('span', {}, label), el('span', { class: 'sw' + (on ? ' on' : '') }));
    const seg = (items, cur, fn) => { const d = el('div', { class: 'seg' }); for (const [k, l] of items) d.append(el('button', { class: String(k) === String(cur) ? 'on' : '', onclick: () => { fn(k); this._options(b); } }, l)); return d; };
    b.append(el('div', { class: 'calm-hero' }, rigelAvatar(54), el('p', {}, T('Kosmico vola da solo, piano, da un luogo all’altro: appoggia il telefono e guarda. Lo schermo resta acceso, la musica armonica accompagna il volo e Rigel dice poche parole a ogni tappa.', 'Kosmico flies by itself, slowly, from place to place: set the phone down and watch. The screen stays on, harmonic music goes with the flight and Rigel says a few words at every stop.'))));
    if (snd) b.append(toggle(T('Musica armonica', 'Harmonic music'), this.cfg.music, (v) => { this.cfg.music = v; this._save(); }));
    if (rg && rg.supported) b.append(toggle(T('Voce', 'Voice'), this.cfg.voice, (v) => { this.cfg.voice = v; this._save(); }));
    else b.append(el('p', { class: 'kp-note' }, T('La voce di Rigel parla solo italiano, per ora: restano i testi, da leggere.', 'Rigel’s voice speaks Italian only, for now: the texts remain, to read.')));
    b.append(el('h3', {}, T('Durata', 'Length')), seg([[10, T('10 min', '10 min')], [30, T('30 min', '30 min')], [0, T('Senza fine', 'No end')]], this.cfg.minutes, (k) => { this.cfg.minutes = +k; this._save(); }));
    b.append(el('button', { class: 'btn primary calm-go', html: ICONS.play + `<span>${T('Comincia', 'Begin')}</span>`, onclick: () => this._begin() }));
    b.append(el('p', { class: 'kp-note' }, T('Esplora pure con il dito: il volo continua. Un tocco sullo schermo mostra i comandi; la X in alto, o «indietro», esce e spegne la musica. Dopo il primo giro le parole tacciono e restano il volo e i suoni.', 'Feel free to explore with a finger: the flight goes on. A tap on the screen shows the controls; the X at the top, or “back”, exits and turns the music off. After the first round the words fall silent and only the flight and the sounds remain.')));
  }

  // ------------------------------------------------------------------------------------- il volo
  _begin() {
    const app = this.app; if (this.on) return;
    if (this.pn) this.pn.close();
    if (app.studio) app.studio.lascia();
    if (app.tours && app.tours.active) app.tours.stop(true);
    if (app.sky && app.sky.active) app.sky.exit(true);
    if (app.ui && app.ui.closeSheet) app.ui.closeSheet();
    if (app.rigel) { if (app.rigel.hideBubble) app.rigel.hideBubble(); app.rigel.stop(); }
    this._saved = { con: !!app.layers.constellations, labels: app.layers.labels };
    this._suono = app.sound ? app.sound.prestito() : null; if (this._suono) app.sound.enable(this.cfg.music);        // la musica comincia con il volo e finisce con lui
    app.layers.labels = false;                                // niente nomi sparsi: il nome del luogo lo scrive la didascalia
    if (app.ui && app.ui.clearSel) app.ui.clearSel();
    this.on = true; this.paused = false; this._ending = false; this.i = -1; this.loop = 0; this.t0 = Date.now(); this.tok++;
    document.body.classList.add('calm-on');
    this.root.hidden = false; void this.root.offsetWidth; this.root.classList.add('on');
    awake.hold('calm');
    app.panels.push('calm-run', () => this.exit());
    this._labels(); this.touch();
    this._pre = Promise.resolve(true);                          // niente saluto: la voce comincia dalla prima tappa
    this._next();
  }
  _next() {
    if (!this.on) return;
    const app = this.app;
    this.tok++; clearTimeout(this.tArrive); clearTimeout(this.tNext); this._arriveFn = null;
    if (this.paused) { this.paused = false; this._labels(); }
    if (this.i >= 0 && app.rigel) app.rigel.stop(true);
    if (this.cfg.minutes && Date.now() - this.t0 > this.cfg.minutes * 60000) { this._farewell(); return; }
    this.i++;
    if (this.i >= SCENES.length) { this.i = 0; this.loop++; }
    this._scene(this.i);
  }
  skip() { if (this.on && !this._ending) this._next(); }
  _scene(i) {
    const app = this.app, sc = SCENES[i], tk = this.tok, quiet = this.loop > 0, ent = app.find(sc.to);
    if (!ent) { this.tNext = setTimeout(() => { if (tk === this.tok) this._next(); }, 200); return; }
    this._cur = { sc, ent, quiet, tk, pre: i === 0 && this.loop === 0 ? this._pre : Promise.resolve(true), text: quiet ? '' : tr({ it: sc.it, en: sc.en }), voice: !quiet && this._voiceOn(), dwell: quiet ? 16000 : 0 };
    const c = this._cur; c.dwell = quiet ? 16000 : clamp(c.text.split(/\s+/).length * 420 + 9000, 15000, 40000);
    this.arrived = false; this._hideCap();
    app.layers.constellations = !!sc.con;
    app.speed = sc.speed ?? 1; app.playing = true;
    if (app.ui) app.ui.updateTime(true);
    app.orbitIds.clear(); if (ent.parent) app.orbitIds.add(ent.id);        // si vede l'orbita del corpo, ma senza anello né etichetta di selezione
    const dist = app.ui ? app.ui.cat.viewDistFor(ent) * (sc.k ?? 1) : undefined;
    let yaw = app.nav.yaw + (Math.random() - 0.5) * 1.2, pitch = 0.2 + Math.random() * 0.3;
    if (app.world && app.world.sun && SOLAR.has(ent.kind) && ent !== app.world.sun) {                       // dalla parte del Sole, di sbieco: il pianeta si vede illuminato
      const a = app.nav.anglesFor(vnorm(vsub(app.world.sun.dposFlat, ent.dposFlat || ent.dpos)), ent, dist);
      yaw = a.yaw + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.5); pitch = clamp(a.pitch + 0.15, 0.1, 0.6);
    }
    if (sc.pitch !== undefined) pitch = sc.pitch;
    app.nav.drift = (Math.random() < 0.5 ? -1 : 1) * 0.035;
    app.fly(ent, { dist, yaw, pitch, guida: true, rientra: true });
    const f = app.nav.flight; let dur = 2;
    if (f) { dur = clamp(f.duration * 1.7, 5, 16); f.duration = dur; }
    let done = false;
    const arrive = () => { if (done || tk !== this.tok || !this.on) return; done = true; this._arriveFn = null; clearTimeout(this.tArrive); this._arrive(); };
    this._arriveFn = arrive;
    const attendi = () => { if (done || tk !== this.tok || !this.on) return; if (document.hidden || (f && app.nav.flight === f)) this.tArrive = setTimeout(attendi, 400); else arrive(); };
    this.tArrive = setTimeout(attendi, dur * 1000 + 1500);        // se il volo è stato sostituito la tappa comincia lo stesso; con l'app in secondo piano si aspetta (prima Rigel si metteva a parlare dalla tasca)
  }
  _arrive() {
    const c = this._cur; if (!c) return;
    this.arrived = true;
    this._show(tr(c.ent.name), c.text);
    if (!this.paused) this._schedule(false);
  }
  // le parole: Rigel le legge, e quando ha finito si lascia un respiro e si riparte; senza voce si aspetta il tempo di leggere
  _schedule(resume) {
    const c = this._cur, app = this.app, tk = c.tk, rg = app.rigel, giro = this._giro = (this._giro || 0) + 1;
    clearTimeout(this.tNext); this._muta = false;
    const go = () => { if (tk !== this.tok || giro !== this._giro || !this.on || this.paused) return; if (app.nav.inMano || document.hidden) this.tNext = setTimeout(go, 300); else this._next(); };       // con il dito sullo schermo si resta: si riparte appena si alza
    if (c.voice && !resume) {
      const t1 = Date.now();
      c.pre.then(() => (tk === this.tok && this.on && !this.paused ? rg.say(parts(c.text), { id: 'calm', hl: this.textEl._rgHl }) : false)).then((ok) => {
        if (tk !== this.tok || giro !== this._giro || !this.on || this.paused) return;
        if (!ok && document.hidden) { this._muta = true; return; }                // si è usciti dall'app: la tappa aspetta
        this.tNext = setTimeout(go, ok ? 4200 : Math.max(2500, c.dwell - (Date.now() - t1)));
      });
    } else this.tNext = setTimeout(go, resume ? 5000 : c.dwell);
  }
  pause() {
    if (!this.on || this.paused) return;
    this.paused = true; clearTimeout(this.tNext); this.app.nav.drift = 0; this.app.nav.lascia();
    if (this.app.rigel) this.app.rigel.stop(true);
    this._labels();
  }
  resume() {
    if (!this.on || !this.paused) return;
    this.paused = false; this.app.nav.drift = (Math.random() < 0.5 ? -1 : 1) * 0.035; this._labels();
    if (this.arrived && !this._ending) this._schedule(true);
  }
  _farewell() {
    const app = this.app; this._ending = true; this.tok++; clearTimeout(this.tArrive); clearTimeout(this.tNext);
    const text = tr(BYE);
    this._show('Rigel', text);
    const done = () => { if (this.on) this.exit(); };
    if (this._voiceOn()) app.rigel.say(parts(text), { id: 'calm', hl: this.textEl._rgHl }).then(() => setTimeout(done, 1800));
    else setTimeout(done, 7000);
  }
  exit() {
    if (!this.on) return;
    const app = this.app; if (app.mixer) app.mixer.chiudi(); this.on = false; this._ending = false; this.tok++;
    clearTimeout(this.tArrive); clearTimeout(this.tNext); clearTimeout(this.ctlT); clearTimeout(this._capT); this._arriveFn = null;
    if (app.rigel) app.rigel.stop(); app.nav.lascia(true);
    if (this._suono) { this._suono(); this._suono = null; }
    awake.release('calm');
    app.nav.drift = 0;
    document.body.classList.remove('calm-on');
    this.root.classList.remove('on', 'ctl'); setTimeout(() => { if (!this.on) this.root.hidden = true; }, 900);
    app.layers.constellations = this._saved ? this._saved.con : false;
    if (this._saved) app.layers.labels = this._saved.labels;
    app.orbitIds.clear();
    app.jd = jdFromMs(Date.now()); app.speed = 1; app.playing = true;
    if (app.ui) { app.ui.updateTime(true); app.ui.updateFabs(); }
    app.panels.pop('calm-run');
  }

  // ------------------------------------------------------------------------------------- didascalia e comandi
  _hideCap() { this.cap.classList.add('out'); }
  _show(name, text) {
    clearTimeout(this._capT);
    this.nameEl.textContent = name;
    if (text) this.app.rigel.decorate(this.textEl, text, 'calm'); else this.textEl.textContent = '';
    this.textEl.hidden = !text;
    this._capT = setTimeout(() => this.cap.classList.remove('out'), 60);
  }
  touch() {
    if (!this.on) return;
    this.root.classList.add('ctl'); clearTimeout(this.ctlT);
    this.ctlT = setTimeout(() => { if (this.app.mixer && this.app.mixer.aperto) this.touch(); else this.root.classList.remove('ctl'); }, 4500);
  }
  // durante la contemplazione i tocchi sullo schermo non scelgono nulla: mostrano solo i comandi
  swallow() { if (!this.on) return false; this.touch(); return true; }
}
