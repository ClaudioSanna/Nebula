// «Chiedi a Rigel»: il pannello (domanda scritta o a voce, risposta, voce registrata). Come si capisce la domanda: askcore.js.
import { el } from './util.js';
import { ICONS } from './icons.js';
import { tr, getLang } from './i18n.js';
import { pill } from './kit.js';
import { rigelAvatar } from './hub.js';
import { norm, ngrams, keywords, intentOf, pick, pickNascita, CONCETTI, NASCITA } from './askcore.js';
import { blocchi, speakable } from './voci.js';
import { quantita, risposta, daiDati, paragrafo, breve, con } from './asknum.js';
const Maiu = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ------------------------------------------------------------------------------------- l'interfaccia
const ESEMPI = ['Cosa c’era prima del Big Bang?', 'Perché il Sole brilla?', 'Cos’è un buco nero?', 'Come si è formata la Luna?', 'Che cosa significa Betelgeuse?', 'Chi scoprì Nettuno?', 'Quanto è grande Giove?'];

export class Ask {
  constructor(app) { this.app = app; this.panel = null; this.last = null; }
  get lang() { return getLang(); }

  open(q, listen = false) {
    const app = this.app;
    this.panel = app.panels.open({
      id: 'ask', title: { it: 'Chiedi a Rigel', en: 'Ask Rigel' }, sub: { it: 'Una domanda, scritta o a voce: ti rispondo con ciò che c’è nelle schede.', en: 'A question, typed or spoken: I answer from what the cards say.' }, icon: 'sparkle', hue: 205, cls: 'ask',
      onClose: () => { this._stopMic(); this._detto = 0; if (this._aiAudio) { this._aiAudio.pause(); this._aiAudio = null; } if (this.app.rigel && this.app.rigel._cur && this.app.rigel._cur.id === 'ask') this.app.rigel.stop(); this.panel = null; },
      build: (box) => this._build(box, q, listen),
    });
  }

  _build(box, q0, listen) {
    const it = this.lang === 'it';
    const form = el('form', { class: 'ask-form', onsubmit: (e) => { e.preventDefault(); this.ask(inp.value); } });
    const inp = el('input', { class: 'kp-input ask-q', type: 'text', enterkeyhint: 'send', placeholder: it ? 'Chiedi qualcosa…' : 'Ask something…', 'aria-label': it ? 'La tua domanda' : 'Your question', autocomplete: 'off', spellcheck: 'false' });
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.status = el('p', { class: 'q-status', hidden: true, role: 'status', 'aria-live': 'polite' });
    const mic = SR ? el('button', { class: 'ib ask-mic', type: 'button', html: ICONS.mic, 'aria-label': it ? 'Chiedi con la voce' : 'Ask by voice', onclick: () => (this._rec ? this._stopMic() : this._startMic(SR, inp)) }) : '';
    this.mic = mic;
    form.append(inp, mic, el('button', { class: 'ib ask-go', type: 'submit', html: ICONS.right || '→', 'aria-label': it ? 'Chiedi' : 'Ask' }));
    this.out = el('div', { class: 'ask-out', 'aria-live': 'polite' });
    const chips = el('div', { class: 'ask-ex' }, ...ESEMPI.map((s) => el('button', { class: 'pill', type: 'button', onclick: () => { inp.value = s; this.ask(s); } }, s)));
    box.append(form, this.status, chips, this.out,
      el('p', { class: 'kp-note' }, it ? 'Rigel risponde con i testi e i numeri delle schede: se la domanda va oltre, te lo dice. Dove la sua voce è registrata, ti legge la risposta.' : 'Rigel answers only with what the cards say: if a question goes beyond them, he says so. Where his voice is recorded, he reads the answer.'));
    if (this.lang !== 'it') this.out.append(el('p', { class: 'kp-note' }, 'Ask Rigel understands Italian only, for now.'));
    if (q0) { inp.value = q0; this.ask(q0); } else if (listen && SR) this._startMic(SR, inp);
    else setTimeout(() => inp.focus({ preventScroll: true }), 60);
  }

