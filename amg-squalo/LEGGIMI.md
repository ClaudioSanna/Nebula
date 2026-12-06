# Squalo · costruzione aurea

Ricostruzione dello squalo del logo (senza scritte e senza onda rossa) fatta **solo con archi di cerchio**,
tutti con raggio nella serie aurea. Non è un ricalco: ho misurato l'andatura delle curve dell'originale
(il dorso è quasi un unico arco di raggio ~750 px, il bordo della pinna ~600 px, le branchie archi piccoli e concentrici)
e l'ho rifatta con cerchi della serie, quindi pinna, testa, branchie e mandibola sono diverse dall'originale.

## File
- `squalo-aureo.svg` — lo squalo pulito: 4 tracciati (`pinna`, `corpo`, `mandibola`, `zanna`), nero, solo comandi ad arco. Si apre in Affinity con File › Apri.
- `squalo-aureo.png` — anteprima.
- `squalo-aureo-costruzione.svg` / `.png` — la tavola: cerchi, centri, punti di tangenza, scala dei raggi.
- `squalo.py` + `goldlib.py` — lo script che genera tutto (`python3 squalo.py`, servono `numpy` e `shapely`). I parametri sono in cima a `squalo.py`.

## La regola
**R(n) = 1000 ÷ φⁿ**, con φ = (1 + √5) ÷ 2 = 1,618034…

Serie dei raggi: **1000 · 618 · 382 · 236 · 146 · 90 · 56 · 34 · 21 · 13**

Si ottiene dividendo per φ oppure sottraendo: **R(n) − R(n+1) = R(n+2)** (1000 − 618 = 382, 618 − 382 = 236…).
Per questo due cerchi tangenti di livelli consecutivi hanno i centri distanti esattamente quanto il raggio successivo.

*Etimologia:* la lettera φ fu scelta ai primi del Novecento in onore di Fidia (Φειδίας), lo scultore del Partenone
(che lui abbia davvero usato questo rapporto è però discusso). «Aurea» e «sezione aurea» vengono dal latino *sectio aurea*;
Luca Pacioli la chiamò *Divina proportione* (1509).

## Come è costruito
- **Dorso**: una sola curva continua fatta da 4 cerchi tangenti internamente, T (R1) → B1 (R0) → B2 (R1) → B3 (R3). I loro centri distano sempre R2 = 382.
- **Mezzaluna del corpo**: dorso meno due «morsi» uguali, il ventre V (R1) e la bocca M (R1).
- **Pinna**: FL (R1) bordo d'attacco, FT (R4) bordo di fuga, FB concentrico al dorso e scostato di R8 = 21 (è la fessura bianca fra pinna e dorso).
- **Branchie**: 7 cerchi uguali (R5) in fila; i passi alternati sono R7 (bianco) e R8 (nero), e R7 + R8 = R6. Le lame nere sono tagliate da un cerchio concentrico alla bocca, più piccolo di R7.
- **Occhio**: vesica piscis, l'intersezione di due cerchi R4.
- **Pettorale**: R4 con R0. **Mandibola**: R3 con R0. **Zanna**: R5 con R3.

Gli angoli di tangenza (−116,6° · −85,4° · −80°) e i punti da cui passano gli archi (punta della pinna, coda, ecc.)
sono scelte di disegno: la serie aurea decide i raggi e i rapporti fra i cerchi, non ogni singola posizione.

## Tabella dei cerchi
Unità: px. Origine = angolo in alto a sinistra del disegno (961 × 421), y verso il basso.
In Affinity: ellisse con L = A = 2R, poi in Trasforma imposta X e Y (colonne «alto-sx»), oppure scegli il punto di riferimento al centro e usa il centro.

