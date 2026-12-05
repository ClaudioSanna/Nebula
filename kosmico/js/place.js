// Un "luogo" navigabile che non è un corpo del Sistema Solare: stella, struttura galattica, punto nello spazio.
export class Place {
  constructor(id, o = {}) {
    this.id = id;
    this.kind = o.kind || 'place';
    this.name = o.name || { it: id, en: id };
    this.dpos = o.dpos || [0, 0, 0];      // posizione di visualizzazione (km, eliocentrica, equatoriale J2000)
    this.drad = o.drad || 0;              // raggio (km): distanza minima di avvicinamento
    this.north = o.north || [0, 0, 1];
    this.importance = o.importance ?? 5;
    this.getPos = o.getPos || null;
    this.card = o.card || id;
    this.markerColor = o.markerColor || [0.8, 0.85, 1.0];
    Object.assign(this, o.extra || {});
  }
  update(k) { if (this.getPos) this.dpos = this.getPos(k); }
}