  // il microfono: lo stesso riconoscimento della ricerca (si ferma Rigel prima, per non farlo entrare nel microfono)
  _stopMic() { const r = this._rec; this._rec = null; if (this.mic && this.mic.classList) { this.mic.classList.remove('on'); } if (r) { try { r.abort(); } catch (e) { /* niente */ } } }
  _say(txt) { if (this.status) { this.status.hidden = !txt; this.status.textContent = txt || ''; } }
  _startMic(SR, inp) {
    const it = this.lang === 'it', rg = this.app.rigel; if (rg) rg.stop();
    if (navigator.onLine === false) { this._say(it ? 'La ricerca vocale ha bisogno della rete.' : 'Voice needs a connection.'); return; }
    const r = new SR(); r.lang = it ? 'it-IT' : 'en-US'; r.interimResults = true; r.continuous = false;
    let final = null, err = null;
    r.onresult = (ev) => { const res = ev.results[ev.results.length - 1]; inp.value = res[0].transcript; if (res.isFinal) final = res[0].transcript; };
    r.onerror = (ev) => { err = ev.error; };
    r.onend = () => {
      if (this._rec !== r) return; this._stopMic();
      if (final) { this._say(''); this.ask(final); return; }
      this._say(err === 'not-allowed' || err === 'service-not-allowed' ? (it ? 'Il microfono è bloccato: consentilo dalle impostazioni del sito (lucchetto accanto all’indirizzo).' : 'The microphone is blocked: allow it in the site settings.')
        : err === 'network' ? (it ? 'La ricerca vocale ha bisogno della rete.' : 'Voice needs a connection.') : err && err !== 'no-speech' && err !== 'aborted' ? (it ? 'Il microfono non è partito. Riprova.' : 'The microphone did not start. Try again.') : (it ? 'Non ho sentito nulla. Riprova.' : 'I heard nothing. Try again.'));
    };
    try { r.start(); } catch (e) { this._say(it ? 'Il microfono non è partito. Riprova.' : 'The microphone did not start.'); return; }
    this._rec = r; this.mic.classList.add('on'); this._say(it ? 'Ti ascolto…' : 'Listening…');
  }

  // trova il soggetto: prima un nome nel catalogo, poi un concetto, poi quello che hai davanti
  async subjectOf(q) {
    const app = this.app, cat = app.catalog || app.cat, n = norm(q), concetto = (x) => { if (!x) return null; const ent = x[1].map((id) => cat.get(id)).find(Boolean); return ent ? { ent, name: '', via: 'concept', label: x[2], sec: x[3] || '' } : null; };
    const preciso = concetto(CONCETTI.find((x) => x.length > 3 && x[0].test(n))); if (preciso) return preciso;
    for (const g of ngrams(q)) {
      for (const probe of [g, g.charAt(0).toUpperCase() + g.slice(1)]) {
        const hit = cat.search(probe, 6).find((e) => ((e.keys || []).includes(g) || norm(breve(tr(e.name))) === g) && e.kind !== 'constellation');
        if (hit) return { ent: hit, name: g, via: 'name' };
      }
    }
    const generale = concetto(CONCETTI.find((x) => x[0].test(n))); if (generale) return generale;
    const sel = app.ui && app.ui.selEnt; if (sel && /\b(e|lui|lei|questo|questa|qui|ci|suo|sua|esso)\b/.test(n + ' ')) return { ent: sel, name: '', via: 'selected' };
    if (sel && !ngrams(q).length) return { ent: sel, name: '', via: 'selected' };
    return null;
  }

