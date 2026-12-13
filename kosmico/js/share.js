// Link condivisibili: la vista (corpo, distanza, angoli, ed eventualmente la data) sta nell'indirizzo dopo il «#»; chi apre il link arriva lì.
// Niente va a un server: il frammento dopo il «#» non viene nemmeno inviato.
// Il pannello del tasto Condividi offre anche il link a Kosmico stesso, per chi non l’ha mai aperta.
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

  // Il link a Kosmico stesso, senza alcuna vista: è quello da mandare a chi non l’ha mai aperta.
  appLink() { return location.origin + location.pathname.replace(/index\.html$/, ''); }

  // Copia negli appunti; se il browser non lo concede si prova il vecchio comando e, in ultimo, si chiede di tenere premuto sul campo.
  async _copy(input) {
    const toast = (it, en) => this.app.panels.toast(S(it, en));
    try { await navigator.clipboard.writeText(input.value); toast('Link copiato', 'Link copied'); }
    catch (e) {
      input.focus(); input.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* niente */ }
      if (ok) toast('Link copiato', 'Link copied'); else toast('Tieni premuto sul link per copiarlo', 'Long-press the link to copy it');
    }
  }

  // Il pannello del tasto Condividi. Due scelte: «Questa vista» (un link che porta un amico esattamente qui) e «L’app» (il link a Kosmico, per chi non l’ha ancora).
  // Se non c’è una vista da condividere (per esempio durante l’apertura) resta solo l’app.
  async share() {
    const app = this.app, L = getLang(), st = this.state();
    const o = st && (app.world.get(st.id) || app.places.get(st.id) || (app.catalog && app.catalog.ensure(st.id)));
    const name = st ? (o ? tr(o.name) : st.id) : '';
    let withTime = !!st && st.jd !== undefined, mode = st ? 'view' : 'app';
    const subOf = (m) => (m === 'view' ? S(name, name) : S('L’app Kosmico', 'The Kosmico app'));
    const field = (value) => el('input', { class: 'kp-input', type: 'text', readonly: '', value, 'aria-label': 'link', onfocus: (e) => e.target.select() });
    // «Invia…» apre il foglio di condivisione del telefono (se c’è); «Copia il link» funziona sempre
    const buttons = (input, payload) => {
      const row = el('div', { class: 'kp-row' });
      if (navigator.share) row.append(pill(S('Invia…', 'Send…'), 'share', async () => { try { await navigator.share(payload(input.value)); } catch (e) { /* annullato */ } }, 'primary'));
      row.append(pill(S('Copia il link', 'Copy link'), 'copy', () => this._copy(input), navigator.share ? '' : 'primary'));
      return row;
    };
    app.panels.open({
      id: 'share', title: S('Condividi', 'Share'), sub: subOf(mode), icon: 'share', hue: 150,
      build: (box, p) => {
        const pane = el('div', { class: 'sh-pane' });
        // la vista di adesso, con o senza la data e l’ora
        const viewPane = () => {
          const input = field(this.link(this.state({ withTime })));
          const tg = el('button', { class: 'tg', role: 'switch', 'aria-checked': String(withTime) }, el('span', {}, L === 'it' ? 'Includi la data e l’ora che vedi' : 'Include the date and time you see'), el('span', { class: 'sw' + (withTime ? ' on' : '') }));
          tg.onclick = () => { withTime = !withTime; tg.setAttribute('aria-checked', String(withTime)); tg.lastChild.classList.toggle('on', withTime); input.value = this.link(this.state({ withTime })); };
          return [
            el('p', { class: 'kp-note' }, L === 'it' ? 'Chi apre il link arriva esattamente qui, con la stessa inquadratura. Non serve alcun account e nessun dato lascia il tuo telefono.' : 'Whoever opens the link arrives exactly here, with the same framing. No account needed and no data leaves your phone.'),
            input, tg,
            buttons(input, (url) => ({ title: 'Kosmico', text: L === 'it' ? `${name} — guarda da qui, su Kosmico` : `${name} — see it from here, on Kosmico`, url })),
          ];
        };
        // l’app stessa: l’indirizzo di Kosmico, senza alcuna vista
        const appPane = () => {
          const input = field(this.appLink());
          return [
            el('div', { class: 'sh-app' }, el('img', { src: 'assets/icon-192.png', alt: '', width: 48, height: 48 }),
              el('div', {}, el('b', {}, 'Kosmico'), el('span', {}, L === 'it' ? 'La Via Lattea in scala continua, dai pianeti alle galassie vicine.' : 'The Milky Way at every scale, from the planets to the nearby galaxies.'))),
            el('p', { class: 'kp-note' }, L === 'it' ? 'Chi apre il link trova Kosmico direttamente nel browser: nessun account, niente da installare. Se vuole, può aggiungerla alla schermata Home dal menu del browser.' : 'Whoever opens the link finds Kosmico right in the browser: no account, nothing to install. If they like it, they can add it to their home screen from the browser menu.'),
            input,
            buttons(input, (url) => ({ title: 'Kosmico', text: L === 'it' ? 'Guarda Kosmico: la Via Lattea in scala continua, dai pianeti alle galassie vicine, con Rigel che racconta.' : 'Check out Kosmico: the Milky Way at every scale, from the planets to the nearby galaxies, with Rigel telling the story.', url })),
          ];
        };
        let seg = null;
        const draw = () => {
          pane.replaceChildren(...(mode === 'view' ? viewPane() : appPane()));
          p.setTitle(S('Condividi', 'Share'), subOf(mode));
          if (seg) for (const b of seg.children) { const on = b.dataset.m === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
        };
        if (st) {
          seg = el('div', { class: 'seg sh-seg', role: 'group', 'aria-label': tr(S('Cosa condividere', 'What to share')) });
          for (const [m, lab] of [['view', S('Questa vista', 'This view')], ['app', S('L’app', 'The app')]]) seg.append(el('button', { 'data-m': m, onclick: () => { mode = m; draw(); } }, tr(lab)));
          box.append(seg);
        }
        box.append(pane); draw();
      },
    });
  }
}