| Cerchio | Livello | Raggio R | Centro X | Centro Y | X alto-sx | Y alto-sx | Ruolo |
|---|---|---|---|---|---|---|---|
| B1 | R0 | 1000.0 | 670.2 | 1127.0 | -329.8 | 127.0 | dorso (curva grande) |
| T | R1 | 618.0 | 499.1 | 785.5 | -118.9 | 167.5 | dorso verso la coda, tangente a B1 |
| B2 | R1 | 618.0 | 700.8 | 746.3 | 82.8 | 128.3 | dorso verso la testa, tangente a B1 |
| B3 | R3 | 236.1 | 767.1 | 370.1 | 531.1 | 134.1 | muso, tangente a B2 |
| V | R1 | 618.0 | 394.6 | 896.7 | -223.5 | 278.7 | ventre (bordo interno della mezzaluna) |
| M | R1 | 618.0 | 820.2 | 837.0 | 202.1 | 219.0 | linea della bocca |
| FB | — | 1021.3 | 670.2 | 1127.0 | -351.1 | 105.8 | base pinna: concentrico a B1, scostato di R8 |
| FL | R1 | 618.0 | 188.9 | 618.0 | -429.2 | 0.0 | pinna: bordo d'attacco |
| FT | R4 | 145.9 | 108.5 | 126.0 | -37.4 | -19.9 | pinna: bordo di fuga |
| P1 | R4 | 145.9 | 314.4 | 239.2 | 168.5 | 93.3 | pettorale: bordo curvo |
| P2 | R0 | 1000.0 | 1157.3 | 949.0 | 157.3 | -51.0 | pettorale: bordo quasi dritto |
| G0 | R5 | 90.2 | 523.4 | 272.1 | 433.3 | 181.9 | branchie: catena di 7 cerchi uguali |
| G1 | R5 | 90.2 | 557.5 | 267.3 | 467.4 | 177.1 | branchie: catena di 7 cerchi uguali |
| G2 | R5 | 90.2 | 578.6 | 264.3 | 488.4 | 174.2 | branchie: catena di 7 cerchi uguali |
| G3 | R5 | 90.2 | 612.7 | 259.5 | 522.6 | 169.4 | branchie: catena di 7 cerchi uguali |
| G4 | R5 | 90.2 | 633.8 | 256.6 | 543.6 | 166.4 | branchie: catena di 7 cerchi uguali |
| G5 | R5 | 90.2 | 667.9 | 251.8 | 577.7 | 161.6 | branchie: catena di 7 cerchi uguali |
| G6 | R5 | 90.2 | 689.0 | 248.8 | 598.8 | 158.6 | branchie: catena di 7 cerchi uguali |
| Gt | — | 583.6 | 820.2 | 837.0 | 236.6 | 253.4 | taglio delle lame: concentrico a M, più piccolo di R7 |
| E1 | R4 | 145.9 | 725.8 | 314.3 | 579.9 | 168.4 | occhio (vesica con E2) |
| E2 | R4 | 145.9 | 810.5 | 53.7 | 664.6 | -92.2 | occhio (vesica con E1) |
| J1 | R3 | 236.1 | 642.2 | 162.7 | 406.1 | -73.4 | mandibola: bordo inferiore |
| J2 | R0 | 1000.0 | 408.6 | -620.2 | -591.4 | -1620.2 | mandibola: bordo superiore |
| F1 | R5 | 90.2 | 879.7 | 196.0 | 789.5 | 105.8 | zanna: bordo esterno |
| F2 | R3 | 236.1 | 810.5 | 53.3 | 574.4 | -182.8 | zanna: bordo interno |

## Ricette (Geometria › Aggiungi / Sottrai / Interseca, oppure Costruttore di forme)
- **Pinna** = FL − FT − FB (tieni il pezzo fra i tre archi)
- **Mandibola** = J1 − J2 · **Zanna** = F1 − F2
- **Corpo** = (fetta di B1 fra T e B2) ∪ T ∪ (fetta di B2) ∪ B3 − V − M, poi:
  + pettorale (P1 ∩ P2) + lame (G1−G2, G3−G4, G5−G6, ognuna meno Gt) − tagli (G0−G1, G2−G3, G4−G5) − occhio (E1 ∩ E2)
- Il file SVG contiene già il risultato esatto: puoi sovrapporlo ai cerchi per controllare.