  async ask(raw) {
    const q = String(raw || '').trim(); if (!q) return;
    const app = this.app, it = this.lang === 'it', out = this.out;
    if (app.rigel) app.rigel.stop();
    this._detto = 0;                                                         // una voce ancora in arrivo per la domanda di prima non deve partire
    if (this._aiAudio) { this._aiAudio.pause(); this._aiAudio = null; }
    out.innerHTML = ''; this.last = q;
    const wrap = el('div', { class: 'ask-a' });
    out.append(el('p', { class: 'ask-you' }, q), wrap);
    const say = (kids, extra = []) => { wrap.append(el('div', { class: 'ask-row' }, rigelAvatar(40), el('div', { class: 'ask-txt' }, ...kids)), ...extra); };
    if (/\b(dove (siamo|sono|mi trovo))\b/.test(norm(q))) { this.panel && this.panel.close(); app.rigel.tellHere(); return; }
    if (!it) { say([el('p', {}, 'For now I understand questions in Italian only.')]); return; }
    const nn = norm(q), teoria = app.inizio && NASCITA.find((x) => x[0].test(nn)); if (teoria && await this._nascita(q, teoria, wrap, say)) return;
    const sub = await this.subjectOf(q);
    if (!sub) { if (!(await this._ai(q, [], wrap, null, say))) say(this._uncovered(q)); return; }
    const intent = intentOf(q);
    let card, nodes, m = null;
    try {
      const [{ composeCard, renderCard }, { misure }] = await Promise.all([import('./cards.js'), import('./cardsauto.js')]);
      if (intent === 'numbers') m = misure(app, sub.ent, app.world.get(sub.ent.id));
      card = await composeCard(app, sub.ent, null);
      if (card.auto && intent !== 'numbers') {
        if (!(await this._ai(q, [tr(card.lead)].filter(Boolean), wrap, sub.ent, say))) say([el('p', {}, `${Maiu(con('di', tr(sub.ent.name)))} non ho ancora un testo scritto a mano, quindi non so risponderti bene. Posso però portarti lì.`)], [this._buttons(sub.ent)]);
        return;
      }
      const root = renderCard(card), rg = app.rigel;
      nodes = (rg ? rg.cardNodes(root) : []).map((x) => { const w = x.sec === 'etym' && x.n.closest('.etym'), b = w && w.querySelector('.etym-word b'); return { sec: x.sec, text: x.n.textContent.replace(/\s+/g, ' ').trim(), ...(b ? { word: b.textContent.trim() } : {}) }; });
    } catch (e) { say([el('p', {}, 'Non riesco ad aprire la scheda adesso. Riprova.')]); return; }
    const name = tr(sub.ent.name); let r = pick(nodes, q, sub.name || name, intent, sub.sec);
    const lead = sub.via === 'concept' ? [el('p', { class: 'ask-note' }, `${Maiu(sub.label)}? Te lo racconto ${con('con', name)}.`)] : [];
    if (r.kind === 'numbers') {
      // la grandezza chiesta, in una frase: prima dalle misure del corpo, poi dai dati chiave della scheda; se il numero non c'è, il paragrafo che ne parla
      const che = quantita(q), IT = (l) => (l || []).map((x) => ({ v: tr(x.v), l: tr(x.l) }));
      const frasi = che && ((m && risposta(che, m, breve(name), IT(card.numbers))) || daiDati(che, sub.ent.id === 'sun' ? [] : IT(card.facts), IT(card.numbers), breve(name)));
      if (frasi) { this._dico(q, frasi, lead, nodes, wrap, sub.ent, say); return; }
      const par = che ? paragrafo(che, nodes) : null;
      r = par ? { kind: 'answer', paras: [par] } : che ? { kind: 'none', paras: [] } : pick(nodes, q, sub.name || name, null);
    }
    if (r.kind === 'none') {
      if (await this._ai(q, nodes.filter((x) => x.sec !== 'title').map((x) => x.text), wrap, sub.ent, say)) return;
      say([...lead, el('p', {}, `Non ho una risposta scritta a questa domanda. Nella scheda ${con('di', name)} non trovo niente che la riguardi.`), ...(r.paras[0] ? [el('p', { class: 'ask-note' }, 'Ti racconto invece com’è fatto:'), el('p', {}, r.paras[0].text)] : [])], [this._buttons(sub.ent)]); return;
    }
    const texts = r.paras.map((x) => x.text), body = r.paras.map((x) => el('p', {}, x.word ? el('b', {}, x.word + ' · ') : '', x.text));
    const list = texts.flatMap((t) => blocchi(t));
    const rg = app.rigel; if (rg) await rg.cardsReady();
    const can = rg && rg.audio && rg.hasRecording(list);
    const hl = (i) => { body.forEach((p) => p.classList.remove('rg-read')); };
    const play = () => { if (rg._speaking && rg._cur && rg._cur.id === 'ask') rg.stop(); else rg.say(list, { id: 'ask', hl }); };
    const listen = can ? el('button', { class: 'btn rg-listen', 'data-rg-listen': 'ask', onclick: play, html: ICONS.volume + '<span>Ascolta</span>' }) : '';
    const more = pill({ it: 'Spiegami meglio', en: 'Explain more' }, 'sparkle', () => { more.remove(); this._meglio(q, nodes.filter((x) => x.sec !== 'title').map((x) => x.text), wrap, sub.ent, say); });
    say([...lead, ...body], [el('div', { class: 'kp-row' }, listen, more, ...this._buttons(sub.ent).children)]);
    if (rg && rg._syncButtons) rg._syncButtons();
    if (can) rg.say(list, { id: 'ask', hl });
  }

