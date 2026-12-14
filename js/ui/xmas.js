// Pezzi di schermata delle feste: adesivi, albero e album.
import { h } from './dom.js';
import { XMAS_STICKERS, stickerSvg, treeSvg } from '../data/natale.js';

export const sticker = (key, size) => h('span', { class: 'sticker', style: 'width:' + size + 'px;height:' + size + 'px', html: stickerSvg(key) });

/** L'albero con gli addobbi presi; con draw l'ultimo arriva con un piccolo salto. */
export const tree = (count, { width = 320, draw = false, label } = {}) => h('span', {
  class: 'xtree' + (draw ? ' draw' : ''), style: 'width:' + width + 'px', role: 'img',
  'aria-label': label || 'Albero di Natale con ' + Math.min(count, XMAS_STICKERS.length) + ' addobbi', html: treeSvg(count),
});

export function album(count) {
  return h('div', { class: 'pieces album' }, ...XMAS_STICKERS.map((x, i) => h('figure', { class: 'piece-cell' + (i < count ? ' on' : i === count ? ' next' : '') },
    sticker(x.id, 72), h('figcaption', {}, x.name))));
}
