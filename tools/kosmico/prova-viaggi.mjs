#!/usr/bin/env node
/* I viaggi costruiti da chi usa l'app, solo i dati: quelli salvati da una versione vecchia si rileggono, nomi e misure restano nei limiti, il link porta tutto e lo capisce anche chi non ha ancora aggiornato.
 * Uso: node tools/kosmico/prova-viaggi.mjs
 */
import { MAX, SIMBOLI, PASSI, uid, tintaNuova, pulisci, rileggi, nomeAuto, nomeDi, tappeInFila, durata, codifica, decodifica } from '../../kosmico/js/mieiviaggi.js';
import { readFileSync } from 'node:fs';
let male = 0; const ok = (c, m, nota = '') => { if (!c) male++; console.log((c ? '  ok  ' : '  NO  ') + m + (c ? '' : '  → ' + nota)); };
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const T1 = { to: 'earth', dist: 0.0004, yaw: 0.6, pitch: 0.3, nm: 'Terra', it: 'La Terra.' }, T2 = { to: 'moon', dist: 0.0001, yaw: -0.2, pitch: 0.1, nm: 'Luna', it: 'La Luna.', jd: 2461000.25, con: 1 }, T3 = { to: 'saturn', nm: 'Saturno', it: 'Gli anelli.', en: 'The rings.', cap: '1610' };

console.log('memoria del telefono');
const vecchi = rileggi(JSON.stringify([{ id: 'my-a', name: 'Il mio viaggio', steps: [T1, T2] }, { id: 'my-b', name: 'Compleanno di mamma', steps: [T1] }, { id: 'my-c', name: 'My journey', steps: [T1, T2, T1] }]));
ok(vecchi.length === 3 && vecchi[1].name === 'Compleanno di mamma', 'i viaggi di prima ci sono tutti, con i nomi scelti');
ok(nomeDi(vecchi[0], 'it') === 'Terra → Luna' && nomeDi(vecchi[2], 'it') === 'Terra, andata e ritorno', 'quelli chiamati «Il mio viaggio» prendono il nome dalle tappe', nomeDi(vecchi[0], 'it'));
ok(new Set(vecchi.map((t) => t.hue)).size === 3 && vecchi.every((t) => t.icon === SIMBOLI[0]), 'ognuno ha un colore diverso');
ok(uguali(vecchi[0].steps[1], { to: 'moon', nm: 'Luna', dist: 0.0001, yaw: -0.2, pitch: 0.1, jd: 2461000.25, con: 1, it: 'La Luna.' }), 'le tappe restano com’erano (vista, data, costellazioni, testo)');
ok(uguali(rileggi(JSON.stringify(vecchi)), vecchi), 'riletti due volte restano uguali');
ok(nomeDi(pulisci({ v: 2, id: 'x', name: 'Il mio viaggio', steps: [T1] }), 'it') === 'Il mio viaggio', 'chi oggi scrive «Il mio viaggio» lo trova scritto così');
for (const [m, j] of [['niente', null], ['testo rotto', '{oops'], ['un oggetto', '{"a":1}'], ['pezzi senza senso', '[null,3,"x",{"id":"z"},{"id":"q","steps":"no"}]']]) ok(uguali(rileggi(j), []), `memoria con ${m}: elenco vuoto, nessun errore`);

