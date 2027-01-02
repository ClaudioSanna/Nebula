// Un film sulla nascita dell'universo salvato come video (MP4): ogni fotogramma si ridisegna alla misura giusta, con i testi già dentro, pronto per un reel.
// Il disegno è quello del film (inizio.js); qui si compone la pagina attorno e la si passa al codificatore (filmato.js).
import { el, clamp, lerp, smoothstep } from './util.js';
import { ICONS, LOGO_SVG } from './icons.js';
import { getLang, tr } from './i18n.js';
import { pill } from './kit.js';
import { filma, puoFilmare } from './filmato.js';
import { blocchi } from './voci.js';

const S = (it, en) => ({ it, en }), T = (it, en) => (getLang() === 'it' ? it : en), CODA = 3;                      // CODA: i secondi della firma, alla fine
// misure e margini (alto, basso, lati): in verticale si lascia libera la zona che Instagram e TikTok coprono con i loro tasti
export const FORMATI = { '9:16': { w: 1080, h: 1920, m: [0.135, 0.205, 0.06], n: S('Reel', 'Reel') }, '4:5': { w: 1080, h: 1350, m: [0.045, 0.05, 0.06], n: S('Post', 'Post') }, '1:1': { w: 1080, h: 1080, m: [0.045, 0.05, 0.06], n: S('Quadrato', 'Square') }, '16:9': { w: 1920, h: 1080, m: [0.055, 0.06, 0.05], n: S('Orizzontale', 'Landscape') } };
const mbit = (w, h, secs) => (secs > 90 ? 8e6 : 12e6) * Math.max(0.6, w * h / (1080 * 1920));

const righe = (x, t, max) => { const out = []; let r = ''; for (const p of t.split(' ')) { const q = r ? r + ' ' + p : p; if (r && x.measureText(q).width > max) { out.push(r); r = p; } else r = q; } out.push(r); return out; };
// righe della stessa lunghezza, più o meno: si stringe finché il loro numero non cambia
const pari = (x, t, max) => { let v = righe(x, t, max), a = max * 0.45, b = max; const n = v.length; if (n > 1) for (let i = 0; i < 8; i++) { const m = (a + b) / 2, q = righe(x, t, m); if (q.length > n) a = m; else { b = m; v = q; } } return v; };

