// Lo stato della scena per «Come è nato l'universo»: che cosa si vede, e quanto. Lo cambia nel tempo iniziodati.js, lo disegna inizioscena.js.
export const VUOTO = {
  inf: 0, zoom: 0, trem: 0,                       // inflazione: forza, quante volte è raddoppiato, tremolio
  neb: 0, T: 3000, muro: 0, onde: 0, rs: 0,       // nebbia: densità, gradi, da dove comincia; onde sonore: forza e raggio
  cmb: 0, cmbr: 0, fondo: 0, lampo: 0, buio: 0,   // mappa della prima luce: quanto, e se color brace (1) o in falsi colori (0); chiarore del fondo; lampo; buio
  rete: 0, gal: 0, a: 1, S: 1, ion: 0, vecchie: 0, dop: 0, vel: 0.012,      // rete e galassie; a: quale istante della simulazione; S: quanto è dilatato ciò che si vede; dop: tinta della fuga (>0) o dell'avvicinarsi (<0)
  part: 0, legq: 0, legn: 0, anti: 0, pvel: 1,    // particelle; quark legati; nuclei fatti; annichilazioni; velocità
  ogg: 0, strap: 0, oggd: 1, oggy: 0,             // l'oggetto da vicino: luce, strappo, distanza, altezza
  bolle: 0, bolt: 0, brane: 0, branh: 1, vuo: 0, vuor: 0,       // bolle: luce ed età; membrane: luce e distanza; parete del vuoto: luce e raggio
};
