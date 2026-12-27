// Kosmico — quando la scheda grafica si ferma. Se il programma della scheda si blocca (succede soprattutto sui PC Windows), il browser toglie la grafica 3D alla pagina: al posto del cielo resta un rettangolo
// bianco con una faccina. Qui Kosmico se ne accorge, copre il bianco, lo dice e riparte da solo più leggero: qualità «Essenziale», niente pietre dell'altare nell'apertura. Se succede ancora riparte da capo, senza
// apertura e senza tornare dov'era; alla terza volta in dieci minuti smette, e dice che cosa si può fare e come si chiama la scheda. Per due mesi se ne ricorda e parte già leggero: chi sceglie a mano la qualità
// lo fa dimenticare. Lo prova tools/kosmico/prova-grafica.cjs, facendo
// cadere davvero il processo grafico di Chrome. Misurato: dopo un blocco la grafica torna in un secondo; dopo il secondo in due minuti Chrome la tiene spenta fino a due minuti dal primo, e non serve né
// location.reload() né un clic su un bottone nostro; se invece si ricarica con il tasto del browser, la ridà subito.
import { getLang } from './i18n.js';

const CHIAVE = 'kosmico.scheda', MESI = 60 * 864e5, POCO = 6e5;
let nome = '', finta = false;                          // la scheda; e se in realtà la grafica la fa il processore
const S = (it, en) => (getLang() === 'it' ? it : en), aspetta = (ms) => new Promise((r) => setTimeout(r, ms));
const volte = () => { try { return (JSON.parse(localStorage.getItem(CHIAVE) || '[]') || []).filter((t) => t > 0 && Date.now() - t < MESI); } catch (e) { return []; } };
const via = (k) => { try { localStorage.removeItem(k); } catch (e) { /* niente */ } };

// quante volte si è fermata negli ultimi dieci minuti; se è successo solo prima, uno; mai, zero
export const livello = () => { const v = volte(); return v.length ? Math.max(1, v.filter((t) => Date.now() - t < POCO).length) : 0; };
// si parte leggeri? `scelta`: la qualità l'ha decisa chi usa l'app
export const leggero = (scelta) => livello() > 0 || finta && !scelta;
export const dimentica = () => via(CHIAVE);
export const fermate = () => volte().map((t) => new Date(t).toLocaleString()).join(', ');                    // per la diagnostica
// le prove automatiche girano sempre senza scheda: per loro non conta
export const scheda = (n) => { nome = n || ''; finta = /swiftshader|basic render|llvmpipe|softpipe/i.test(nome) && !navigator.webdriver; };

function dice(testo, bottone, sotto) {
  const m = document.getElementById('msg'), s = document.getElementById('msg-sub'); if (!m || !s) return;
  document.documentElement.classList.add('fermo'); m.classList.remove('done'); s.className = 'msg-err'; s.textContent = testo;
  if (sotto) { const d = document.createElement('small'); d.textContent = sotto; s.append(d); }
  if (bottone) { const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = S('Riprova', 'Try again'); b.onclick = () => location.reload(); s.append(b); }
}
// la grafica c'è di nuovo? Si chiede con una tela a parte, che si butta subito
function torna() { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; }
async function attendi() {
  for (let k = 0; !torna(); k++) {
    if (k === 0) dice(S('Dopo un blocco il browser tiene spenta la grafica 3D per un paio di minuti. Riprovo da solo; per fare prima, ricarica la pagina con il tasto del browser.', 'After a hang the browser keeps 3D graphics off for a couple of minutes. I keep trying by myself; to be quicker, reload the page with the browser’s own button.'));
    if (k === 30) dice(S('Il browser non riaccende la grafica 3D. Chiudilo del tutto, riaprilo e torna qui.', 'The browser is not turning 3D graphics back on. Close it completely, open it again and come back here.'), false, nome);
    await aspetta(5000);
  }
  location.reload();
}
// l'app non parte: se è perché la scheda si è fermata mentre caricava, ci sta già pensando `ripara`; se la grafica è ancora spenta dopo un blocco si aspetta, senza dare la colpa al browser
export function pausa(e) { if (document.documentElement.classList.contains('fermo')) return true; if (!/webgl/i.test(e && e.message) || !volte().some((t) => Date.now() - t < POCO)) return false; attendi(); return true; }

export function guardia(app) {
  const c = app.canvas; let fermo = false, vista = -1e9;
  async function ripara(guasto) {
    fermo = true; app.saveState(); app.ready = false; app.paused = true;          // non più pronta: chiudendo la pagina non si salva di nuovo dov'era
    try { app.rigel.stop(); app.rigel.say = () => new Promise(() => {}); app.sound.enable(false); } catch (e) { /* si stava ancora avviando */ }
    let n = 0; if (guasto) { try { localStorage.setItem(CHIAVE, JSON.stringify([...volte(), Date.now()].slice(-6))); n = livello(); } catch (e) { n = 9; } }          // senza memoria non si conta: decide chi guarda
    if (n >= 2) { via('kosmico.state'); try { localStorage.setItem('kosmico.introSeen', '1'); } catch (e) { /* niente */ } }
    if (n >= 3) return dice(finta ? S('Su questo dispositivo la grafica 3D pesa tutta sul processore, che non regge. In Chrome apri Impostazioni, poi Sistema, accendi l’accelerazione grafica e riavvia. Oppure apri Kosmico da un altro dispositivo.', 'On this device 3D graphics weigh entirely on the processor, which cannot keep up. In Chrome open Settings, then System, turn graphics acceleration on and relaunch. Or open Kosmico on another device.')
      : S('Qui la grafica 3D continua a fermarsi. Prova ad aggiornare il browser e, su un computer, i driver della scheda grafica. Oppure apri Kosmico da un altro dispositivo.', '3D graphics keep stopping here. Try updating the browser and, on a computer, the graphics card drivers. Or open Kosmico on another device.'), true, nome);
    dice(!guasto ? S('La grafica si era spenta mentre eri altrove. Riparto subito.', 'The graphics had switched off while you were away. Starting again right away.') : n < 2 ? S('La scheda grafica si è fermata un attimo. Riparto subito, un po’ più leggero.', 'The graphics card stopped for a moment. Starting again right away, a little lighter.') : S('La grafica si è fermata di nuovo. Riparto da capo, senza l’apertura.', 'The graphics stopped again. Starting over, without the opening.'));
    // il tempo di leggere; se nel frattempo il browser ha ridato la grafica si riparte, altrimenti si aspetta
    const gl = app.R.gl.getContext(); await aspetta(2200); for (let k = 0; k < 8 && gl.isContextLost(); k++) await aspetta(250); if (gl.isContextLost()) attendi(); else location.reload();
  }
  // Con la pagina nascosta il telefono può riprendersi la memoria grafica: non è un guasto, e rientrando la grafica torna da sé (three.js e accoddi.js rimettono tutto a posto). Se non torna si riparte, senza contarlo
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { vista = performance.now(); setTimeout(() => { if (!document.hidden && !fermo && app.R.gl.getContext().isContextLost()) ripara(false); }, 5000); } });
  c.addEventListener('webglcontextlost', () => { if (!fermo && !document.hidden && performance.now() - vista > 3000) ripara(true); });
}