// la pagina: il fotogramma del film, il titolo con la forma del tempo in alto, il capitolo e i numeri in basso
export class Pagina {
  constructor(ini, w, h, m, testi) {
    this.ini = ini; this.w = w; this.h = h; this.m = m; this.testi = testi; this.u = Math.min(w, h) / 1080; this.tela = el('canvas', { width: w, height: h }); this.x = this.tela.getContext('2d', { alpha: false }); this.k = {};
    const g = getComputedStyle(document.documentElement), f = (n, d) => (g.getPropertyValue(n) || d).trim(); this.fd = f('--f-disp', 'sans-serif'); this.fu = f('--f-ui', 'sans-serif'); this.pd = f('--disp-w', '650'); this.mini = el('canvas', { width: 132, height: 132 });
    this.logo = new Image(); this.pronto = testi ? new Promise((si) => { this.logo.onload = this.logo.onerror = si; this.logo.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(LOGO_SVG.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" color="#fff" ').replace(/width="48" height="48"/, 'width="480" height="480"')); }) : Promise.resolve();
  }
  _f(peso, px, disp) { this.x.font = `${peso} ${Math.round(px)}px ${disp ? this.fd : this.fu}`; }
  _t(t, x, y, a = 1) { this.x.globalAlpha = a; this.x.fillText(t, x, y); this.x.globalAlpha = 1; }
  // un numero che corre: ogni cifra sta in una casella larga uguale, se no a ogni «1» si sposterebbe tutto
  _n(t, x, y, a) { const l = (q) => this.x.measureText(q).width, m = Math.max(...[...'0123456789'].map(l)), c = [...t].map((q) => (/\d/.test(q) ? m : l(q))); let p = x - c.reduce((s, q) => s + q, 0) / 2; [...t].forEach((q, i) => { this._t(q, p + c[i] / 2, y, a); p += c[i]; }); }
  disegna(gl, i, fps) {
    const { x, w, h, u, ini } = this, D = ini.m.durata, st = ini.m.stato(ini.x), cap = ini.m.cap[st.i], fine = clamp(i / fps - D, 0, CODA) / CODA; x.globalAlpha = 1; x.drawImage(gl, 0, 0, w, h); if (!this.testi) return;
    const largo = w > h, [ma, mb, ml] = [this.m[0] * h, this.m[1] * h, this.m[2] * w], a0 = 1 - smoothstep(0, 0.22, fine), max = Math.min(w - 2 * ml, (largo ? 1240 : 960) * u); x.shadowColor = 'rgba(0,0,0,.85)'; x.textBaseline = 'alphabetic';
    // in basso il capitolo: entra ed esce con il suo tempo
    const dentro = ini.x - cap.t0, a = smoothstep(0.05, 0.55, dentro) * (st.i < ini.m.cap.length - 1 ? 1 - smoothstep(cap.d - 0.4, cap.d - 0.05, dentro) : 1) * a0;
    if (this.k.i !== st.i) { const N = ini.tuttiDati(st.i), n = Math.max(1, ...N.map((v) => v.length)), lc = Math.min((w - 2 * ml) / n, 400 * u); this._f(650, 31 * u); const rv = Math.max(1, ...N.flatMap((v) => v.map(([, q]) => pari(x, q, lc - 22 * u).length))); this._f(500, 40 * u); this.k = { i: st.i, rv, r: pari(x, getLang() === 'it' ? cap.c.tit : cap.c.ten, max), t: getLang() === 'it' ? cap.c.it : cap.c.en }; }
    if (!this.dati || i % 3 === 0) this.dati = ini._dati(cap.c, st);
    const g = x.createLinearGradient(0, h * (largo ? 0.42 : 0.44), 0, h); g.addColorStop(0, 'rgba(2,3,10,0)'); g.addColorStop(0.5, 'rgba(2,3,10,.56)'); g.addColorStop(1, 'rgba(2,3,10,.86)'); x.globalAlpha = a0; x.shadowBlur = 0; x.fillStyle = g; x.fillRect(0, h * 0.4, w, h * 0.6);
    x.fillStyle = '#fff'; x.textAlign = 'center'; let y = h - mb; const conto = ini.secondi(st); if (conto) { const cy = h * 0.5 * (1 - ini._alto), k = u * (h > w * 1.1 ? 1 : 0.78); x.shadowBlur = 0; this._f(300, 226 * k); this._n(conto.t, w / 2, cy + 58 * k, conto.a * a0); this._f(500, 33 * u); this._t(T('secondi', 'seconds'), w / 2, cy + 58 * k + 70 * u, 0.72 * conto.a * a0); }          // i secondi che mancano al centro, dentro il nero
    if (this.dati.length) {                                                                              // età, temperatura, grandezza: una colonna ciascuna
      const n = this.dati.length, lc = Math.min((w - 2 * ml) / n, 400 * u), v = this.dati.map(([k, q]) => { this._f(500, 23 * u); const e = pari(x, k, lc - 26 * u); this._f(650, 31 * u); return [e, pari(x, q, lc - 22 * u)]; }), rv = Math.max(...v.map((q) => q[1].length), 1); x.shadowBlur = 14 * u; this.k.rv = Math.max(this.k.rv, rv); const base = y - (this.k.rv - 1) * 37 * u;
      v.forEach(([e, q], j) => { const cx = w / 2 + (j - (n - 1) / 2) * lc; this._f(500, 23 * u); e.forEach((r, z) => this._t(r, cx, base - 42 * u - (e.length - 1 - z) * 27 * u, 0.74 * a)); this._f(650, 31 * u); q.forEach((r, z) => this._t(r, cx, base + z * 37 * u, a)); }); y = base - (42 + 27 + 58) * u;
    }
    this._f(500, 40 * u); x.shadowBlur = 16 * u; const lh = 57 * u; this.k.r.forEach((r, z) => this._t(r, w / 2, y - (this.k.r.length - 1 - z) * lh, 0.96 * a)); y -= this.k.r.length * lh + 14 * u;
    this._f(this.pd, 54 * u, true); this._t(this.k.t, w / 2, y, a);
    // in alto la teoria, con la sua forma del tempo che si accende man mano
    const b = smoothstep(0.1, 1, i / fps) * a0; if (i % 5 === 0) ini._icona(ini.t.id, this.mini, Math.min(st.tau, 1.4)); const lm = 132 * u; x.shadowBlur = 0; x.globalAlpha = b; x.drawImage(this.mini, ml, ma, lm, lm); x.textAlign = 'left'; x.shadowBlur = 16 * u; this._f(this.pd, 44 * u, true); this._t(tr(ini.t.nome), ml + lm + 20 * u, ma + 62 * u, b); this._f(500, 25 * u); this._t(T('Come è nato l’universo · Kosmico', 'How was the universe born · Kosmico'), ml + lm + 21 * u, ma + 100 * u, 0.72 * b);
    // la firma
    if (fine > 0) { const f = smoothstep(0.12, 0.42, fine), lo = 190 * u, cy = h * 0.44; x.shadowBlur = 0; x.globalAlpha = 0.72 * smoothstep(0, 0.35, fine); x.fillStyle = '#02030a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.globalAlpha = f; if (this.logo.naturalWidth) x.drawImage(this.logo, (w - lo) / 2, cy - lo, lo, lo); x.textAlign = 'center'; this._f(this.pd, 76 * u, true); this._t('Kosmico', w / 2, cy + 104 * u, f); this._f(500, 38 * u); this._t(T('Illùminati d’immenso', 'Illùminati d’immenso'), w / 2, cy + 168 * u, 0.82 * f); }
    x.globalAlpha = 1; x.shadowBlur = 0;
  }
}

// Riprende il film. Ritorna null se annullato, altrimenti { blob, w, h, video, audio, mute: le frasi di Rigel che non sono arrivate }. `da` e `secs` servono alle prove (un pezzo solo), `mis` una misura diversa
export async function riprendi(ini, { formato = '9:16', testi = true, musica = true, voce = true, fps = 30, da = 0, secs = 0, mis = null, avanza = () => {}, annullato = () => false, vista = null }) {
  const app = ini.app, R = app.R, snd = app.sound, F = FORMATI[formato], [w, h] = mis || [F.w, F.h], D = ini.m.durata, tot = secs || D + (testi ? CODA : 0) - da, P = new Pagina(ini, w, h, F.m, testi), era = { x: ini.x, q: R.quality, on: snd.on, v: { ...ini.vista } };
  // la voce: le registrazioni dei capitoli che cadono in questo pezzo, ciascuna al suo secondo; la musica si abbassa mentre Rigel parla, come dal vivo
  const voci = voce ? raccontati(ini).filter((c) => c.t0 + c.aria >= da && c.t0 + c.aria < da + tot).map((c) => ({ t: c.t0 + c.aria - da, fine: c.t0 + c.aria + c.c.voce - da, mp3: app.rigel.registrazione(blocchi(c.c.tit)[0]).catch(() => null) })) : []; let parla = false;
  await P.pronto; if (ini.t.fermo) await ini._cadi(); if (vista) vista(P.tela); ini._muto(); if (musica && !snd.on) snd.enable(true); ini.ripresa = true; app.paused = true; if (['essenziale', 'equilibrata'].includes(era.q)) app.setQuality('cinema');
  try {
    const v = await filma({ w, h, fps, secs: tot, bitrate: mbit(w, h, tot), tela: P.tela, suono: musica && snd.on ? snd : null, voci, avanza, annullato, aspetta: () => (document.hidden ? new Promise((r) => document.addEventListener('visibilitychange', r, { once: true })) : null),
      comincia: () => { Object.assign(ini.vista, { fy: 0, fp: ini.t.fermo ? 0 : 0.06, fz: 1, vy: 0, vp: 0 }); R.forceSize = { w, h }; R.resize(true); ini._cap = -1; ini.va = true; ini.x = da; ini.passo(0); },
      disegna: (i) => { const t = da + i / fps; ini.x = Math.min(D, t); const s = i / fps, p = voci.some((v) => s >= v.t - 0.1 && s < v.fine); if (musica && p !== parla) { parla = p; snd.duck(p); } R.resize(); ini.passo(1 / fps); P.disegna(R.canvas, i + Math.round(da * fps), fps); } });
    return v && { ...v, w, h, mute: voci.length - v.voci };
  } finally { if (parla) snd.duck(false); R.forceSize = null; R.resize(true); if (R.quality !== era.q) app.setQuality(era.q); if (!era.on && snd.on) snd.enable(false); Object.assign(ini.vista, era.v); ini.ripresa = false; ini.va = false; app.paused = false; if (ini.attivo) { ini.vai(era.x); ini._tasti(); } }
}

// i capitoli che Rigel racconta (in italiano, se le registrazioni ci sono)
export const raccontati = (ini) => ini.m.cap.filter((c) => c.c.voce && ini.app.rigel.hasRecording(blocchi(c.c.tit)));

// ------------------------------------------------------------------------------------- il pannello
export function salvaVideo(ini) {
  const app = ini.app, c = ini.cfgv ||= { formato: '9:16', testi: true, musica: true, voce: true }, narra = raccontati(ini).length > 0, D = ini.m.durata, scritto = (b) => `${Math.round(b / 1e6)} MB`; let ferma = false, gira = false, pannello = null;
  const scelta = (nome, voci, k, dopo) => { const s = el('div', { class: 'seg' }), segna = () => [...s.children].forEach((b, i) => { b.classList.toggle('on', voci[i][0] === c[k]); b.setAttribute('aria-pressed', String(voci[i][0] === c[k])); }); for (const [v, t] of voci) s.append(el('button', { onclick: () => { c[k] = v; segna(); dopo(); } }, t)); segna(); return el('div', { class: 'iv-r' }, el('span', {}, nome), s); };
  const fatto = (box, v) => {
    const nome = `kosmico-${ini.t.id}-${c.formato.replace(':', 'x')}.mp4`, file = new File([v.blob], nome, { type: 'video/mp4' }), salva = () => { const a = el('a', { href: URL.createObjectURL(v.blob), download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }, puo = navigator.canShare && navigator.canShare({ files: [file] });
    box.replaceChildren(el('p', { class: 'iv-ok' }, T('Il video è pronto.', 'The video is ready.')), el('p', { class: 'kp-note' }, [`${v.w}×${v.h}`, v.video, v.audio && !(v.silenzio && !v.voci) ? v.audio : T('senza suono', 'no sound'), scritto(v.blob.size)].join(' · ')),
      el('div', { class: 'kp-row' }, pill(S('Salva', 'Save'), 'download', salva, 'primary'), puo ? pill(S('Condividi', 'Share'), 'share', () => navigator.share({ files: [file] }).catch(() => {})) : ''),
      v.audio === 'Opus' ? el('p', { class: 'kp-note' }, T('L’audio è in formato Opus: Instagram a volte lo rifiuta. Se succede, il suono si aggiunge dall’app di Instagram.', 'The audio is in Opus format: Instagram sometimes refuses it. If so, add music from the Instagram app.')) : '',
      v.mute ? el('p', { class: 'kp-note' }, 'Alcune frasi di Rigel non sono arrivate e nel video mancano: con la rete si può rifare.') : '');
  };
  const parti = async (box, p) => {
    if (gira) return; gira = true; ferma = false; const t0 = performance.now(), quanto = el('b', { class: 'iv-q' }, '0%'), resta = el('span', { class: 'iv-t' }), barra = el('i'), cornice = el('div', { class: 'iv-v' }); app.panels.byId.get('inizio-video')?.el.classList.add('gira');
    box.replaceChildren(cornice, el('div', { class: 'iv-b' }, barra), el('p', { class: 'iv-s', role: 'status' }, quanto, resta), el('p', { class: 'kp-note' }, T('Tieni Kosmico aperta e lo schermo acceso: se cambi app, la ripresa si ferma ad aspettarti.', 'Keep Kosmico open and the screen on: if you switch app, the recording pauses and waits for you.')), el('div', { class: 'kp-row' }, pill(S('Annulla', 'Cancel'), 'close', () => p.close())));
    try {
      const v = await riprendi(ini, { ...c, annullato: () => ferma, vista: (tela) => cornice.append(tela), avanza: (fase, f) => { const k = fase === 'render' ? f * 0.97 : 0.97 + 0.03 * f, s = (performance.now() - t0) / 1000 * (1 - k) / Math.max(k, 1e-3); quanto.textContent = `${Math.floor(k * 100)}%`; barra.style.width = `${(k * 100).toFixed(1)}%`; resta.textContent = k < 0.02 ? '' : s > 75 ? T(` · ancora ${Math.round(s / 60)} minuti circa`, ` · about ${Math.round(s / 60)} minutes left`) : T(' · ancora un minuto', ' · one more minute'); } });
      if (v) fatto(box, v);
    } catch (e) { console.warn(e); box.replaceChildren(el('p', {}, T('Non ci sono riuscito: ', 'It did not work: ') + (e.message || e)), el('p', { class: 'kp-note' }, T('Prova con un film più corto, o chiudi le altre app.', 'Try a shorter film, or close other apps.'))); }
    gira = false; app.panels.byId.get('inizio-video')?.el.classList.remove('gira');
  };
  pannello = app.panels.open({ id: 'inizio-video', title: S('Salva il film', 'Save the film'), sub: ini.t.nome, icon: 'download', hue: 268, cls: 'in-vd', onClose: () => { ferma = true; pannello = null; }, build: (b, p) => {
    if (!puoFilmare()) { b.append(el('p', {}, T('Questo browser non sa creare video. Su Android prova con Chrome aggiornato.', 'This browser cannot create videos. On Android, try an updated Chrome.'))); return; }
    const box = el('div', { class: 'iv' }), nota = el('p', { class: 'kp-note' }), scrivi = () => { const F = FORMATI[c.formato], s = D + (c.testi ? CODA : 0), r = Math.round(s), dura = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; nota.textContent = T(`Dura ${dura} ed è di ${F.w}×${F.h} punti: circa ${scritto(mbit(F.w, F.h, s) * s / 8)}. Il telefono disegna un fotogramma alla volta, quindi serve qualche minuto.`, `It lasts ${dura} at ${F.w}×${F.h} pixels: about ${scritto(mbit(F.w, F.h, s) * s / 8)}. The phone draws one frame at a time, so it takes a few minutes.`); };
    box.append(scelta(T('Formato', 'Format'), Object.entries(FORMATI).map(([k, f]) => [k, el('span', {}, el('b', {}, k), el('small', {}, tr(f.n)))]), 'formato', scrivi), scelta(T('Testi', 'Text'), [[true, T('Con i testi', 'With text')], [false, T('Solo immagini', 'Images only')]], 'testi', scrivi), scelta(T('Musica', 'Music'), [[true, T('Con musica', 'With music')], [false, T('Senza', 'Without')]], 'musica', scrivi), narra ? scelta('Voce', [[true, 'Rigel racconta'], [false, 'Senza']], 'voce', scrivi) : '', nota, el('div', { class: 'kp-row' }, pill(S('Crea il video', 'Create the video'), 'camera', () => parti(box, p), 'primary'))); scrivi(); b.append(box);
  } });
}
