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
  { id: 'tours', g: 'esplora', icon: 'route', hue: 215, needs: 'tours', title: S('Viaggi guidati', 'Guided journeys'), blurb: S('Rigel ti porta in giro e ti racconta quello che vedi.', 'Rigel shows you around and tells you about what you see.'), run: (a) => a.tours.openList() },
  { id: 'here', g: 'esplora', icon: 'pin', hue: 160, needs: 'here', isNew: true, title: S('Cielo da qui', 'Sky from here'), blurb: S('Alza il telefono e scopri che cosa c’è lassù, adesso o in un altro giorno.', 'Raise your phone and find out what is up there, now or on another day.'), run: (a) => a.here.open() },
  { id: 'altare', g: 'esplora', icon: 'altare', hue: 28, needs: 'altare', isNew: true, title: S('Monte d’Accoddi com’era', 'Monte d’Accoddi as it was'), blurb: S('Un altare di quasi cinquemila anni fa: puoi salirci, guardarci dentro e vedere il cielo di allora.', 'An altar almost five thousand years old: you can climb it, look inside and see the sky of that time.'), run: (a) => a.altare.apri() },
  { id: 'piega', g: 'esplora', icon: 'piega', hue: 44, needs: 'piega', isNew: true, title: S('La Via Lattea è storta', 'The Milky Way is warped'), blurb: S('Nei disegni è piatta. In realtà da una parte sale e dall’altra scende: vai a vederla di profilo.', 'In drawings it is flat. In truth one side rises and the other dips: go and see it from the side.'), run: (a) => a.ui.goEntity(a.catalog.get('piega')) },
  { id: 'calendar', g: 'esplora', icon: 'calendar', hue: 35, needs: 'calendar', isNew: true, title: S('Calendario del cielo', 'Sky calendar'), blurb: S('Le prossime eclissi, le fasi della Luna, le stagioni. Ne tocchi una e ci voli.', 'The next eclipses, the phases of the Moon, the seasons. Tap one and you fly there.'), run: (a) => a.calendar.open() },
  { id: 'names', g: 'esplora', icon: 'book', hue: 285, needs: 'names', isNew: true, title: S('Atlante dei nomi', 'Atlas of names'), blurb: S('Da che lingua arrivano i nomi delle stelle, e che cosa volevano dire.', 'Which language the names of the stars come from, and what they meant.'), run: (a) => a.names.open() },
  { id: 'sunlife', g: 'esplora', icon: 'sun', hue: 45, needs: 'sunlife', isNew: true, title: S('Il Sole nel tempo', 'The Sun through time'), blurb: S('Com’era, com’è e come finirà. Lo fai invecchiare tu, con il dito.', 'How it was, how it is and how it will end. You make it grow old, with your finger.'), run: (a) => a.sunlife.open('sun') },
  { id: 'origin', g: 'esplora', icon: 'seed', hue: 18, needs: 'sunlife', isNew: true, title: S('Origine', 'Origin'), blurb: S('Una nube di polvere che diventa Sole e pianeti, e lo scontro da cui è nata la Luna.', 'A cloud of dust that becomes Sun and planets, and the collision the Moon was born from.'), run: (a) => a.sunlife.open('origin') },
  { id: 'buchi', g: 'estremi', icon: 'buco', hue: 26, needs: 'buchi', isNew: true, title: S('Buchi neri', 'Black holes'), blurb: S('Vai a vederne uno da vicino: la luce gli gira intorno e il cielo si piega.', 'Go and see one up close: light circles it and the sky bends.'), run: (a) => scegliBuco(a) },
  { id: 'bianco', g: 'estremi', icon: 'bianco', hue: 340, needs: 'inizio', isNew: true, title: S('Buchi bianchi', 'White holes'), blurb: S('E se quello che cade in un buco nero uscisse da un’altra parte? Ci cadi dentro e vai a vedere.', 'What if what falls into a black hole came out somewhere else? You fall in and go and see.'), run: (a) => a.inizio.apri('bianco', true) },
  { id: 'neutroni', g: 'estremi', icon: 'neutroni', hue: 214, needs: 'neutroni', isNew: true, title: S('Stelle di neutroni', 'Neutron stars'), blurb: S('Pesano più del Sole e sono larghe quanto una città. Qui ci giri intorno.', 'They weigh more than the Sun and are as wide as a city. Here you can circle one.'), run: (a) => scegliStella(a) },
  { id: 'supernove', g: 'estremi', icon: 'nova', hue: 16, needs: 'supernova', isNew: true, title: S('Supernove', 'Supernovae'), blurb: S('Una stella che esplode, giorno per giorno, dal 1987 a oggi. Il tempo lo fai scorrere tu.', 'A star exploding, day by day, from 1987 to today. You are the one who makes time run.'), run: (a) => scegliSupernova(a) },
  { id: 'quasar', g: 'estremi', icon: 'quasar', hue: 250, needs: 'quasar', isNew: true, title: S('Quasar', 'Quasars'), blurb: S('Un buco nero che mangia così tanto da brillare più di una galassia intera.', 'A black hole that eats so much it outshines a whole galaxy.'), run: (a) => scegliQuasar(a) },
  { id: 'inizio', g: 'estremi', icon: 'inizio', hue: 268, needs: 'inizio', isNew: true, title: S('Come è nato l’universo?', 'How was the universe born?'), blurb: S('Il Big Bang come in un film, e altre quindici idee su come può essere andata.', 'The Big Bang as if in a film, and fifteen other ideas of how it may have gone.'), run: (a) => a.inizio.apri() },
  { id: 'lab', g: 'crea', icon: 'orbit', hue: 190, needs: 'lab', isNew: true, title: S('Laboratorio delle orbite', 'Orbit lab'), blurb: S('Sposta un pianeta e ascolta come cambia la musica.', 'Move a planet and hear how the music changes.'), run: (a) => a.lab.open() },
  { id: 'editor', g: 'crea', icon: 'edit', hue: 330, needs: 'editor', isNew: true, title: S('Costruisci un viaggio', 'Build a journey'), blurb: S('Scegli dove andare, scrivi due righe per ogni tappa e mandalo a chi vuoi.', 'Choose where to go, write a couple of lines for each stop and send it to anyone you like.'), run: (a) => a.editor.open() },
  { id: 'studio', g: 'crea', icon: 'camera', hue: 6, needs: 'studio', title: S('Foto e video', 'Photo and video'), blurb: S('Foto e video di quello che stai guardando, con la musica, da condividere.', 'Photos and videos of what you are looking at, with the music, to share.'), run: (a) => a.studio.start() },
  { id: 'share', g: 'crea', icon: 'share', hue: 150, needs: 'share', isNew: true, title: S('Condividi', 'Share'), blurb: S('Manda a qualcuno il punto di cielo che stai guardando, oppure l’app.', 'Send someone the piece of sky you are looking at, or the app.'), run: (a) => a.share.share() },
  { id: 'calm', g: 'lasciati', icon: 'wave', hue: 238, needs: 'calm', isNew: true, title: S('Contemplazione', 'Contemplation'), blurb: S('Appoggia il telefono e lascia fare: si vola piano, con la musica e la voce di Rigel.', 'Put the phone down and let go: a slow flight, with the music and Rigel’s voice.'), run: (a) => a.calm.start() },
  { id: 'rigel', g: 'lasciati', icon: 'sparkle', hue: 205, needs: 'ask', isNew: true, title: S('Chiedi a Rigel', 'Ask Rigel'), blurb: S('Fai una domanda, scritta o a voce. Rigel ti risponde con quello che c’è nelle schede.', 'Ask a question, typed or spoken. Rigel answers with what is in the cards.'), run: (a) => a.ask.open() },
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
    const a = this.app; if (!a.ready || !a.ui || (a.inizio && a.inizio._apro)) return;
    if (a.daLink && (a.daLink === true || !a.ui.sel || a.ui.sel.id === a.daLink)) return;      // arrivati da un link: prima si guarda quello che il link ha mostrato, senza niente davanti; la guida viene quando si va altrove, o dopo un minuto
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
