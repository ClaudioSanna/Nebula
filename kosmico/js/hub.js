// «Scopri»: la porta d'ingresso di tutto ciò che Kosmico sa fare, e la guida del primo avvio (le «etichette» che mostrano dove toccare).
import { el } from './util.js';
import { ICONS } from './icons.js';
import { tr, getLang, onLang } from './i18n.js';
import { pill } from './kit.js';
import { scegliBuco } from './anatomia.js';
import { scegliStella, scegliSupernova, scegliQuasar } from './estremi.js';

const S = (it, en) => ({ it, en });
// gruppi e voci: `needs` è il modulo che deve esistere (app[needs]) perché la voce compaia
const GROUPS = [
  { id: 'esplora', name: S('Esplora', 'Explore') },
  { id: 'estremi', name: S('Gli estremi dell’universo', 'The extremes of the universe') },
  { id: 'crea', name: S('Crea', 'Create') },
  { id: 'lasciati', name: S('Lasciati portare', 'Drift') },
];
const ITEMS = [
  { id: 'tours', g: 'esplora', icon: 'route', hue: 215, needs: 'tours', title: S('Viaggi guidati', 'Guided journeys'), blurb: S('Percorsi dal Sistema Solare alla galassia, raccontati da Rigel.', 'Journeys from the Solar System to the galaxy, told by Rigel.'), run: (a) => a.tours.openList() },
  { id: 'here', g: 'esplora', icon: 'pin', hue: 160, needs: 'here', isNew: true, title: S('Cielo da qui', 'Sky from here'), blurb: S('Il cielo sopra di te, adesso o in un’altra data. Con la bussola del telefono.', 'The sky above you, now or on another date. With your phone’s compass.'), run: (a) => a.here.open() },
  { id: 'altare', g: 'esplora', icon: 'altare', hue: 28, needs: 'altare', isNew: true, title: S('Monte d’Accoddi com’era', 'Monte d’Accoddi as it was'), blurb: S('L’altare di cinquemila anni fa: sali la rampa, guarda dentro, accendi le stelle di allora.', 'The altar of five thousand years ago: climb the ramp, look inside, light the stars of that time.'), run: (a) => a.altare.apri() },
  { id: 'calendar', g: 'esplora', icon: 'calendar', hue: 35, needs: 'calendar', isNew: true, title: S('Calendario del cielo', 'Sky calendar'), blurb: S('Eclissi, fasi lunari, opposizioni, stagioni: toccane una e ci voli.', 'Eclipses, moon phases, oppositions, seasons: tap one and fly there.'), run: (a) => a.calendar.open() },
  { id: 'names', g: 'esplora', icon: 'book', hue: 285, needs: 'names', isNew: true, title: S('Atlante dei nomi', 'Atlas of names'), blurb: S('Da quale lingua vengono i nomi delle stelle? Arabo, greco, latino…', 'Which language do star names come from? Arabic, Greek, Latin…'), run: (a) => a.names.open() },
  { id: 'sunlife', g: 'esplora', icon: 'sun', hue: 45, needs: 'sunlife', isNew: true, title: S('Il Sole nel tempo', 'The Sun through time'), blurb: S('Com’era, com’è, cosa diventerà: dodici miliardi di anni con un dito.', 'How it was, how it is, what it will become: twelve billion years with a finger.'), run: (a) => a.sunlife.open('sun') },
  { id: 'origin', g: 'esplora', icon: 'seed', hue: 18, needs: 'sunlife', isNew: true, title: S('Origine', 'Origin'), blurb: S('Dalla nube che collassa alla Luna nata da un impatto.', 'From the collapsing cloud to the Moon born from an impact.'), run: (a) => a.sunlife.open('origin') },
  { id: 'buchi', g: 'estremi', icon: 'buco', hue: 26, needs: 'buchi', isNew: true, title: S('Buchi neri', 'Black holes'), blurb: S('L’ombra, il disco di luce che gira, il cielo che si piega: guardali da vicino.', 'The shadow, the spinning disc of light, the bending sky: see them up close.'), run: (a) => scegliBuco(a) },
  { id: 'neutroni', g: 'estremi', icon: 'neutroni', hue: 214, needs: 'neutroni', isNew: true, title: S('Stelle di neutroni', 'Neutron stars'), blurb: S('Un Sole intero largo quanto una città: i fari, il campo, la luce che gira dietro.', 'A whole Sun as wide as a city: the beacons, the field, the light that bends round.'), run: (a) => scegliStella(a) },
  { id: 'supernove', g: 'estremi', icon: 'nova', hue: 16, needs: 'supernova', isNew: true, title: S('Supernove', 'Supernovae'), blurb: S('La morte di una stella giorno per giorno, dal 1987 a oggi. Con un dito.', 'The death of a star day by day, from 1987 to today. With a finger.'), run: (a) => scegliSupernova(a) },
  { id: 'quasar', g: 'estremi', icon: 'quasar', hue: 250, needs: 'quasar', isNew: true, title: S('Quasar', 'Quasars'), blurb: S('Il motore più luminoso che esista: polvere, nubi, due getti e un buco nero.', 'The brightest engine there is: dust, clouds, two jets and a black hole.'), run: (a) => scegliQuasar(a) },
  { id: 'inizio', g: 'estremi', icon: 'inizio', hue: 268, needs: 'inizio', isNew: true, title: S('Come è nato l’universo?', 'How was the universe born?'), blurb: S('Il film del Big Bang e altre quattordici teorie: rimbalzi, cicli, universi eterni.', 'The film of the Big Bang and fourteen more theories: bounces, cycles, eternal universes.'), run: (a) => a.inizio.apri() },
  { id: 'lab', g: 'crea', icon: 'orbit', hue: 190, needs: 'lab', isNew: true, title: S('Laboratorio delle orbite', 'Orbit lab'), blurb: S('Sposta un pianeta e ascolta come cambia la musica.', 'Move a planet and hear how the music changes.'), run: (a) => a.lab.open() },
  { id: 'editor', g: 'crea', icon: 'edit', hue: 330, needs: 'editor', isNew: true, title: S('Costruisci un viaggio', 'Build a journey'), blurb: S('Scegli le tappe, scrivi le didascalie, mandalo a un amico.', 'Pick the stops, write the captions, send it to a friend.'), run: (a) => a.editor.open() },
  { id: 'studio', g: 'crea', icon: 'camera', hue: 6, needs: 'studio', title: S('Foto e video', 'Photo and video'), blurb: S('Immagini per i social e video con la musica dell’universo.', 'Social images and videos with the music of the universe.'), run: (a) => a.studio.start() },
  { id: 'share', g: 'crea', icon: 'share', hue: 150, needs: 'share', isNew: true, title: S('Condividi', 'Share'), blurb: S('Un link a questa vista del cielo, oppure all’app stessa.', 'A link to this view of the sky, or to the app itself.'), run: (a) => a.share.share() },
  { id: 'calm', g: 'lasciati', icon: 'wave', hue: 238, needs: 'calm', isNew: true, title: S('Contemplazione', 'Contemplation'), blurb: S('Schermo acceso, volo lento, musica armonica e una voce calma.', 'Screen on, slow flight, harmonic music and a calm voice.'), run: (a) => a.calm.start() },
  { id: 'rigel', g: 'lasciati', icon: 'sparkle', hue: 205, needs: 'ask', isNew: true, title: S('Chiedi a Rigel', 'Ask Rigel'), blurb: S('Una domanda, scritta o a voce: Rigel risponde con le schede.', 'A question, typed or spoken: Rigel answers from the cards.'), run: (a) => a.ask.open() },
];

