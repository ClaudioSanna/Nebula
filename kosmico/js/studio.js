// Studio per i social: cornici con margini sicuri, fermo-immagine HD/4K, video in tempo reale o "render perfetto" fotogramma per fotogramma, movimenti di camera.
import { getLang, onLang } from './i18n.js';
import { ICONS } from './icons.js';
import { el, clamp } from './util.js';
import { TOURS } from './tours.js';
import { composeCard, renderCard } from './cards.js';
import { pickRecorderType, pickAudio, prepare, silence, encodeAudio, PREROLL, AUDIO_SR } from './studioaudio.js';

const RATIOS = { '9:16': [9, 16], '4:5': [4, 5], '1:1': [1, 1], '16:9': [16, 9] };
const SAFE = { '9:16': { t: 0.14, b: 0.2, l: 0.06, r: 0.06 } };       // le zone che l'interfaccia di Instagram copre in reel e storie
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const D = {
  it: { title: 'Studio', frame: 'Cornice', move: 'Movimento', dur: 'Durata', photo: 'Foto', rec: 'Registra', perfect: 'Render perfetto', real: 'Tempo reale', size: 'Risoluzione', mode: 'Video',
    close: 'Chiudi', cancel: 'Annulla', save: 'Salva', share: 'Condividi', safe: 'Margini sicuri',
    free: 'Libero', orbit: 'Giro attorno', approach: 'Avvicinamento', recede: 'Allontanamento (potenze di dieci)', dolly: 'Carrellata laterale', flyto: 'Volo verso il corpo toccato', scheda: 'Racconto del corpo toccato (con la voce)', helix: 'Il Sole nella galassia', tour: 'Viaggio guidato: ',
    noSel: 'Tocca prima un corpo da raggiungere.', noWC: 'Il render perfetto richiede un browser recente (WebCodecs).', rendering: 'Render', recording: 'Registrazione', done: 'Pronto', fail: 'Non è riuscito: ',
    audio: 'Audio', withMusic: 'Con musica', noMusic: 'Senza', soundOff: 'Il suono è spento.', soundOn: 'Accendi', voice: 'Voce di Rigel', withVoice: 'Con voce', noVoice: 'Senza', withVoiceDone: 'con voce', noAac: 'Instagram vuole l’audio AAC: questo telefono non lo produce, il file potrebbe uscire muto o essere rifiutato.', noScript: 'Di questo corpo non c’è ancora un racconto registrato.', audioRender: 'Preparo la musica', withAudio: 'con musica', silentAudio: 'senza audio: non è riuscito',
    note: 'La musica delle sfere e la voce di Rigel finiscono nel video (la voce solo in tempo reale). Il tempo reale esce a 720 pixel di base, il render perfetto a 1080.', tourOnly: 'Viaggi e racconti con la voce si registrano solo in tempo reale.', codec: 'Codec' },
  en: { title: 'Studio', frame: 'Frame', move: 'Move', dur: 'Length', photo: 'Photo', rec: 'Record', perfect: 'Perfect render', real: 'Real time', size: 'Resolution', mode: 'Video',
    close: 'Close', cancel: 'Cancel', save: 'Save', share: 'Share', safe: 'Safe margins',
    free: 'Free', orbit: 'Orbit', approach: 'Approach', recede: 'Pull back (powers of ten)', dolly: 'Lateral dolly', flyto: 'Fly to the tapped body', scheda: 'The tapped body, narrated (with voice)', helix: 'The Sun in the galaxy', tour: 'Guided journey: ',
    noSel: 'Tap a body to fly to first.', noWC: 'Perfect render needs a recent browser (WebCodecs).', rendering: 'Rendering', recording: 'Recording', done: 'Ready', fail: 'It did not work: ',
    audio: 'Audio', withMusic: 'With music', noMusic: 'None', soundOff: 'Sound is off.', soundOn: 'Turn on', voice: 'Rigel’s voice', withVoice: 'With voice', noVoice: 'None', withVoiceDone: 'with voice', noAac: 'Instagram wants AAC audio: this phone does not produce it, so the file may come out silent or be refused.', noScript: 'This body has no recorded narration yet.', audioRender: 'Preparing the music', withAudio: 'with music', silentAudio: 'no audio: it failed',
    note: 'The music of the spheres and Rigel’s voice go into the video (voice in real time only). Real time comes out at 720 pixels, perfect render at 1080.', tourOnly: 'Journeys and voiced narrations can only be recorded in real time.', codec: 'Codec' },
};
const u = (k) => D[getLang()][k];
const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `kosmico-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };

export class Studio {
  constructor(app) {
    this.app = app; this.open = false; this.busy = false;
    this.st = { ratio: '9:16', move: 'free', dur: 15, mode: 'real', fps: 30, size: 'hd', safe: true, audio: true, voice: true };
    this.canvas = app.R.canvas;
    this.hud = document.getElementById('hud');
    this.panel = el('section', { id: 'studio', hidden: true });
    this.guide = el('div', { id: 'safe', hidden: true });
    this.lock = el('div', { id: 'studio-lock', hidden: true });
    this.toast = el('div', { id: 'studio-toast', hidden: true });
    document.getElementById('app').append(this.guide, this.lock, this.panel, this.toast);
    window.addEventListener('resize', () => { if (this.open && !this.busy) this.layout(); });
    onLang(() => { if (this.open) this._build(); });
  }

  // ----------------------------------------------------------------------------------------- cornice
  boxFor() {
    const [rw, rh] = RATIOS[this.st.ratio];
    const W = window.innerWidth, H = window.innerHeight;
    const top = 62, bottom = (this.panel.offsetHeight || 260) + 10, side = 10;
    const aw = W - 2 * side, ah = Math.max(120, H - top - bottom);
    let w = aw, h = w * rh / rw; if (h > ah) { h = ah; w = h * rw / rh; }
    return { x: Math.round((W - w) / 2), y: Math.round(top + (ah - h) / 2), w: Math.round(w), h: Math.round(h) };
  }
  layout() {
    const b = this.boxFor(), c = this.canvas.style;
    c.inset = 'auto'; c.left = b.x + 'px'; c.top = b.y + 'px'; c.width = b.w + 'px'; c.height = b.h + 'px';
    const g = this.guide.style; g.left = b.x + 'px'; g.top = b.y + 'px'; g.width = b.w + 'px'; g.height = b.h + 'px';
    const sf = SAFE[this.st.ratio];
    this.guide.hidden = !(this.st.safe && sf);
    if (sf) { g.setProperty('--st', sf.t * 100 + '%'); g.setProperty('--sb', sf.b * 100 + '%'); g.setProperty('--sl', sf.l * 100 + '%'); g.setProperty('--sr', sf.r * 100 + '%'); }
    this.app.R.resize(true);
  }
  // opts.move: apre lo Studio già sul movimento scelto (per esempio 'scheda' o 'tour:orione'): è la scorciatoia dal viaggio e dalla ricerca
  start(opts = {}) {
    if (this.open) { if (opts.move) { this.st.move = opts.move; if (opts.move === 'scheda' || opts.move.startsWith('tour:')) this.st.mode = 'real'; this._build(); } return; }
    if (this.app.intro && this.app.intro.active) return;
    if (this.app.tours && this.app.tours.active) this.app.tours.stop(true);
    if (opts.move) { this.st.move = opts.move; if (opts.move === 'scheda' || opts.move.startsWith('tour:')) this.st.mode = 'real'; }
    this.open = true; this.hud.classList.add('studio'); document.body.classList.add('studio-on');
    this._build(); this.panel.hidden = false;
    requestAnimationFrame(() => this.layout());
  }
  end() {
    if (!this.open || this.busy) return;
    this.open = false; this.hud.classList.remove('studio'); document.body.classList.remove('studio-on');
    this.panel.hidden = true; this.guide.hidden = true; this.toast.hidden = true;
    const c = this.canvas.style; c.inset = ''; c.left = c.top = c.width = c.height = '';
    this.app.R.forceSize = null; this.app.R.resize(true);
  }

  // ----------------------------------------------------------------------------------------- pannello
  _build() {
    const st = this.st, P = this.panel; P.innerHTML = '';
    const seg = (items, cur, on) => { const d = el('div', { class: 'seg' }); for (const [k, l] of items) d.append(el('button', { class: String(k) === String(cur) ? 'on' : '', onclick: () => { on(k); this._build(); this.layout(); } }, l)); return d; };
    const row = (label, ...kids) => el('div', { class: 'st-row' }, el('span', { class: 'st-l' }, label), ...kids);
    const moves = [['free', u('free')], ['orbit', u('orbit')], ['approach', u('approach')], ['recede', u('recede')], ['dolly', u('dolly')], ['flyto', u('flyto')], ['scheda', u('scheda')], ['helix', u('helix')]];
    const sel = el('select', { class: 'st-sel', onchange: (e) => { st.move = e.target.value; if (st.move.startsWith('tour:') || st.move === 'scheda') st.mode = 'real'; this._build(); } });
    for (const [k, l] of moves) sel.append(el('option', { value: k, ...(k === st.move ? { selected: true } : {}) }, l));
    for (const T of TOURS.filter((x) => !x.intro).concat(this.app.editor ? this.app.editor.tours() : [])) sel.append(el('option', { value: 'tour:' + T.id, ...(st.move === 'tour:' + T.id ? { selected: true } : {}) }, u('tour') + (T.name[getLang()] || T.name.it)));
    const wc = typeof VideoEncoder !== 'undefined';
    const isTour = st.move.startsWith('tour:'), realOnly = isTour || st.move === 'scheda';
    P.append(
      el('div', { class: 'set-h' }, el('h2', {}, u('title')), el('button', { class: 'ib', html: ICONS.close, onclick: () => this.end(), 'aria-label': u('close') })),
      row(u('frame'), seg(Object.keys(RATIOS).map((k) => [k, k]), st.ratio, (k) => { st.ratio = k; })),
      row(u('move'), sel),
      row(u('dur'), seg([[8, '8 s'], [15, '15 s'], [30, '30 s'], [60, '60 s']], st.dur, (k) => { st.dur = Number(k); })),
      row(u('mode'), seg([['real', u('real')], ['perfect', u('perfect')]], realOnly ? 'real' : st.mode, (k) => { if (k === 'perfect' && (!wc || realOnly)) { this.say(!wc ? u('noWC') : u('tourOnly')); return; } st.mode = k; }),
        seg([[30, '30'], [60, '60']], st.fps, (k) => { st.fps = Number(k); })),
      row(u('size'), seg([['hd', 'HD'], ['4k', '4K']], st.size, (k) => { st.size = k; }), el('span', { class: 'st-l' }, '')),
      row(u('audio'), this._audioChoice(seg)),
      ...(this._canVoice() ? [row(u('voice'), seg([[1, u('withVoice')], [0, u('noVoice')]], st.voice ? 1 : 0, (k) => { st.voice = Number(k) === 1; }))] : []),
      el('div', { class: 'st-act' },
        el('button', { class: 'btn', onclick: () => this.photo() }, u('photo')),
        el('button', { class: 'btn primary', onclick: () => this.video() }, '● ' + u('rec')),
        el('label', { class: 'st-chk' }, el('input', { type: 'checkbox', ...(st.safe ? { checked: true } : {}), onchange: (e) => { st.safe = e.target.checked; this.layout(); } }), u('safe'))),
      el('p', { class: 'set-note' }, u('note')));
  }
  // «Con musica / Senza»; se il suono è spento, un invito ad accenderlo (si registra solo ciò che si sente)
  _audioChoice(seg) {
    const snd = this.app.sound, st = this.st;
    if (snd && snd.on && snd.ctx) return seg([[1, u('withMusic')], [0, u('noMusic')]], st.audio ? 1 : 0, (k) => { st.audio = Number(k) === 1; });
    return el('span', { class: 'st-hint' }, u('soundOff') + ' ', snd ? el('button', { class: 'btn', onclick: () => { snd.enable(true); this._build(); } }, u('soundOn')) : '');
  }
  // c'è musica da mettere nel video? (scelta fatta, suono acceso, contesto audio vivo)
  _wantAudio() { const snd = this.app.sound; return !!(this.st.audio && snd && snd.on && snd.ctx); }
  // la voce di Rigel può finire nel video (c'è l'elemento audio, ci sono le registrazioni, lingua italiana)
  _canVoice() { const R = this.app.rigel; return !!(R && R.supported && R.hasRecordings && R.hasRecordings() && getLang() === 'it'); }
  _wantVoice(realTime = true) { return realTime && this.st.voice && this._canVoice(); }
  // durante la ripresa la voce parla solo se va nel video (acceso per la durata della ripresa, poi com'era); altrimenti tace e non abbassa la musica
  _setRigel(on) { const R = this.app.rigel; if (!R || !R.cfg) return () => {}; const was = R.cfg.auto; try { R.stop(true); } catch (e) { /* niente voce in corso */ } R.cfg.auto = !!on; return () => { R.cfg.auto = was; try { R.stop(true); } catch (e) { /* niente */ } }; }
  say(msg, ms = 3200) { this.toast.innerHTML = ''; this.toast.append(typeof msg === 'string' ? document.createTextNode(msg) : msg); this.toast.hidden = false; clearTimeout(this._tt); if (ms) this._tt = setTimeout(() => { this.toast.hidden = true; }, ms); }

  // ----------------------------------------------------------------------------------------- dimensioni di uscita
  outSize(kind) {
    const [rw, rh] = RATIOS[this.st.ratio];
    const short = kind === 'photo' ? (this.st.size === '4k' ? 2160 : 1080) : (this.st.mode === 'perfect' ? (this.st.size === '4k' ? 2160 : 1080) : 720);
    let w, h; if (rw <= rh) { w = short; h = Math.round(short * rh / rw); } else { h = short; w = Math.round(short * rw / rh); }
    const gl = this.app.R.gl.getContext(), max = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192);
    const k = Math.min(1, max / Math.max(w, h)); w = Math.floor(w * k / 2) * 2; h = Math.floor(h * k / 2) * 2;
    return { w, h };
  }
  _force(w, h) { const R = this.app.R; R.forceSize = { w, h }; R.resize(true); }
  _unforce() { const R = this.app.R; R.forceSize = null; R.resize(true); }
  _download(blob, ext, extra = '') {
    const name = stamp() + '.' + ext, url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    const box = el('span', {}, `${u('done')} · ${name}${extra} `);
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) box.append(el('button', { class: 'btn', onclick: () => navigator.share({ files: [file] }).catch(() => {}) }, u('share')));
    else box.append(el('button', { class: 'btn', onclick: () => { const b = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(b); b.click(); b.remove(); } }, u('save')));
    this.say(box, 14000);
  }

  // ----------------------------------------------------------------------------------------- foto
  async photo() {
    if (this.busy) return; this.busy = true; const app = this.app, R = app.R;
    try {
      const { w, h } = this.outSize('photo');
      this._force(w, h); const wasPaused = app.paused; app.paused = true;
      app.step(1e-4);
      const blob = await new Promise((res) => R.canvas.toBlob(res, 'image/png'));
      app.paused = wasPaused; this._unforce();
      if (!blob) throw new Error('canvas');
      this._download(blob, 'png');
    } catch (e) { this.say(u('fail') + (e.message || e)); this._unforce(); app.paused = false; }
    this.busy = false;
  }

  // ----------------------------------------------------------------------------------------- movimenti di camera
  _prepMove(kind) {
    const app = this.app, nav = app.nav, tgt = nav.target;
    const m = { kind, yaw0: nav.yaw, pitch0: nav.pitch, d0: nav.dist, jd0: app.jd, speed0: app.speed, play0: app.playing, tgt, cleanup: () => {} };
    if (kind === 'flyto' || kind === 'scheda') {
      const sel = app.ui && app.ui.sel;
      if (!sel || sel === tgt) return null;
      m.sel = sel;
    }
    return m;
  }
  _startMove(m, dur) {
    const app = this.app, nav = app.nav; nav.flight = null; nav.yawV = nav.pitchV = 0;
    if (m.kind === 'flyto' || m.kind === 'scheda') app.fly(m.sel, { duration: dur * 0.92, dist: app.ui.cat.viewDistFor(m.sel) });
    if (m.kind === 'helix') {
      const mw = app.find('milkyway'); nav.jumpTo(mw, app.ui.cat.viewDistFor(mw), nav.yaw, 0.9);
      app.speed = (230e6 * 365.25 * 86400) / dur; app.playing = true;
    }
  }
  _applyMove(m, t) {
    const nav = this.app.nav; nav.yawV = nav.pitchV = 0;
    const e = ease(clamp(t, 0, 1));
    if (m.kind === 'orbit') nav.yaw = m.yaw0 + Math.PI * 2 * t;
    else if (m.kind === 'approach') { nav.dist = m.d0 * Math.pow(0.1, e); nav.yaw = m.yaw0 + 0.35 * e; }
    else if (m.kind === 'recede') { nav.dist = m.d0 * Math.pow(1e5, e); nav.pitch = m.pitch0 + 0.3 * e; }
    else if (m.kind === 'dolly') { nav.yaw = m.yaw0 - 0.5 + 1.0 * e; nav.pitch = m.pitch0 + 0.06 * Math.sin(Math.PI * e); }
  }
  _endMove(m) {
    const app = this.app, nav = app.nav; this._said = '';
    if (['orbit', 'approach', 'recede', 'dolly'].includes(m.kind)) { nav.yaw = m.yaw0; nav.pitch = m.pitch0; nav.dist = m.d0; }
    if (m.kind === 'helix') { app.jd = m.jd0; app.speed = m.speed0; app.playing = m.play0; if (app.ui) app.ui.updateTime(true); }
  }

  // ----------------------------------------------------------------------------------------- video
  async video() {
    if (this.busy) return;
    const st = this.st, app = this.app;
    const isTour = st.move.startsWith('tour:');
    const m = isTour ? { kind: 'tour', cleanup() {} } : this._prepMove(st.move);
    if (!m) { this.say(u('noSel')); return; }
    if (m.kind === 'scheda') {                          // il racconto: titolo, riassunto e sezioni registrate; la durata la dà la voce
      const ui = app.ui, R = app.rigel;
      if (!this._canVoice()) { this.say(u('noScript')); return; }
      const card = await composeCard(app, ui.selEnt, ui.sel);
      m.script = await R.videoScript(renderCard(card));
      if (!m.script.list.length) { this.say(u('noScript')); return; }
      m.name = card.title ? (card.title[getLang()] || card.title.it || String(card.title)) : '';
    }
    this.busy = true; this.lock.hidden = false;
    try {
      if (st.mode === 'perfect' && !isTour && m.kind !== 'scheda') await this._perfect(m);
      else await this._real(m, isTour);
    } catch (e) { console.warn(e); this.say(u('fail') + (e.message || e), 7000); }
    this.lock.hidden = true; this.busy = false; this._unforce();
    if (!isTour) this._endMove(m);
    app.paused = false;
  }

  _progress(label, f, cancel) {
    const box = el('span', {}, `${label} ${Math.round(f * 100)}% `);
    if (cancel) box.append(el('button', { class: 'btn', onclick: cancel }, u('cancel')));
    this.say(box, 0);
  }

  async _real(m, isTour) {
    const app = this.app, R = app.R, st = this.st;
    const { w, h } = this.outSize('video');
    this._force(w, h);
    let src = this.canvas, cap = null;
    if (isTour || m.kind === 'scheda') {   // nei viaggi il testo narrato si "stampa" nel video: si compone il fotogramma su un secondo canvas
      cap = document.createElement('canvas'); cap.width = this.canvas.width; cap.height = this.canvas.height; src = cap;
    }
    // la musica: si prende dalla presa a valle del compressore (stesso livello qualunque sia il volume del telefono)
    const voice = this._wantVoice(true) && (isTour || m.kind === 'scheda' ? true : false);
    const wantAudio = this._wantAudio();
    if (wantAudio && app.sound.ctx.state === 'suspended') { try { await app.sound.ctx.resume(); } catch (e) { /* si registra lo stesso */ } }
    const stream = src.captureStream(st.fps);
    let aTracks = wantAudio ? app.sound.recTracks() : [], tap = null;
    if (voice) {                         // voce e musica nella stessa traccia
      tap = app.rigel.recStart(aTracks[0] || null);
      if (tap) { for (const t of aTracks) t.stop(); aTracks = [tap.track]; }
    }
    for (const t of aTracks) stream.addTrack(t);
    const talks = !!tap;
    const unhush = this._setRigel(talks);
    try {
      // con la musica; se il registratore la rifiuta (alcuni browser sono schizzinosi) si ripiega sul solo video, come prima
      let withAudio = aTracks.length > 0, pick = null, rec = null;
      for (;;) {
        pick = pickRecorderType(withAudio);
        if (!pick) throw new Error('MediaRecorder');
        try { rec = new MediaRecorder(stream, { mimeType: pick.mime, videoBitsPerSecond: 14e6, ...(withAudio ? { audioBitsPerSecond: 128000 } : {}) }); break; }
        catch (e) { if (!withAudio) throw e; withAudio = false; for (const t of aTracks) { stream.removeTrack(t); t.stop(); } }
      }
      const mime = pick.mime, claim = withAudio && pick.audio;          // si dichiara «con musica» solo se il tipo scelto la porta di sicuro
      const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      const done = new Promise((res) => { rec.onstop = res; });
      let cancelled = false; const cancel = () => { cancelled = true; };
      const dur = m.kind === 'scheda' ? m.script.ms / 1000 + 3.4 : st.dur;
      let tour = null;
      if (isTour) { tour = app.tours; app.tours.start(st.move.slice(5)); }
      else this._startMove(m, dur);
      if (m.kind === 'scheda') { this._said = ''; setTimeout(() => { if (talks) app.rigel.say(m.script.list, { id: 'studio', hl: (i) => { this._said = i >= 0 ? m.script.list[i] : ''; } }); }, 700); }
      const t0 = performance.now(); rec.start(500);
      let off = null;
      if (isTour || m.kind === 'scheda') off = () => { const ctx = cap.getContext('2d'); ctx.drawImage(this.canvas, 0, 0, cap.width, cap.height); this._caption(ctx, cap, m); };
      await new Promise((res) => {
        const tick = () => {
          const t = (performance.now() - t0) / 1000;
          if (off) off();
          if (!isTour) this._applyMove(m, t / dur);
          this._progress(u('recording'), isTour ? 0 : Math.min(1, t / dur), cancel);
          if (cancelled || (!isTour && t >= dur) || (isTour && (!tour.active || t > 900))) { res(); return; }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      if (isTour && tour.active) tour.stop(true);
      rec.stop(); await done;
      this._unforce();
      if (cancelled) { this.say(u('cancel'), 1500); return; }
      this._download(new Blob(chunks, { type: mime.split(';')[0] }), mime.startsWith('video/mp4') ? 'mp4' : 'webm', (claim ? ` · ${talks ? u('withVoiceDone') + (wantAudio ? ' + ' : '') : ''}${wantAudio || !talks ? u('withAudio') : ''}` : '') + (claim ? (mime.includes('mp4a') ? ' · AAC' : ` · Opus ⚠ ${u('noAac')}`) : ''));
    } finally {
      unhush(); if (tap) tap.stop(); stream.getTracks().forEach((x) => x.stop());
    }
  }

  _caption(ctx, cv, m) {
    const T = this.app.tours; let text;
    if (m && m.kind === 'scheda') { text = this._said; if (m.name) this._bigText(ctx, cv, m.name); if (!text) return; }
    else {
      if (!T || !T.tour) return;
      const s = T.tour.steps[T.i]; if (!s) return;
      text = s[getLang()] ?? s.it;
      if (T.big && T.big.classList.contains('on') && T.big.textContent) this._bigText(ctx, cv, T.big.textContent);     // le scritte grandi (data, distanza) finiscono nel video
    }
    if (!text || !text.trim()) return;                                        // una tappa senza parole: niente fascia scura vuota
    const W = cv.width, H = cv.height, pad = Math.round(W * 0.06), words = text.trim().split(/\s+/); let fs = Math.round(W * 0.042), lines;
    ctx.textBaseline = 'top';
    for (;;) {                                                                // un testo lungo in un formato basso si rimpicciolisce finché ci sta: le prime righe non escono dal video
      ctx.font = `500 ${fs}px system-ui, sans-serif`; lines = []; let cur = '';
      for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > W - 2 * pad && cur) { lines.push(cur); cur = w; } else cur = tt; }
      lines.push(cur); if (lines.length * fs * 1.35 < H * 0.5 || fs < W * 0.02) break; fs = Math.floor(fs * 0.93);
    }
    const lh = fs * 1.35, bh = lines.length * lh + pad, y0 = H * (SAFE[this.st.ratio] ? 1 - SAFE[this.st.ratio].b : 0.95) - bh;
    const g = ctx.createLinearGradient(0, y0 - pad, 0, y0 + bh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, 'rgba(0,0,0,.58)'); g.addColorStop(0.78, 'rgba(0,0,0,.58)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, y0 - pad, W, bh + pad);
    ctx.fillStyle = '#f4f1ea'; lines.forEach((l, i) => ctx.fillText(l, pad, y0 + i * lh));
  }

  // una scritta grande, in alto, con ombra: il titolo del racconto, o la data o la distanza di una tappa
  _bigText(ctx, cv, text) {
    const W = cv.width, H = cv.height, fs = Math.round(W * 0.085), top = H * (SAFE[this.st.ratio] ? SAFE[this.st.ratio].t + 0.06 : 0.1);
    ctx.save(); ctx.font = `600 ${fs}px system-ui, sans-serif`; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = fs * 0.35; ctx.fillStyle = '#f4f1ea'; ctx.fillText(text, W / 2, top, W * 0.88); ctx.restore();
  }

  async _perfect(m) {
    const app = this.app, R = app.R, st = this.st, snd = app.sound;
    const { w, h } = this.outSize('video'), fps = st.fps, dur = st.dur, N = Math.round(fps * dur);
    const { Muxer, ArrayBufferTarget } = await import('../vendor/mp4-muxer/mp4-muxer.mjs');
    // codec: H.264 se c'è, altrimenti VP9 o AV1 (sempre in contenitore MP4)
    const cands = [['avc1.640033', 'avc'], ['avc1.4d0033', 'avc'], ['vp09.00.40.08', 'vp9'], ['av01.0.08M.08', 'av1']];
    let cfg = null, kind = null;
    for (const [codec, k] of cands) {
      const c = { codec, width: w, height: h, bitrate: st.size === '4k' ? 40e6 : 20e6, framerate: fps, ...(k === 'avc' ? { avc: { format: 'avc' } } : {}) };
      try { const r = await VideoEncoder.isConfigSupported(c); if (r.supported) { cfg = r.config || c; kind = k; break; } } catch (e) { /* prossimo */ }
    }
    if (!cfg) throw new Error('VideoEncoder');
    // la musica: durante i fotogrammi si annotano soltanto le note (il suono dal vivo tace); alla fine si rifanno fuori tempo reale
    const A0 = this._wantAudio() ? await pickAudio() : null;
    let capOn = false, A = null, rec = null, silent = false;
    try {
      if (A0) { capOn = snd.beginCapture(); if (capOn) A = A0; }
      const target = new ArrayBufferTarget();
      const muxer = new Muxer({ target, video: { codec: kind, width: w, height: h }, ...(A ? { audio: { codec: A.kind, numberOfChannels: A.ch, sampleRate: A.sr } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
      let err = null;
      const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { err = e; } });
      enc.configure(cfg);
      this._force(w, h); app.paused = true;
      let cancelled = false; const cancel = () => { cancelled = true; };
      this._startMove(m, dur);
      for (let i = 0; i < N && !cancelled && !err; i++) {
        this._applyMove(m, i / N);
        app.step(1 / fps);
        const fr = new VideoFrame(R.canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
        enc.encode(fr, { keyFrame: i % (fps * 2) === 0 }); fr.close();
        while (enc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 4));
        if (i % 3 === 0) { this._progress(u('rendering'), i / N, cancel); await new Promise((r) => setTimeout(r, 0)); }
      }
      if (capOn) { rec = snd.endCapture(); capOn = false; }       // il suono dal vivo torna subito, anche se il render si annulla o fallisce
      if (err) { try { enc.close(); } catch (e) { /* già chiuso */ } throw err; }
      if (cancelled) { enc.close(); this.say(u('cancel'), 1500); return; }
      await enc.flush(); enc.close();
      if (A) {
        this._progress(u('audioRender'), 0);
        const secs = N / fps;
        let pcm = null;
        try { pcm = prepare(await snd.renderAudio(rec, AUDIO_SR, PREROLL), secs, { skip: PREROLL }); } catch (e) { console.warn('audio', e); silent = true; pcm = silence(secs); }
        let n = 0;
        try { n = await encodeAudio(pcm, A, muxer, { onProgress: (f) => this._progress(u('audioRender'), f) }); } catch (e) { console.warn('audio', e); n = 0; }
        if (!n) throw new Error('audio');
      }
      muxer.finalize();
      app.paused = false; this._unforce();
      const vname = kind === 'avc' ? 'H.264' : kind === 'vp9' ? 'VP9' : 'AV1';
      const aname = A ? (silent ? ` · ${u('silentAudio')}` : ` · ${A.kind === 'aac' ? 'AAC' : 'Opus'}`) : '';
      this._download(new Blob([target.buffer], { type: 'video/mp4' }), 'mp4', ` · ${vname} · ${w}×${h} · ${fps} fps${aname}`);
    } finally {
      if (capOn) snd.endCapture();
    }
  }
}