console.log('misure e contenuti');
const enorme = pulisci({ id: 'e', name: 'n'.repeat(500), desc: 'd\n'.repeat(500), hue: 725.4, icon: 'nonesiste', pace: 'prestissimo', steps: Array.from({ length: 200 }, () => ({ ...T1, it: 'x'.repeat(5000), cap: 'c'.repeat(200) })) });
ok(enorme.name.length === MAX.nome && enorme.desc.length <= MAX.desc && enorme.steps.length === MAX.tappe && enorme.steps[0].it.length === MAX.testo && enorme.steps[0].cap.length === MAX.scritta, 'nome, descrizione, testi, scritte e tappe restano nei limiti');
ok(enorme.hue === 5 && !enorme.icon && !enorme.pace, 'colore riportato nel cerchio; simbolo e passo sconosciuti ignorati', JSON.stringify([enorme.hue, enorme.icon, enorme.pace]));
ok(!pulisci({ id: 'k', pace: 'constructor', steps: [] }).pace && !pulisci({ id: 'k', pace: '__proto__', steps: [] }).pace, 'niente passi presi per sbaglio dal linguaggio');
ok(pulisci({ id: 'p', steps: [{ to: 'earth', dist: 1, yaw: NaN, pitch: 0 }, { to: '' }, { dist: 2 }, null] }).steps.length === 1, 'le tappe senza un corpo si scartano; una vista a metà diventa automatica');
ok(nomeAuto([], 'it') === 'Nuovo viaggio' && nomeAuto([], 'en') === 'New journey' && nomeAuto([T1], 'it') === 'Terra', 'nome di un viaggio vuoto o con una tappa');
ok(tappeInFila([T1, T2, T3, T1, T2, T3]) === 'Terra · Luna · Saturno · Terra · +2', 'le tappe in fila', tappeInFila([T1, T2, T3, T1, T2, T3]));
ok(durata([T1, T2], 'it') === 9 && durata([T1, T2], 'it', 'adagio') === 9 * PASSI.adagio, 'la durata segue il passo');
{ const l = []; for (let i = 0; i < 10; i++) l.push({ hue: tintaNuova(l) }); ok(new Set(l.map((x) => x.hue)).size === 10, 'dieci viaggi, dieci colori'); }
ok(new Set(Array.from({ length: 200 }, uid)).size === 200, 'ogni viaggio ha il suo codice');
const icone = readFileSync(new URL('../../kosmico/js/icons.js', import.meta.url), 'utf8'); ok(SIMBOLI.every((k) => new RegExp(`\\b${k}:`).test(icone)), 'ogni simbolo ha il suo disegno', SIMBOLI.filter((k) => !new RegExp(`\\b${k}:`).test(icone)).join());

console.log('il link');
const mio = pulisci({ v: 2, id: 'my-z', name: 'Notte di San Lorenzo ✨ «più su»', desc: 'Per Anna & Bruno <3', hue: 212, icon: 'heart', pace: 'adagio', music: 1, steps: [T1, T2, T3] });
const cod = codifica(mio, nomeDi(mio, 'it'), () => 0.0061234567), di = decodifica('#t=' + cod);
ok(/^[A-Za-z0-9_-]+$/.test(cod), 'solo caratteri che un indirizzo sopporta');
ok(di && di.id !== mio.id && uguali({ ...di, id: 0 }, { ...mio, id: 0 }), 'andata e ritorno: arriva tutto (nome, parole, colore, simbolo, passo, musica, scritte grandi, data)', JSON.stringify(di));
{ // come lo legge la versione 24: prime nove caselle di ogni tappa e il nome
  const j = JSON.parse(Buffer.from(cod.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  ok(j.n === mio.name && j.s.every((r) => typeof r[0] === 'string' && isFinite(r[1]) && r[1] > 0 && isFinite(r[2]) && isFinite(r[3]) && isFinite(r[4]) && Number.isInteger(r[5]) && typeof r[6] === 'string' && typeof r[7] === 'string' && typeof r[8] === 'string'), 'chi ha ancora la versione 24 lo legge: anche le tappe automatiche hanno una vista vera');
}
{ // e uno scritto dalla versione 24 si legge oggi
  const v24 = Buffer.from(JSON.stringify({ n: 'Il mio viaggio', s: [['earth', 0.0004, 0.6, 0.3, 0, 0, 'La Terra.', '', 'Terra'], ['moon', 0.0001, -0.2, 0.1, 2461000.25, 1, 'La Luna.', '', 'Luna']] })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), t = decodifica('t=' + v24);
  ok(t && t.steps.length === 2 && t.steps[1].jd === 2461000.25 && t.steps[1].con === 1 && nomeDi(t, 'it') === 'Terra → Luna', 'un link mandato da una versione vecchia si apre, con il nome preso dalle tappe');
}
for (const [m, h] of [['vuoto', ''], ['rotto', '#t=%%%'], ['senza tappe', '#t=' + Buffer.from('{"n":"x","s":[]}').toString('base64').replace(/=+$/, '')], ['con numeri falsi', '#t=' + Buffer.from('{"n":"x","s":[["earth","ciao",0,0]]}').toString('base64').replace(/=+$/, '')], ['di un altro tipo', '#b=earth']]) ok(decodifica(h) === null, `link ${m}: ignorato`);
console.log(male ? `\n${male} cose non vanno` : '\ntutto a posto'); process.exit(male ? 1 : 0);
