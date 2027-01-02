// L'altare di Monte d'Accoddi dell'app, comandato dal copione: dove sta la camera, dove guarda, che ora è. Lo usano la fine del sesto capitolo (finali/cielo.mjs) e il settimo; l'apertura ha la sua copia in origini.mjs.
const DEG = Math.PI / 180;
// da dove si è (p) a che cosa si guarda (g): giro e alzo come li vuole l'altare (0 = nord, +x = est)
export const verso = (p, g) => { const dx = g[0] - p[0], dy = g[1] - p[1], dz = g[2] - p[2]; return [Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; };
// si apre l'altare di un'epoca («grande», «oggi») e si tolgono di mezzo voce, bottoni e nomi. `fermo`: il momento dell'app da cui si parte (uno senza scia)
export async function apriAltare(K, epoca, fermo) {
  const a = K.app, al = a.altare; a.paused = false; al.cfg.voce = false; await al.apri([epoca, fermo]); for (let i = 0; i < 400 && !al.pronto; i++) await new Promise((y) => setTimeout(y, 100)); if (!al.pronto) throw new Error('l’altare non si apre'); a.paused = true; clearTimeout(al._td); a.rigel.stop();
  al._occupato = true; al.solo = true; al._misura(true); al.volo = null; al.s.stati[epoca].cresci = 1; const M = al.da.MOMENTI[epoca]; K.mFermo = M.find((m) => m.id === fermo); K.mScia = M.find((m) => m.id === 'polo'); document.getElementById('app').style.visibility = 'hidden';
}
// una posa: { p, a, b, fov, ora: ora solare vera, st: longitudine del Sole (0 equinozio di marzo), scia: ore di scia, corre, dopo: che cosa ritoccare prima di disegnare, quando la luce dell'ora è già calcolata }. Rende la tela dell'app
export function posaAltare(K, st, dt) {
  const a = K.app, al = a.altare, s = al.s; if (!al._sotto) al.monta(); al.attivo = true; al.v = { tipo: 'guarda', p: st.p, a: st.a, b: st.b, fov: st.fov, z: 1, vy: 0, vp: 0 }; al.volo = al.tm = al.annoV = null; al.corre = false; al.quieto = 0; al.m = st.scia ? K.mScia : K.mFermo; al.scia0 = st.scia || 0; s.corre = !!st.corre;
  al._ora(st.ora, st.st ?? 35); s.u.uScia.value = (st.scia || 0) * 15 * DEG; if (st.dopo) st.dopo(s); a.step(dt); return a.R.canvas;
}

// le stelle usano gli stessi valori del resto della scena: qui ne hanno due loro, per essere un poco più grandi e più forti (o per spegnersi da sole)
// `zitto`: un rettangolo dello schermo dove le stelle si spengono piano (centro, mezze misure, quanto), perché sopra le parole una stella sembra un accento
const stelle = { grandi: 1, forti: 1, zitto: [0, 0, 1, 1], sfuma: [0.09, 0.14], quanto: 0 };
function stelleLoro(s) {
  const m = s.A.children.find((o) => o.type === 'Points').material; if (m._loro) return; m._loro = true;
  m.uniforms = Object.create(s.u, { uPix: { enumerable: true, value: { get value() { return s.u.uPix.value * stelle.grandi; } } }, uBuio: { enumerable: true, value: { get value() { return s.u.uBuio.value * stelle.forti; } } }, uZitto: { enumerable: true, value: { get value() { return stelle.zitto; } } }, uSfuma: { enumerable: true, value: { get value() { return stelle.sfuma; } } }, uTace: { enumerable: true, value: { get value() { return stelle.quanto; } } } });
  const v = m.vertexShader, i = v.lastIndexOf('}'); m.vertexShader = v.slice(0, i).replace('void main()', 'uniform vec4 uZitto; uniform vec2 uSfuma; uniform float uTace; void main()') + ' if (uTace > 0.0) { vec2 z = smoothstep(vec2(0.0), uSfuma, uZitto.zw - abs(gl_Position.xy / gl_Position.w - uZitto.xy)); vC *= 1.0 - uTace * z.x * z.y; } }'; m.needsUpdate = true; m.dispose();      // dispose: se il programma è già pronto, three.js continua a leggere i valori di prima
}
// una posa di notte, più chiara di come la farebbe l'app: `esposta` quanto è aperto l'obiettivo, `via` la Via Lattea, `scuro` quanto si vedono le pietre. Ogni fotogramma dipende solo dal suo secondo `t`: anche il vento nell'erba e le nuvole, che l'app fa andare da sé, seguono l'orologio del video, così i pezzi girati a parte si attaccano.
// Dopo un salto (un altro `nome`, un altro momento) si disegna due volte: la prima rimette a posto ombre e misure
let ultima = '', prima = -9;
export function notte(K, nome, t, dt, { p, a, b, fov, ora, st = 304.3, esposta = 1, grandi = 1, forti = 1, via = 0.085, scuro = 1, zitto = null }) {
  stelle.quanto = zitto ? zitto[4] : 0; if (zitto) { const [x, y, w, h, , s] = zitto, c = K.app.R.canvas, [L, A] = c.width < c.height ? [1080, 1920] : [1920, 1080]; stelle.zitto = [(x + w / 2) / (L / 2) - 1, 1 - (y + h / 2) / (A / 2), w / L, h / A]; stelle.sfuma = s ? [s / (L / 2), s / (A / 2)] : [0.09, 0.14]; }      // in pixel: x, y, larghezza, altezza, quanto, e (se c'è) quanto è largo il bordo sfumato
  const s = K.app.altare.s, gl = K.app.R.gl, salto = nome !== ultima || Math.abs(t - prima) > 0.05; stelleLoro(s); ultima = nome; prima = t; stelle.grandi = grandi; stelle.forti = forti; s.u.uVia.value = via; gl.toneMappingExposure = esposta; let tela;
  for (const q of Object.values(s.stati)) if (q.pe.m.side !== 2) { q.pe.m.side = 2; q.pe.m.needsUpdate = true; }      // le pietre dell'app sono gusci aperti dietro: sul bordo lontano della rampa, che si guarda dal lato di dentro, al posto delle pietre c'erano dei ganci neri. Con tutte e due le facce sono pietre intere
  for (let k = salto ? 0 : 1; k < 2; k++) { s.t = s.tn = t - dt; tela = posaAltare(K, { p, a, b, fov, ora, st, dopo: (s) => { if (scuro !== 1) for (const n of ['uSh0', 'uSh1', 'uSh2', 'uRimbalzo']) s.u[n].value.multiplyScalar(scuro); } }, dt); }
  gl.toneMappingExposure = 1; s.u.uVia.value = 0.085; stelle.grandi = stelle.forti = 1; stelle.quanto = 0; return tela;
}
// il cielo quieto sopra l'altare com'è oggi, la sera del 24 gennaio 2027: chiude il sesto capitolo e apre il settimo, nella stessa inquadratura e con le stesse stelle
export const CIELO = (() => { const p = [15.2, 1.7, 47], [a, b] = verso(p, [-1, 27, -18]); return { p, a, b, fov: 62, st: 304.3, esposta: 1.9, grandi: 1.6, forti: 1.5, via: 0.16 }; })();
