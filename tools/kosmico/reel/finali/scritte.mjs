// Le scritte in corsivo del capitolo «E come finirà?»: le indicazioni della musica (morendo, strappando, da capo), come stanno scritte sopra un rigo, e il verso di Eliot.
import { ombra, BIANCO } from '../tela.mjs';
export const CORSIVO = 'Garamond corsivo'; let pronto; export const carattere = () => (pronto ||= new FontFace(CORSIVO, 'url(/tools/kosmico/reel/foto/EBGaramond-corsivo.ttf)', { style: 'italic' }).load().then((f) => document.fonts.add(f)));
export const indica = (c, a, X, Y, testo, px = 82) => { if (a <= 0.004) return; c.save(); c.globalAlpha = 0.95 * a; c.font = `italic 500 ${px}px "${CORSIVO}"`; ombra(c, 16, 0.85); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = BIANCO; c.fillText(testo, X, Y); c.restore(); };
