// Le due mascotte: TOPINO (topo) e ROSPOLA (rospo), con la fascia da palestra del loro colore.
// mascot('TOPINO', { mood: 'happy' | 'cheer' | 'effort' | 'sleep', size: 96 }) → <span class="mascot">…</span>
import { h } from './dom.js';

const INK = '#15152e';
const S = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

const MOUTH = {
  happy: (cx, y, w) => '<path d="M' + (cx - w) + ' ' + y + ' Q' + cx + ' ' + (y + 12) + ' ' + (cx + w) + ' ' + y + '" fill="none" ' + S + '/>',
  cheer: (cx, y, w) => '<path d="M' + (cx - w) + ' ' + (y - 2) + ' Q' + cx + ' ' + (y + 26) + ' ' + (cx + w) + ' ' + (y - 2) + ' Z" fill="#b8325a" ' + S + '/>'
    + '<path d="M' + (cx - w * .45) + ' ' + (y + 10) + ' Q' + cx + ' ' + (y + 5) + ' ' + (cx + w * .45) + ' ' + (y + 10) + ' Q' + cx + ' ' + (y + 19) + ' ' + (cx - w * .45) + ' ' + (y + 10) + 'Z" fill="#ff8fb1"/>',
  effort: (cx, y, w) => '<rect x="' + (cx - w) + '" y="' + (y - 4) + '" width="' + w * 2 + '" height="11" rx="4" fill="#fff" ' + S + '/>'
    + '<path d="M' + (cx - w * .5) + ' ' + (y - 4) + 'v11M' + cx + ' ' + (y - 4) + 'v11M' + (cx + w * .5) + ' ' + (y - 4) + 'v11" stroke="' + INK + '" stroke-width="2.4"/>',
  sleep: (cx, y, w) => '<path d="M' + (cx - w * .6) + ' ' + y + ' Q' + cx + ' ' + (y + 6) + ' ' + (cx + w * .6) + ' ' + y + '" fill="none" ' + S + '/>',
};

/** Occhio tondo con riflesso (o chiuso se dorme, o stretto se si sforza). */
function eye(x, y, r, mood) {
  if (mood === 'sleep') return '<path d="M' + (x - r) + ' ' + y + ' Q' + x + ' ' + (y + r) + ' ' + (x + r) + ' ' + y + '" fill="none" ' + S + '/>';
  if (mood === 'effort') return '<path d="M' + (x - r) + ' ' + (y + 2) + ' L' + (x + r) + ' ' + (y - 2) + '" fill="none" ' + S + '/>';
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + INK + '"/><circle cx="' + (x + r * .35) + '" cy="' + (y - r * .35) + '" r="' + r * .34 + '" fill="#fff"/>';
}

function topino(mood) {
  return '<g>'
    + '<circle cx="27" cy="38" r="19" fill="#cfd4e6" ' + S + '/><circle cx="27" cy="38" r="10" fill="#ffb3c7"/>'
    + '<circle cx="93" cy="38" r="19" fill="#cfd4e6" ' + S + '/><circle cx="93" cy="38" r="10" fill="#ffb3c7"/>'
    + '<ellipse cx="60" cy="70" rx="43" ry="38" fill="#dde1ef" ' + S + '/>'
    + '<path d="M18 54 Q60 36 102 54 L102 64 Q60 46 18 64 Z" fill="#ffb400" ' + S + '/>'
    + '<circle cx="34" cy="82" r="7" fill="#ffb3c7" opacity=".75"/><circle cx="86" cy="82" r="7" fill="#ffb3c7" opacity=".75"/>'
    + '<ellipse cx="60" cy="86" rx="17" ry="12" fill="#f6f7fc" ' + S + '/>'
    + eye(44, 70, 6, mood) + eye(76, 70, 6, mood)
    + '<ellipse cx="60" cy="80" rx="6" ry="4.5" fill="#ff7a9a" ' + S + '/>'
    + MOUTH[mood](60, 91, 8)
    + '<path d="M30 84 L10 79M30 89 L11 93M90 84 L110 79M90 89 L109 93" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>'
    + '</g>';
}

function rospola(mood) {
  const pupil = mood === 'cheer' ? 6.5 : 5.5;
  const eyeBall = (x) => '<circle cx="' + x + '" cy="40" r="18" fill="#8fd694" ' + S + '/>'
    + (mood === 'sleep'
      ? '<path d="M' + (x - 10) + ' 42 Q' + x + ' 50 ' + (x + 10) + ' 42" fill="none" ' + S + '/>'
      : '<circle cx="' + x + '" cy="40" r="11.5" fill="#fff" ' + S + '/><circle cx="' + (x + (x < 60 ? 2 : -2)) + '" cy="42" r="' + pupil + '" fill="' + INK + '"/><circle cx="' + (x + (x < 60 ? 4 : 0)) + '" cy="39.500" r="1.8" fill="#fff"/>')
    + (mood === 'effort' ? '<path d="M' + (x - 12) + ' ' + (x < 60 ? 26 : 30) + ' L' + (x + 12) + ' ' + (x < 60 ? 30 : 26) + '" fill="none" ' + S + '/>' : '');
  return '<g>'
    + '<ellipse cx="60" cy="76" rx="49" ry="33" fill="#8fd694" ' + S + '/>'
    + '<circle cx="80" cy="64" r="3" fill="#6fbf7a"/><circle cx="90" cy="72" r="2.200" fill="#6fbf7a"/><circle cx="30" cy="70" r="2.600" fill="#6fbf7a"/>'
    + eyeBall(36) + eyeBall(84)
    + '<path d="M12 66 Q60 54 108 66 L108 75 Q60 63 12 75 Z" fill="#ff5c93" ' + S + '/>'
    + '<circle cx="26" cy="92" r="7" fill="#ffb3c7" opacity=".8"/><circle cx="94" cy="92" r="7" fill="#ffb3c7" opacity=".8"/>'
    + '<circle cx="53" cy="83" r="1.800" fill="' + INK + '"/><circle cx="67" cy="83" r="1.800" fill="' + INK + '"/>'
    + MOUTH[mood](60, 91, 22)
    + '</g>';
}

export function mascotSvg(name, mood = 'happy') {
  const m = MOUTH[mood] ? mood : 'happy';
  return '<svg viewBox="0 0 120 112" aria-hidden="true" focusable="false">' + (name === 'ROSPOLA' ? rospola(m) : topino(m)) + '</svg>';
}

export function mascot(name, { mood = 'happy', size = 96, cls = '' } = {}) {
  return h('span', { class: 'mascot ' + cls, style: 'width:' + size + 'px;height:' + Math.round(size * 112 / 120) + 'px', html: mascotSvg(name, mood) });
}

/** Stella a più punte per il livello: punti SVG di un poligono. */
export function burstPoints(n = 12, ro = 48, ri = 40, c = 50) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro, a = (i * Math.PI) / n;
    pts.push((c + r * Math.sin(a)).toFixed(1) + ',' + (c - r * Math.cos(a)).toFixed(1));
  }
  return pts.join(' ');
}
