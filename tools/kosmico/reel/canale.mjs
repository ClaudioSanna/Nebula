// Il piano del canale YouTube: che cosa c'è scritto attorno a ogni video lungo. Regole e consegna: docs/kosmico-youtube.md
// `titolo` al massimo 100 caratteri (sul telefono se ne leggono una cinquantina); le prime due righe del `testo` sono quelle che si vedono prima di «altro»; `capitoli`: secondi e nome, il primo a zero, ognuno di almeno dieci secondi; `parola`: da dove viene una parola del video; `vero`: che cosa è misurato e che cosa è disegnato, con i crediti che le licenze chiedono.
import { PIANO } from './piano.mjs';
const CHIUSA = 'La voce di Rigel è sintetica. La musica la compone Kosmico.\n\nIllùminati d’immenso.', INVITO = 'Esploralo tu, gratis, dal browser: https://kosmico.app';
export const CANALE = [
  { id: 'bordo', titolo: 'Dalla Terra al bordo dell’universo, in una sola ripresa', categoria: '28', testo: `Si parte da sopra la Sardegna e ci si allontana senza mai staccare: la Luna, Saturno, le stelle vicine, la Via Lattea, Andromeda, fino alla prima luce che abbia mai viaggiato. E un passo oltre, dove i dati finiscono e cominciano le ipotesi.

${INVITO}

Il numero in basso a sinistra dice quanto tempo ci mette la luce a tornare a casa.`,
    capitoli: [[0, 'Casa'], [13, 'Ci allontaniamo: la Luna'], [25, 'Otto minuti: il Sole, Saturno, Nettuno'], [47, 'Quattro anni: le stelle vicine'], [66, 'Ventiseimila anni: la Via Lattea'], [80, 'Due milioni e mezzo di anni: Andromeda'], [97, 'Laniakea, cielo immenso'], [114, 'La rete cosmica'], [134, 'La prima luce'], [150, 'Tutto ciò che possiamo vedere'], [167, 'Da qui, ipotesi'], [182, 'Forse altri universi'], [195, 'Casa']],
    dietro: ['Perché proprio quel momento', 'È l’11 febbraio 2027, le 15:44: in quell’istante la galassia di Andromeda passa quasi esattamente sopra la Sardegna. Salendo dritti da casa, si va verso di lei.'],
    parola: ['universo', 'dal latino universus, «tutto insieme». Alla lettera è «voltato in uno»: unus, «uno», più versus, «voltato», da vertere.'],
    vero: 'I pianeti e la Luna sono dove li mette il calcolo delle orbite (NASA/JPL, Astronomy Engine). Le stelle vicine sono al loro posto (catalogo HYG v4.1, CC BY-SA 4.0). Le galassie più brillanti sono misurate una per una (DESI Data Release 1, DESI Collaboration 2025, CC BY 4.0; OpenNGC, CC BY-SA 4.0); le più tenui sono un riempimento calcolato. La prima luce è la mappa vera del satellite WMAP (NASA / WMAP Science Team). La Via Lattea e Andromeda viste da fuori sono disegni fatti su misure pubblicate. Oltre l’orizzonte ci sono solo ipotesi: per questo i contorni sono tratteggiati. Superfici della Terra e della Luna: NASA 3D Resources. Saturno e i suoi anelli: Solar System Scope (CC BY 4.0).',
    tag: '#universo #astronomia #spazio' },
];
// Gli Shorts: gli stessi reel della pagina Instagram, rimontati con la chiusa di YouTube (`gira.cjs monta <reel> --youtube`). Qui il titolo; la descrizione è quella del piano, senza «link in bio». Negli Shorts gli indirizzi non si possono toccare: kosmico.app deve essere facile da scrivere
export const CORTI = { trailer: 'Dalla Sardegna al bordo dell’universo in 20 secondi', ombra: 'Non è il buco nero: è la sua ombra', corona: 'Il 2 agosto 2027 la Luna spegnerà il Sole', altare: 'Per secoli è sembrato una collina: Monte d’Accoddi', albe: 'Sedici albe al giorno, sulla Stazione Spaziale', disastro: '«Disastro» è una parola che viene dal cielo', croce: 'Quando dalla Sardegna si vedeva la Croce del Sud', anelli: 'Quanto sono spessi gli anelli di Saturno?', terra: 'Terra vuol dire «asciutta»', polvere: 'Di che cosa sei fatto? Di stelle', nurra: 'Una stella larga da Sassari ad Alghero', pianeta: 'Pianeta vuol dire «vagabondo»', galassia: 'C’è del latte nella parola «galassia»', andromeda: 'Questa luce è partita prima di noi', betelgeuse: 'Un giorno questa stella esploderà', polare: 'La Stella Polare un tempo era un’altra', luna: 'La Luna è nata da uno scontro' };
// dove le parole di Instagram non vanno bene (il trailer dice «è su YouTube»), se ne scrivono altre. In YouTube Studio, a mano: Short, Modifica, Video correlato, e si sceglie il film
const ALTRE = { trailer: `Il viaggio intero è qui sul canale: «${CANALE[0].titolo}», tre minuti e mezzo.

Il numero in alto dice quanto ci mette la luce a tornare a casa: poco più di un secondo dalla Luna, un’ora e 23 minuti da Saturno. La prima luce, quella che si vede alla fine, è in viaggio da 13,8 miliardi di anni.

«Trailer» viene dall’inglese to trail, «venire dietro»: i primi si proiettavano in coda al film, non prima.

Per fare il viaggio col dito, alla velocità che vuoi, c’è Kosmico: gratis su kosmico.app` };
export const corto = (id) => {
  const p = PIANO.find((q) => q.id === id), v = ALTRE[id] || p.testo.replace(/ A noi, per cominciare l’anno nuovo.*$|\n+A noi, per cominciare l’anno nuovo.*$/s, '').replace(/(gratis),? (?:il )?link (?:è )?in bio/i, '$1 su kosmico.app').replace(/: il link è in bio/, ', gratis su kosmico.app').replace(/Il link è in bio/, 'Gratis su kosmico.app');
  return { id, titolo: CORTI[id], testo: [v.includes('kosmico.app') ? v : v + '\n\nEsploralo gratis su kosmico.app.', [p.crediti, 'La voce di Rigel è sintetica.'].filter(Boolean).join(' '), p.tag].join('\n\n') };
};
const min = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const descrizione = (v) => [v.testo, 'CAPITOLI\n' + v.capitoli.map(([s, n]) => `${min(s)} ${n}`).join('\n'), v.dietro && v.dietro[0].toUpperCase() + '\n' + v.dietro[1], v.parola && `DA DOVE VIENE LA PAROLA\n${v.parola[0][0].toUpperCase() + v.parola[0].slice(1)}: ${v.parola[1]}`, 'CHE COSA È VERO\n' + v.vero, CHIUSA, v.tag].filter(Boolean).join('\n\n');
// `node tools/kosmico/reel/canale.mjs [video]`: titolo e descrizione pronti da copiare, con i controlli
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const v of CANALE.filter((q) => !process.argv[2] || q.id === process.argv[2])) { const d = descrizione(v), c = v.capitoli, no = [v.titolo.length > 100 && 'titolo lungo', d.length > 5000 && 'descrizione lunga', /[<>]/.test(d + v.titolo) && 'segni < > vietati', (c[0][0] !== 0 || c.length < 3 || c.some(([s], i) => i && s - c[i - 1][0] < 10)) && 'capitoli'].filter(Boolean); console.log(`--- ${v.id}  titolo ${v.titolo.length}, descrizione ${d.length} caratteri${no.length ? '  DA CORREGGERE: ' + no.join(', ') : '  a posto'}\n${process.argv[2] ? v.titolo + '\n\n' + d + '\n' : ''}`); }
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) for (const id of Object.keys(CORTI).filter((q) => !process.argv[2] || q === process.argv[2])) { const c = corto(id), no = [c.titolo.length > 60 && 'titolo lungo', / bio\b/.test(c.testo) && 'bio', /[<>]/.test(c.testo + c.titolo) && 'segni < > vietati'].filter(Boolean); console.log(`--- short ${id}  titolo ${c.titolo.length}, testo ${c.testo.length}${no.length ? '  DA CORREGGERE: ' + no.join(', ') : ''}  ${c.titolo}${process.argv[2] ? '\n' + c.testo : ''}`); }