const SAYS = [
  S('Ciao, sono Rigel: la stella azzurra nel piede di Orione. La luce con cui mi vedi è partita nel XII secolo. Dove andiamo?', 'Hi, I am Rigel: the blue star in Orion’s foot. The light you see me by left in the twelfth century. Where shall we go?'),
  S('Bentornato. Il cielo non ha fretta: da dove vuoi cominciare?', 'Welcome back. The sky is in no hurry: where would you like to start?'),
  S('Tutto quello che vedi qui sopra è vero: posizioni, distanze, tempi. Scegli una porta.', 'Everything you see up there is real: positions, distances, times. Choose a door.'),
];

// la stella-guida: un cerchio azzurro che pulsa (e pulsa più in fretta quando parla)
export const rigelAvatar = (size = 56) => el('span', { class: 'rigel-av', style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' });

export class Hub {
  constructor(app) {
    this.app = app; this.panel = null;
    onLang(() => { if (this.panel) { const p = this.panel; this.panel = null; p.close(); this.open(); } });
  }
  items() { return ITEMS.filter((i) => !i.needs || this.app[i.needs]); }

  open() {
    const app = this.app, L = getLang();
    try { localStorage.setItem('kosmico.hubSeen', '1'); } catch (e) { /* niente */ }
    document.getElementById('btn-hub')?.classList.add('seen');
    this.panel = app.panels.open({
      id: 'hub', title: S('Scopri', 'Discover'), sub: S('Tutto quello che puoi fare con Kosmico.', 'Everything you can do with Kosmico.'), icon: 'sparkle', hue: 215, cls: 'hub',
      onClose: () => { this.panel = null; },
      build: (box, p) => {
        const say = SAYS[(new Date().getDate() + (this._n = (this._n || 0) + 1)) % SAYS.length];
        const hero = el('div', { class: 'hub-hero' }, rigelAvatar(58), el('p', { class: 'hub-say' }, tr(say)));
        box.append(hero);
        const pills = el('div', { class: 'hub-pills' });
        pills.append(pill(S('Sorprendimi', 'Surprise me'), 'sparkle', () => { p.close(); this.surprise(); }, 'primary'));
        if (app.here) pills.append(pill(S('Stasera nel cielo', 'Tonight’s sky'), 'moon', () => { p.close(); (app.calendar || app.here).open(); }));
        pills.append(pill(S('Dove sono?', 'Where am I?'), 'compass', () => { p.close(); (app.rigel && app.rigel.tellHere) ? app.rigel.tellHere() : this._where(); }));
        box.append(pills);
        let k = 0;
        for (const g of GROUPS) {
          const its = this.items().filter((i) => i.g === g.id); if (!its.length) continue;
          box.append(el('h3', { class: 'hub-gt' }, tr(g.name)));
          const grid = el('div', { class: 'hub-grid' });
          for (const it of its) {
            const c = el('button', { class: 'hub-card', style: `--hue:${it.hue};--i:${k++}`, onclick: () => { p.close(); setTimeout(() => it.run(app), 60); } },
              el('span', { class: 'hc-i', html: ICONS[it.icon] || '' }),
              el('b', {}, tr(it.title) ), el('span', { class: 'bl' }, tr(it.blurb)));
            if (it.isNew && !this._seen(it.id)) c.append(el('i', { class: 'hc-new' }, L === 'it' ? 'nuovo' : 'new'));
            grid.append(c);
            this._markSeen(it.id);
          }
          box.append(grid);
        }
        const foot = el('div', { class: 'hub-foot' },
          el('button', { class: 'lnk', onclick: () => { p.close(); setTimeout(() => app.coach && app.coach.start(true), 80); } }, L === 'it' ? 'Rivedi la guida' : 'See the guide again'),
          app.diag ? el('button', { class: 'lnk', onclick: () => { p.close(); app.diag.open(); } }, L === 'it' ? 'Diagnostica' : 'Diagnostics') : '');
        box.append(foot);
      },
    });
  }
  _seen(id) { try { return !!(JSON.parse(localStorage.getItem('kosmico.hubNew') || '{}')[id]); } catch (e) { return false; } }
  _markSeen(id) { setTimeout(() => { try { const o = JSON.parse(localStorage.getItem('kosmico.hubNew') || '{}'); o[id] = 1; localStorage.setItem('kosmico.hubNew', JSON.stringify(o)); } catch (e) { /* niente */ } }, 4000); }

  // un posto notevole a caso: stelle, pianeti, nebulose
  surprise() {
    const app = this.app, cat = app.catalog, cur = app.ui && app.ui.sel ? app.ui.sel.id : null;
    const pool = cat.list.filter((e) => e.imp <= 3.2 && e.kind !== 'constellation' && e.kind !== 'place' && e.id !== cur);
    if (!pool.length) return;
    const e = pool[Math.floor(Math.random() * pool.length)];
    app.ui.goEntity(e);
    app.panels.toast({ it: 'Ti porto da: ' + tr(e.name), en: 'Taking you to: ' + tr(e.name) });
  }
  _where() {
    const app = this.app, ui = app.ui, o = ui.sel || app.nav.target; if (!o) return;
    ui.select(o); ui.openSheet();
  }
}

// ----------------------------------------------------------------------------------------------- primo avvio guidato
const STEPS = [
  { sel: '#c', pos: 'center', title: S('Muoviti nello spazio', 'Move through space'), text: S('Trascina per girarti, pizzica per avvicinarti o allontanarti. Tocca due volte un astro per volarci.', 'Drag to look around, pinch to zoom in or out. Double-tap a body to fly to it.') },
  { sel: '#btn-search', title: S('Cerca', 'Search'), text: S('Un pianeta, una stella, una nebulosa: scrivi il nome e ci vai.', 'A planet, a star, a nebula: type the name and go.') },
  { sel: '#btn-hub', title: S('Scopri', 'Discover'), text: S('Qui c’è tutto il resto: viaggi, cielo da qui, calendario, atlante dei nomi, laboratorio, video…', 'Everything else is here: journeys, sky from here, calendar, atlas of names, lab, video…') },
  { sel: '#lato-bottoni', title: S('Solo il cielo', 'Just the sky'), text: S('Le due freccette ai lati fanno rientrare la scala e i bottoni, e li riportano fuori quando vuoi.', 'The two small arrows at the sides tuck the scale and the buttons away, and bring them back whenever you like.') },
  { sel: '#audio-tab', title: S('Musica e voce', 'Music and voice'), text: S('Ogni orbita ha la sua nota. Da questa linguetta accendi la musica e la voce di Rigel, e ne regoli il volume.', 'Every orbit has its own note. From this tab you turn on the music and Rigel’s voice, and set their volume.') },
  { sel: '#timebar', title: S('Il tempo', 'Time'), text: S('Tocca la data per viaggiare nel passato o nel futuro; «tempo reale» cambia la velocità.', 'Tap the date to travel to the past or future; “real time” changes the speed.') },
];
export class Coach {
  constructor(app) {
    this.app = app; this.i = -1; this.root = null;
    this._wait = setInterval(() => this._maybe(), 1500);
  }
  _maybe() {
    const a = this.app; if (!a.ready || !a.ui) return;
    let done = false; try { done = localStorage.getItem('kosmico.coach') === '1'; } catch (e) { /* niente */ }
    if (done) { clearInterval(this._wait); return; }
    if ((a.intro && a.intro.active) || a.panels.any || (a.ui.sheetState !== 'closed') || (a.tours && a.tours.active) || (a.sky && a.sky.active)) return;
    if (new URLSearchParams(location.search).has('nocoach')) { clearInterval(this._wait); return; }
    clearInterval(this._wait); this.start();
  }
  start(again) {
    this.stop(true); this.i = 0; this.again = !!again; this.app.ui.lati.mostra(true);
    this.root = el('div', { class: 'coach' }, el('div', { class: 'co-ring' }), el('div', { class: 'co-card' }));
    document.getElementById('app').append(this.root);
    this.root.addEventListener('pointerdown', (e) => { if (e.target === this.root) this.next(); });
    this._show();
    this._rs = () => this._show(); window.addEventListener('resize', this._rs);
  }
  _show() {
    const s = STEPS[this.i]; if (!s || !this.root) return;
    const L = getLang(), n = STEPS.length;
    let t = document.querySelector(s.sel), r = t ? t.getBoundingClientRect() : null;
    if (!r || !r.width || t.hidden) { if (this.i < n - 1) { this.i++; return this._show(); } return this.stop(); }
    const ring = this.root.firstChild, card = this.root.lastChild, W = window.innerWidth, H = window.innerHeight;
    if (s.pos === 'center') { ring.style.cssText = 'opacity:0'; } else {
      const pad = 8; ring.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;opacity:1`;
    }
    card.innerHTML = '';
    card.append(el('div', { class: 'co-n' }, `${this.i + 1} / ${n}`), el('h3', {}, tr(s.title)), el('p', {}, tr(s.text)),
      el('div', { class: 'co-b' }, el('button', { class: 'lnk', onclick: () => this.stop() }, L === 'it' ? 'Salta' : 'Skip'), el('button', { class: 'btn primary', onclick: () => this.next() }, this.i === n - 1 ? (L === 'it' ? 'Fatto' : 'Done') : (L === 'it' ? 'Avanti' : 'Next'))));
    // la scheda sta dalla parte dello schermo dove l'elemento non c'è
    const below = s.pos === 'center' ? true : (r.top + r.height / 2) < H / 2;
    card.style.cssText = below ? `top:${s.pos === 'center' ? H * 0.34 : Math.min(H - 220, r.bottom + 22)}px;bottom:auto` : `bottom:${Math.max(16, H - r.top + 22)}px;top:auto`;
  }
  next() { if (this.i >= STEPS.length - 1) return this.stop(); this.i++; this._show(); }
  stop(silent) {
    if (this.root) { this.root.remove(); this.root = null; window.removeEventListener('resize', this._rs); this.app.ui.lati.mostra(false); }
    if (!silent) { try { localStorage.setItem('kosmico.coach', '1'); } catch (e) { /* niente */ } }
    this.i = -1;
  }
}
