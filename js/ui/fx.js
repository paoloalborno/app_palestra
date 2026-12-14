// Piccoli pezzi grafici condivisi: numero che conta, barra "zona attesa", riga a scomparsa.
import { h } from './dom.js';
import { icon } from './icons.js';
import { rangeGeometry } from '../goals.js';

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Numero che sale da zero al valore (subito, se è attivo "riduci animazioni"). */
export function countUp(value, ms = 900) {
  const el = h('span', {}, String(value));
  if (still() || !(value > 0)) return el;
  el.textContent = '0';
  let t0 = null;
  const step = t => {
    t0 ??= t;
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = String(Math.round(value * (1 - Math.pow(1 - k, 3))));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return el;
}

/** Barra con la zona attesa evidenziata e il punto del risultato (se c'è). */
export function rangeBar(low, high, value) {
  const g = rangeGeometry(low, high, value);
  return h('div', { class: 'range', 'aria-hidden': 'true' },
    h('span', { class: 'range-zone', style: 'left:' + g.from + '%;width:' + (g.to - g.from) + '%' }),
    g.at !== null && h('span', { class: 'range-dot', style: 'left:' + g.at + '%' }));
}

/** Riga compatta che si apre al tocco: icona + titolo, il testo lungo sta dentro. */
export function fold(ico, title, ...body) {
  return h('details', { class: 'fold' },
    h('summary', {}, icon(ico, { size: 20 }), h('span', {}, title)),
    h('div', { class: 'fold-body' }, ...body));
}

/** Tessera con icona grande; il dettaglio si apre al tocco. */
export function tile(ico, title, ...body) {
  return h('details', { class: 'gtile' },
    h('summary', {}, icon(ico, { size: 30, stroke: 1.6 }), h('span', {}, title)),
    h('div', { class: 'fold-body' }, ...body));
}
