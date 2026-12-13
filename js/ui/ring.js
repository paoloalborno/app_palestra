// Anello di progresso a linea sottile (colore d'accento). ring({value, max, size, stroke}, ...figli al centro)
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

export function ring({ value, max, size = 96, stroke = 6, cls = '' }, ...center) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const s = svg('svg', { viewBox: '0 0 ' + size + ' ' + size, width: size, height: size, 'aria-hidden': 'true' });
  const track = svg('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', 'stroke-width': stroke, class: 'ring-track' });
  const fill = svg('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', 'stroke-width': stroke, 'stroke-linecap': 'round', class: 'ring-fill',
    'stroke-dasharray': c, 'stroke-dashoffset': c, transform: 'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')' });
  s.append(track, fill);
  // parte da zero e scorre fino al valore, una volta sola all'apertura
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.strokeDashoffset = String(c * (1 - frac)); }));
  return h('div', { class: 'ring ' + cls, style: 'width:' + size + 'px;height:' + size + 'px' }, s, h('div', { class: 'ring-center' }, ...center));
}