  // la nascita dell'universo: rispondono i testi delle teorie (iniziodati.js), e il film si guarda subito, dal capitolo che ne parla
  async _nascita(q, [, id, da, altre = []], wrap, say) {
    let D; try { D = await import('./iniziodati.js'); } catch (e) { return false; }
    const t = D.teoria(id), par = pickNascita(t, q, da), cap = par.find((x) => x.i !== undefined), apri = (k, x) => { this.panel && this.panel.close(); setTimeout(() => this.app.inizio.apri(k, x), 60); }, tutto = [t.in, ...t.dice, ...t.pro, ...t.contro, t.stato].map((x) => x.it);
    const more = pill({ it: 'Spiegami meglio', en: 'Explain more' }, 'sparkle', () => { more.remove(); this._meglio(q, [...par.map((x) => x.text), ...tutto], wrap, null, say); });
    const rg = this.app.rigel, voce = par.map((x) => ({ t: x.text })); await rg.cardsReady(); const ascolta = rg.audio ? rg.tasto(voce, 'ask', true) : '';       // queste risposte sono tutte registrate
    say(par.map((x) => el('p', {}, x.text)), [el('div', { class: 'kp-row' }, ascolta, pill(cap ? 'Guardalo nel film' : 'Guarda il film', 'play', () => apri(id, cap ? [cap.i] : true), 'primary'), more),
      ...(altre.length ? [el('p', { class: 'ask-note' }, 'Oppure guarda:'), el('div', { class: 'kp-row' }, ...altre.map((k) => pill(tr(D.teoria(k).nome), 'inizio', () => apri(k, false))))] : [])]);
    rg._syncButtons(); if (ascolta) rg.leggi(voce, 'ask'); return true;
  }

  // «Spiegami meglio»: se la risposta non arriva lo si dice, invece di lasciare il tasto senza effetto
  async _meglio(q, ctx, wrap, ent, say) { if (!(await this._ai(q, ctx, wrap, ent, say))) say([el('p', {}, 'Adesso non riesco a spiegarlo meglio: la connessione con la mia memoria più grande non risponde. Riprova tra un po’, o apri la scheda.')]); }
  // una risposta breve composta ora (un numero e un paragone): la dice la voce di Rigel, fatta al momento
  _dico(q, frasi, lead, nodes, wrap, ent, say) {
    const text = frasi.join(' '), listen = el('button', { class: 'btn rg-listen', type: 'button', html: ICONS.volume + '<span>Ascolta</span>', onclick: () => this._speak(speakable(text), listen) });
    const more = pill({ it: 'Spiegami meglio', en: 'Explain more' }, 'sparkle', () => { more.remove(); this._meglio(q, [text, ...nodes.filter((x) => x.sec !== 'title').map((x) => x.text)], wrap, ent, say); });
    say([...lead, ...frasi.map((t) => el('p', {}, t))], [el('div', { class: 'kp-row' }, listen, more, ...this._buttons(ent).children)]);
    this._speak(speakable(text), listen);
  }

