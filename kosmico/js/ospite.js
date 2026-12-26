// Chi tocca il link su Instagram apre Kosmico dentro Instagram: si vede, ma da lì non si può tenere fra le app. Qui si capisce dove siamo, si propone Chrome
// e, una volta in un browser vero, si propone (una volta sola, dopo un po') di tenerlo sul telefono.
// Chi ha l'app installata dal vecchio indirizzo la trova sempre lì, ma a ogni apertura gli si propone di passare a kosmico.app con i suoi viaggi (vedi lo script in cima a index.html).
import { el } from './util.js';
import { getLang } from './i18n.js';
const T = (it, en) => (getLang() === 'it' ? it : en), UA = navigator.userAgent, leggi = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, segna = (k) => { try { localStorage.setItem(k, '1'); } catch (e) { /* niente */ } };
// l'app che ci ospita, oppure niente se siamo in un browser vero
export const CASA = /Instagram/i.test(UA) ? 'Instagram' : /Barcelona|Threads/i.test(UA) ? 'Threads' : /FBAN|FBAV|FB_IAB/.test(UA) ? 'Facebook' : /musical_ly|BytedanceWebview|trill/i.test(UA) ? 'TikTok' : '';
export const ANDROID = /Android/i.test(UA);
// «intent:» è il modo con cui Android passa da un'app all'altra; se Chrome non c'è, resta l'indirizzo normale
const inChrome = (h) => { const u = new URL(h); return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`; };
export const versoChrome = () => { const u = new URL(location.href); u.searchParams.set('da', 'social'); return inChrome(u.href); };
// un messaggio fra due app di Android porta al massimo un milione di byte, due per lettera e per due copie: oltre, si apre la pagina da qui (la memoria è comunque quella di Chrome)
export const versoCasa = () => { const h = window.__casa.nuovo(); return ANDROID && h.length < 1e5 ? inChrome(h) : h; };
const aMano = () => (ANDROID ? T('Non si è aperto? Tocca i tre puntini in alto e scegli «Apri nel browser».', 'Did it not open? Tap the three dots at the top and choose “Open in browser”.')
  : T(`Sei dentro ${CASA}. Per tenere Kosmico fra le tue app tocca i tre puntini in alto e scegli «Apri nel browser».`, `You are inside ${CASA}. To keep Kosmico among your apps, tap the three dots at the top and choose “Open in browser”.`));
export function apriInChrome(dopo) { location.href = versoChrome(); setTimeout(() => { if (!document.hidden) dopo(aMano()); }, 1800); }

// il riquadro nella prima schermata, sotto «Tocca per cominciare»
export function invito(box) {
  if (!box) return; box.hidden = !CASA; if (!CASA) return; box.textContent = ''; box._detto = true;
  const p = el('p', {}, ANDROID ? T(`Sei dentro ${CASA}. In Chrome puoi tenere Kosmico fra le tue app e usarlo anche senza rete.`, `You are inside ${CASA}. In Chrome you can keep Kosmico among your apps and use it offline too.`) : aMano()); box.append(p);
  if (ANDROID) box.append(el('button', { class: 'btn', onclick: () => apriInChrome((x) => { p.textContent = x; }) }, T('Apri in Chrome', 'Open in Chrome')));
}

// la domanda del telefono «Vuoi installare l'app?»: si può fare una volta per ogni permesso che dà il browser
export function installa(app) { const p = app.installPrompt; if (!p) return; app.installPrompt = null; try { p.prompt(); } catch (e) { /* già usata */ } if (app.ui) app.ui._buildSettings(); }

export class Ospite {
  constructor(app) {
    this.app = app; this.visto = 0; this._t = setInterval(() => this._ora(), 3000); window.addEventListener('appinstalled', () => { segna('kosmico.tieni'); app.installPrompt = null; if (app.ui) app.ui._buildSettings(); });
    const c = window.__casa; if (c && c.app && c.vive) c.vive.then((v) => { if (v) this._casaNuova(); });
  }
  // solo nell'app installata dal vecchio indirizzo, quando il nuovo risponde
  _casaNuova() {
    const t = setInterval(() => { if (!this._libero()) return; clearInterval(t);
      this.app.panels.toast(T('Kosmico ha un indirizzo nuovo: kosmico.app. I tuoi viaggi e le tue impostazioni vengono con te.', 'Kosmico has a new address: kosmico.app. Your journeys and settings come with you.'), 20000, { label: T('Apri', 'Open'), run: () => { const h = versoCasa(); if (h.startsWith('intent:')) location.href = h; else window.open(h, '_blank'); } }); }, 1000);
  }
  // libero: niente apertura, viaggi, schede o guida in corso, e Rigel tace
  _libero() { const a = this.app; return a.ready && a.ui && !document.hidden && !document.body.classList.contains('intro') && !(a.intro && a.intro.active) && !a.panels.any && a.ui.sheetState === 'closed' && !(a.tours && a.tours.active) && !(a.sky && a.sky.active) && !(a.coach && a.coach.root) && leggi('kosmico.coach') === '1' && !(a.rigel && a.rigel.speaking); }
  _ora() {
    const a = this.app; if (!document.hidden) this.visto += 3;
    if (CASA) { if (!this._libero()) return; clearInterval(this._t); const b = document.getElementById('is-ospite'); if (b && b._detto) return; if (ANDROID) a.panels.toast(T(`Sei dentro ${CASA}: in Chrome puoi tenere Kosmico fra le tue app.`, `You are inside ${CASA}: in Chrome you can keep Kosmico among your apps.`), 9000, { label: T('Apri', 'Open'), run: () => apriInChrome((x) => a.panels.toast(x, 7000)) }); else a.panels.toast(aMano(), 8000); return; }
    if (leggi('kosmico.tieni') === '1') { clearInterval(this._t); return; }
    const daApp = !!window.__casa && window.__casa.arrivo === 'app';      // aveva già l'app, dal vecchio indirizzo: glielo si propone subito
    if (!a.installPrompt || this.visto < (daApp ? 9 : 150) || !this._libero()) return; clearInterval(this._t); segna('kosmico.tieni');
    a.panels.toast(daApp ? T('Kosmico adesso è qui. Vuoi tenerlo fra le tue app? Poi puoi togliere l’icona di prima.', 'Kosmico lives here now. Keep it among your apps? Then you can remove the old icon.') : T('Vuoi tenere Kosmico fra le tue app? Funziona anche senza rete.', 'Keep Kosmico among your apps? It works offline too.'), daApp ? 20000 : 12000, { label: T('Installa', 'Install'), run: () => installa(a) });
  }
}
