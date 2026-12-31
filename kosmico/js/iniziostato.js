// Lo stato della scena per «Come è nato l'universo»: che cosa si vede, e quanto. Lo cambia nel tempo iniziodati.js, lo disegna inizioscena.js.
export const VUOTO = {
  inf: 0, zoom: 0, trem: 0,                       // inflazione: forza, quante volte è raddoppiato, tremolio
  neb: 0, T: 3000, muro: 0, onde: 0, rs: 0,       // nebbia: densità, gradi, da dove comincia; onde sonore: forza e raggio
  cmb: 0, cmbr: 0, fondo: 0, lampo: 0, buio: 0,   // mappa della prima luce: quanto, e se color brace (1) o in falsi colori (0); chiarore del fondo; lampo; buio
  rete: 0, gal: 0, a: 1, S: 1, ion: 0, vecchie: 0, dop: 0, vel: 0.012,      // rete e galassie; a: quale istante della simulazione; S: quanto è dilatato ciò che si vede; dop: tinta della fuga (>0) o dell'avvicinarsi (<0)
  part: 0, legq: 0, legn: 0, anti: 0, pvel: 1,    // particelle; quark legati; nuclei fatti; annichilazioni; velocità
  ogg: 0, strap: 0, oggd: 1, oggy: 0,             // l'oggetto da vicino: luce, strappo, distanza, altezza
  cad: 0, cadw: -30, cadl: 1, cadg: 0, cadd: 1, cadn: 1, cads: 0, cadz: 6,      // la caduta in un buco nero e l'uscita da un buco bianco: quanto si vede; che ora segna l'orologio di chi cade (0: è al centro); quanto è larga la lente; di quanto ci si è voltati; il disco di gas; la nebbia del cielo nuovo; gli anelli di cui sarebbe fatto lo spazio, e quanto sono ingranditi
  cle: 0, clef: 0, cler: 0, cled: 4,              // la clessidra di stelle: luce, sabbia già scesa, quanto è girata, distanza
  bolle: 0, bolt: 0, brane: 0, branh: 1, vuo: 0, vuor: 0,       // bolle: luce ed età; membrane: luce e distanza; parete del vuoto: luce e raggio
};
