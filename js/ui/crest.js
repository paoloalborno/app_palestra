// Lo stemma: l'emblema del profilo più i pezzi sbloccati, uno per sessione. L'ultimo è in chiaro e si disegna da solo.
import { h } from './dom.js';
import { mascotSvg } from './mascot.js';
import { TROFEI_SESSIONE } from '../data/collection.js';
import { collectionState } from '../gamification.js';

const svg = (box, body) => '<svg viewBox="' + box.join(' ') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
// linea sempre sottile uguale, qualunque sia la grandezza del disegno
const fixed = body => body.replaceAll('pathLength="1"', 'pathLength="1" vector-effect="non-scaling-stroke"');

export function crest(name, sessions, { size = 128, draw = false } = {}) {
  const s = collectionState(sessions, TROFEI_SESSIONE.length);
  const parts = TROFEI_SESSIONE.slice(0, s.unlocked).map((t, i) => '<g class="' + (i === s.newest ? 'newest' : 'old') + '">' + t.svg + '</g>').join('');
  const extra = Array.from({ length: Math.min(s.extra, 36) }, (_, i) => {
    const a = (i * 10 - 90) * Math.PI / 180;
    return '<circle class="extra" cx="' + (100 + 79 * Math.cos(a)).toFixed(1) + '" cy="' + (100 + 79 * Math.sin(a)).toFixed(1) + '" r="1.6"/>';
  }).join('');
  const emblem = mascotSvg(name).replace('<svg viewBox="0 0 48 48"', '<svg x="64" y="64" width="72" height="72" viewBox="0 0 48 48"');
  return h('span', { class: 'crest' + (draw ? ' draw' : ''), style: 'width:' + size + 'px;height:' + size + 'px', html: svg([0, 0, 200, 200], emblem + parts + extra) });
}

/** Miniatura di un solo pezzo. */
export function pieceThumb(piece) {
  return h('span', { class: 'piece-svg', html: svg(piece.box, fixed(piece.svg)) });
}
