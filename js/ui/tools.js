// Strumenti: cosa serve, cosa si può comprare (e come fare senza), sicurezza.
import { h } from './dom.js';
import { REQUIRED, OPTIONAL, SAFETY, CYCLE1_NOTE } from '../data/tools.js';

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  root.replaceChildren(h('div', { class: 'screen' },
    h('button', { class: 'link', onclick: () => ctx.nav('#/p/' + name) }, '← Home'),
    h('h1', {}, '🧰 Strumenti'),
    h('p', { class: 'note' }, CYCLE1_NOTE),
    h('h2', { class: 'section' }, 'Servono'),
    ...REQUIRED.map(r => h('div', { class: 'card' }, h('div', { class: 'session-title' }, r.name), h('div', { class: 'small' }, r.detail))),
    h('h2', { class: 'section' }, 'Facoltativi (da comprare)'),
    ...OPTIONAL.map(o => h('div', { class: 'card', 'data-tool': o.id },
      h('div', { class: 'session-title' }, o.name),
      h('div', {}, h('strong', {}, 'Cosa sblocca: '), o.unlocks),
      h('div', {}, h('strong', {}, 'Come si fa senza: '), o.without))),
    h('h2', { class: 'section' }, 'Sicurezza'),
    h('ul', { class: 'safety' }, ...SAFETY.map(s => h('li', {}, s)))));
}
