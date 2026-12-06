// Il cielo da un altro mondo: la camera si posa sulla superficie di un corpo solido e guarda in su. L'orizzonte è una ricostruzione semplificata (niente atmosfera).
import { el } from './util.js';
import { getLang, onLang } from './i18n.js';
import { ICONS } from './icons.js';

const GAS = new Set(['jupiter', 'saturn', 'uranus', 'neptune']);
// [latitudine, longitudine est, luogo italiano, luogo inglese]
const SITES = {
  earth: [40.79, 8.45, 'Monte d’Accoddi', 'Monte d’Accoddi'], moon: [0, 0, 'Faccia visibile, al centro', 'Near side, centre'], mars: [18.4, 77.5, 'Cratere Jezero', 'Jezero crater'],
  titan: [-10.6, 192.3, 'Sito di Huygens', 'Huygens site'], europa: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'], io: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'],
  ganymede: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'], callisto: [0, 0, 'Il lato verso Giove', 'The side facing Jupiter'], enceladus: [0, 0, 'Il lato verso Saturno', 'The side facing Saturn'],
  pluto: [0, 180, 'Il lato opposto a Caronte', 'The side away from Charon'], charon: [0, 0, 'Il lato verso Plutone', 'The side facing Pluto'], mercury: [0, 0, 'Sull’equatore', 'On the equator'], venus: [0, 0, 'Sull’equatore', 'On the equator'],
};
export const canSky = (o) => !!(o && o.R > 0 && o.rotM && ['planet', 'moon', 'dwarf'].includes(o.kind) && !GAS.has(o.id));

export class Sky {
  constructor(app) {
    this.app = app; this.obj = null;
    this.bar = el('div', { id: 'skybar', hidden: true });
    document.getElementById('app').append(this.bar);
    onLang(() => this._bar());
  }
  get active() { return !!this.obj; }
  enter(obj) {
    const app = this.app, nav = app.nav; if (!canSky(obj)) return;
    if (this.obj) this.exit(true);
    if (app.ui) { app.ui.closeSheet(); app.ui.clearSel(); }
    const s = SITES[obj.id] || [0, 0, 'Sull’equatore', 'On the equator'];
    this.obj = obj; this.site = s;
    this.saved = { mix: app.mixTarget, cons: app.layers.constellations };
    app.mixTarget = 1; app.layers.constellations = true;
    nav.flight = null; nav.target = obj; nav.sky = { lat: s[0], lon: s[1] }; nav.yaw = 0; nav.pitch = 0.3; nav.yawV = nav.pitchV = 0;
    document.getElementById('hud').classList.add('sky');
    this._bar();
  }
  exit(quiet) {
    const app = this.app, nav = app.nav, o = this.obj; if (!o) return;
    nav.sky = null; this.obj = null;
    app.mixTarget = this.saved.mix; app.layers.constellations = this.saved.cons;
    document.getElementById('hud').classList.remove('sky'); this.bar.hidden = true;
    if (!quiet) { nav.jumpTo(o, app.ui ? app.ui.cat.viewDistFor(o) : undefined, 0.6, 0.4); if (app.ui) { app.ui.updateFabs(); app._ui_sel && 0; } }
  }
  _bar() {
    const o = this.obj; if (!o) return;
    const L = getLang(), it = L === 'it', nm = o.name[L] || o.name.it || o.name;
    this.bar.innerHTML = '';
    this.bar.append(
      el('div', { class: 'tour-meta' }, (it ? 'Cielo da ' : 'Sky from ') + nm + ' · ' + (it ? this.site[2] : this.site[3])),
      el('p', { class: 'tour-txt' }, it ? 'Trascina per guardarti intorno; accelera il tempo per vedere ruotare il cielo. Orizzonte semplificato, senza atmosfera.' : 'Drag to look around; speed up time to watch the sky turn. Simplified horizon, no atmosphere.'),
      el('div', { class: 'tour-btns' }, el('button', { class: 'btn primary', onclick: () => this.exit() }, it ? 'Torna su' : 'Back up')));
    this.bar.hidden = false;
  }
}
