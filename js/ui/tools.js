// Strumenti: cosa serve, cosa si può comprare (e come fare senza), sicurezza. Icone in griglia, dettagli al tocco.
import { h } from './dom.js';
import { icon } from './icons.js';
import { tile, fold } from './fx.js';
import { REQUIRED, OPTIONAL, SAFETY, SAFETY_SHORT, CYCLE1_NOTE } from '../data/tools.js';

export function mount(root, ctx) {
  root.replaceChildren(h('div', { class: 'screen' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Strumenti')),
    h('p', { class: 'note with-ico' }, icon('check', { size: 20 }), CYCLE1_NOTE),
    h('h2', { class: 'section' }, 'Servono'),
    h('div', { class: 'gtiles' }, ...REQUIRED.map(r => tile(r.icon, r.name, h('p', {}, r.detail)))),
    h('h2', { class: 'section' }, 'Facoltativi'),
    h('div', { class: 'gtiles' }, ...OPTIONAL.map(o => {
      const el = tile(o.icon, o.name,
        h('p', { class: 'with-ico' }, icon('plus', { size: 18 }), h('span', {}, h('strong', {}, 'Sblocca: '), o.unlocks)),
        h('p', { class: 'with-ico' }, icon('swap', { size: 18 }), h('span', {}, h('strong', {}, 'Senza: '), o.without)));
      el.setAttribute('data-tool', o.id);
      return el;
    })),
    h('h2', { class: 'section' }, 'Sicurezza'),
    h('div', { class: 'folds' }, ...SAFETY.map((s, i) => fold(SAFETY_SHORT[i].icon, SAFETY_SHORT[i].short, h('p', {}, s)))),
    h('p', { class: 'small' }, 'Se senti dolore, fermati. Questa app non è consulenza medica.')));
}
