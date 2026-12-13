// Emblemi dei due profili: TOPINO (topo) e ROSPOLA (rospo), disegnati a linea sottile, nel colore del profilo.
// mascot('TOPINO', { size: 56 }) → <span class="mascot">…</span>  (il nome resta "mascot" per le schermate che lo usano)
import { h } from './dom.js';

const S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

const TOPINO = '<g ' + S + '>'
  + '<circle cx="11" cy="12" r="6.2"/><circle cx="37" cy="12" r="6.2"/>'
  + '<circle cx="24" cy="28" r="13.5"/>'
  + '<path d="M8.5 31 3.5 29.500M8.8 34.200 4 36M39.500 31 44.500 29.500M39.200 34.200 44 36"/>'
  + '<path d="M20.800 36.200Q24 38.800 27.200 36.200"/></g>'
  + '<g fill="currentColor"><circle cx="19" cy="26.500" r="1.500"/><circle cx="29" cy="26.500" r="1.500"/><circle cx="24" cy="31.500" r="1.700"/></g>';

const ROSPOLA = '<g ' + S + '>'
  + '<circle cx="14" cy="15" r="6.800"/><circle cx="34" cy="15" r="6.800"/>'
  + '<path d="M7.800 18.500C4.500 23 4 30 8 35c4 4.500 10 5.500 16 5.500S36 39.500 40 35c4-5 3.500-12 .2-16.500"/>'
  + '<path d="M16 31.500Q24 37.500 32 31.500"/></g>'
  + '<g fill="currentColor"><circle cx="14.800" cy="15.500" r="2.300"/><circle cx="33.200" cy="15.500" r="2.300"/><circle cx="21" cy="26.500" r="1"/><circle cx="27" cy="26.500" r="1"/></g>';

export function mascotSvg(name, mood = 'happy') {
  return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + (name === 'ROSPOLA' ? ROSPOLA : TOPINO) + '</svg>';
}

export function mascot(name, { size = 56, cls = '' } = {}) {
  return h('span', { class: 'mascot ' + cls, style: 'width:' + size + 'px;height:' + size + 'px', html: mascotSvg(name) });
}
