// Link condivisibili: la vista (corpo, distanza, angoli, ed eventualmente la data) sta nell'indirizzo dopo il «#»; chi apre il link arriva lì.
// Niente va a un server: il frammento dopo il «#» non viene nemmeno inviato.
import { el, jdFromMs } from './util.js';
import { ICONS } from './icons.js';
import { tr, getLang } from './i18n.js';
import { pill } from './kit.js';

const S = (it, en) => ({ it, en });
const sig = (x, n) => +x.toPrecision(n);
// distanze enormi in forma breve: 8.2e8 invece di 820000000
const short = (x) => { const e = Math.floor(Math.log10(x)); return e < 6 ? String(sig(x, 4)) : `${+(x / Math.pow(10, e)).toPrecision(4)}e${e}`; };

export class Share {
  constructor(app) {
    this.app = app;
    window.addEventListener('hashchange', () => { const st = this.parse(location.hash); if (st) { this.apply(st); this._clearHash(); } });
  }

  // lo stato corrente della vista; se la camera sta volando conta la destinazione
  state({ withTime } = {}) {
    const app = this.app, nav = app.nav, fl = nav.flight, tgt = fl ? fl.target : nav.target;
    if (!tgt || !tgt.id || tgt.id === 'intro-focus') return null;
    const st = { id: tgt.id, dist: sig(fl ? fl.d1 : nav.dist, 4), yaw: +(fl ? fl.yaw1 : nav.yaw).toFixed(3), pitch: +(fl ? fl.pitch1 : nav.pitch).toFixed(3) };
    const live = app.playing && app.speed === 1 && Math.abs(app.jd - jdFromMs(Date.now())) < 90 / 86400;
    if (withTime === true || (withTime === undefined && !live)) st.jd = +app.jd.toFixed(5);
    if (app.layers.constellations) st.con = 1;
    if (app.ui && app.ui.s.scaleTrue) st.tru = 1;
    if (nav.tavola) st.tav = 1;
    return st;
  }
  link(st) {
    st = st || this.state(); if (!st) return location.href.split('#')[0];
    let h = `#v=${encodeURIComponent(st.id)}~${short(st.dist)}~${st.yaw}~${st.pitch}`;
    if (st.jd !== undefined) h += `~${st.jd}`;
    if (st.con) h += '&c=1'; if (st.tru) h += '&t=1'; if (st.tav) h += '&p=1';
    return location.origin + location.pathname + h;
  }
  // «#v=jupiter~8.2e8~0.5~0.2~2461000.5&c=1»  →  {id, dist, yaw, pitch, jd?, con?}
  parse(hash) {
    const m = /^#?v=([^&]+)((?:&[a-z]=[^&]*)*)$/.exec(hash || ''); if (!m) return null;
    const p = m[1].split('~'); if (p.length < 4) return null;
    let id; try { id = decodeURIComponent(p[0]); } catch (e) { return null; }
    const [dist, yaw, pitch] = [Number(p[1]), Number(p[2]), Number(p[3])];
    if (!id || !isFinite(dist) || dist <= 0 || !isFinite(yaw) || !isFinite(pitch)) return null;
    const st = { id, dist, yaw, pitch };
    if (p[4] !== undefined && isFinite(Number(p[4]))) st.jd = Number(p[4]);
    const q = new URLSearchParams(m[2].replace(/^&/, ''));
    if (q.get('c') === '1') st.con = 1; if (q.get('t') === '1') st.tru = 1; if (q.get('p') === '1') st.tav = 1;
    return st;
  }
  hasLink() { return !!this.parse(location.hash); }
  _clearHash() { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* niente */ } }

  // porta la camera dove dice il link; first = al primo avvio, parte dalla vista di partenza e vola
  apply(st, { first } = {}) {
    const app = this.app, t = app.find(st.id); if (!t) return false;
    if (app.sky && app.sky.active) app.sky.exit(true);
    if (app.tours && app.tours.active) app.tours.stop(true);
    if (st.jd !== undefined) { app.jd = st.jd; app.speed = 1; app.playing = true; }
    if (st.con !== undefined) app.layers.constellations = !!st.con;
    if (app.ui) {
      if (st.tru !== undefined) { app.ui.s.scaleTrue = !!st.tru; app.mixTarget = st.tru ? 1 : 0; }
      app.ui.updateFabs(); app.ui.updateTime(true); app.ui.select(t);
    }
    if (st.tav !== undefined) app.nav.tavola = !!st.tav;
    app.fly(t, { dist: st.dist, yaw: st.yaw, pitch: st.pitch, duration: first ? 3.4 : undefined });
    return true;
  }

  async share() {
    const app = this.app, st = this.state(); if (!st) { app.panels.toast(S('Niente da condividere qui.', 'Nothing to share here.')); return; }
    const o = app.world.get(st.id) || app.places.get(st.id) || (app.catalog && app.catalog.ensure(st.id));
    const name = o ? tr(o.name) : st.id;
    let withTime = st.jd !== undefined;
    const L = getLang();
    app.panels.open({
      id: 'share', title: S('Condividi questa vista', 'Share this view'), sub: S(`${name}`, `${name}`), icon: 'share', hue: 150,
      build: (box, p) => {
        const input = el('input', { class: 'kp-input', type: 'text', readonly: '', value: this.link(this.state({ withTime })), 'aria-label': 'link', onfocus: (e) => e.target.select() });
        const refresh = () => { input.value = this.link(this.state({ withTime })); };
        const tg = el('button', { class: 'tg', role: 'switch', 'aria-checked': String(withTime) }, el('span', {}, L === 'it' ? 'Includi la data e l’ora che vedi' : 'Include the date and time you see'), el('span', { class: 'sw' + (withTime ? ' on' : '') }));
        tg.onclick = () => { withTime = !withTime; tg.setAttribute('aria-checked', String(withTime)); tg.lastChild.classList.toggle('on', withTime); refresh(); };
        box.append(el('p', { class: 'kp-note' }, L === 'it' ? 'Chi apre il link arriva esattamente qui, con la stessa inquadratura. Non serve alcun account e nessun dato lascia il tuo telefono.' : 'Whoever opens the link arrives exactly here, with the same framing. No account needed and no data leaves your phone.'), input, tg);
        const row = el('div', { class: 'kp-row' });
        const copy = async () => {
          const url = input.value;
          try { await navigator.clipboard.writeText(url); app.panels.toast(S('Link copiato', 'Link copied')); }
          catch (e) { input.focus(); input.select(); try { document.execCommand('copy'); app.panels.toast(S('Link copiato', 'Link copied')); } catch (x) { app.panels.toast(S('Tieni premuto sul link per copiarlo', 'Long-press the link to copy it')); } }
        };
        if (navigator.share) row.append(pill(S('Invia…', 'Send…'), 'share', async () => { try { await navigator.share({ title: 'Kosmico', text: L === 'it' ? `${name} — guarda da qui, su Kosmico` : `${name} — see it from here, on Kosmico`, url: input.value }); } catch (e) { /* annullato */ } }, 'primary'));
        row.append(pill(S('Copia il link', 'Copy link'), 'copy', copy, navigator.share ? '' : 'primary'));
        box.append(row);
      },
    });
  }
}
