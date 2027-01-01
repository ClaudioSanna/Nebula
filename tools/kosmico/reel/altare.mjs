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