  // ------------------------------------------------------------------------------------- risposte libere (IA)
  // Quando le schede non rispondono, o si chiede di spiegare meglio: la funzione online (api/ask.js, Gemini) risponde appoggiandosi ai testi delle schede.
  // L'indirizzo è lo stesso sito; se il sito sta altrove (GitHub Pages) lo dice <meta name="kosmico-api" content="https://…">.
  // Ritorna true se ha scritto qualcosa (la risposta, o il perché non può), false se il servizio non c'è: allora si usa il «non so» di sempre.
  get _api() { const m = document.querySelector('meta[name="kosmico-api"]'); return ((m && m.content) || '').replace(/\/$/, ''); }
  async _ai(q, ctx, wrap, ent, say) {
    const hold = el('div', { class: 'ask-row' }, rigelAvatar(40), el('div', { class: 'ask-txt' }, el('p', { class: 'ask-note' }, 'Ci penso un momento…')));
    wrap.append(hold);
    let res = null, code = 0;
    try {
      const r = await fetch(this._api + '/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, ctx }), signal: AbortSignal.timeout(30000) });
      code = r.status; if (r.ok) res = await r.json(); else { try { res = await r.json(); } catch (e) { /* niente */ } }
    } catch (e) { code = 0; }
    hold.remove();
    if (code === 200 && res && res.text) {
      const text = res.text, body = text.split(/\n{2,}/).map((t) => el('p', {}, t.trim())).filter((p) => p.textContent);
      const listen = el('button', { class: 'btn rg-listen', type: 'button', html: ICONS.volume + '<span>Ascolta</span>' });
      listen.onclick = () => this._speak(text, listen);
      say([el('p', { class: 'ask-note' }, 'Risposta scritta ora dall’IA, non dalle schede: per i dettagli esatti guarda la scheda.'), ...body], [el('div', { class: 'kp-row' }, listen, ...(ent ? this._buttons(ent).children : []))]);
      return true;
    }
    if (code === 429) { say([el('p', {}, 'Per ora ho risposto a troppe domande libere: riprova tra un po’.')]); return true; }
    if (code === 402) { say([el('p', {}, 'Le risposte libere sono in pausa per oggi. Le schede però le trovi sempre.')], ent ? [this._buttons(ent)] : []); return true; }
    return false;                                                            // servizio non attivo o rete assente: si torna al «non so»
  }
  // la voce della risposta nuova: la stessa voce di Rigel, fatta al momento (api/speak.js); un solo audio alla volta
  async _speak(text, btn) {
    const lab = (t) => { btn.innerHTML = ICONS.volume + `<span>${t}</span>`; };
    if (this._aiAudio) { const a = this._aiAudio; this._aiAudio = null; a.pause(); if (btn.dataset.on) { btn.dataset.on = ''; lab('Ascolta'); return; } }
    if (this.app.rigel) this.app.rigel.stop();
    const mio = this._detto = (this._giro = (this._giro || 0) + 1);           // se intanto si chiude il pannello o si fa un'altra domanda, questa voce non parte
    btn.dataset.on = '1'; lab('Preparo la voce…'); btn.disabled = true;
    try {
      let blob = this._voci && this._voci.get(text);                           // già sentita in questa visita: non si chiede due volte
      if (!blob) {
        const r = await fetch(this._api + '/api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(60000) });
        if (!r.ok) throw new Error(String(r.status));
        blob = await r.blob(); this._voci = this._voci || new Map(); this._voci.set(text, blob); if (this._voci.size > 12) this._voci.delete(this._voci.keys().next().value);
      }
      if (this._detto !== mio) { btn.disabled = false; btn.dataset.on = ''; lab('Ascolta'); return; }
      const url = URL.createObjectURL(blob), a = new Audio(url); if (this.app.rigel) a.volume = this.app.rigel.forza;
      try { a.preservesPitch = true; a.playbackRate = (this.app.rigel && this.app.rigel.cfg && this.app.rigel.cfg.rate) || 0.88; } catch (e) { /* niente */ }
      const end = () => { btn.dataset.on = ''; lab('Ascolta'); URL.revokeObjectURL(url); if (this._aiAudio === a) this._aiAudio = null; };
      a.onended = end; a.onerror = end; this._aiAudio = a; btn.disabled = false; lab('Ferma');
      await a.play();
    } catch (e) { btn.disabled = false; btn.dataset.on = ''; lab('Ascolta'); if (this._detto === mio && this.status && this.status.isConnected) this._say('La voce non è disponibile adesso.'); }
  }
  _buttons(ent) {
    const ui = this.app.ui;
    return el('div', { class: 'kp-row' },
      pill({ it: 'Apri la scheda', en: 'Open the card' }, 'book', () => { this.panel && this.panel.close(); const o = this.app.catalog.ensure(ent.id); if (o) { ui.select(o, ent); ui.openSheet(); } }),
      pill({ it: 'Vai lì', en: 'Go there' }, 'target', () => { this.panel && this.panel.close(); ui.goEntity(ent); }, 'primary'));
  }
  // domanda fuori dalle schede: lo si dice, e si propone ciò che c'è
  _uncovered(q) {
    const near = [];
    for (const k of keywords(q)) for (const e of this.app.catalog.search(k, 3)) if (!near.includes(e) && e.kind !== 'constellation' && near.length < 4) near.push(e);
    const kids = [el('p', {}, 'Su questo non ho una risposta scritta, e preferisco non inventarla.'), el('p', { class: 'ask-note' }, 'Posso rispondere su ciò che raccontano le schede: pianeti, lune, stelle, nebulose, la Via Lattea, la nascita dell’universo… Prova con il nome di uno di questi, per esempio «Perché Marte è rosso?».')];
    if (near.length) kids.push(el('div', { class: 'kp-row' }, ...near.map((e) => pill(tr(e.name), 'target', () => this.ask(tr(e.name))))));
    return kids;
  }
}
