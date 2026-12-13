// Finestra di conferma nello stile dell'app (al posto di confirm()). ask({...}) → Promise<boolean>.
import { h } from './dom.js';

export function ask({ title, text = '', ok = 'Conferma', cancel = 'Annulla', danger = false }) {
  return new Promise(resolve => {
    const done = v => { box.remove(); resolve(v); };
    const box = h('div', { class: 'overlay dialog', role: 'dialog', 'aria-modal': 'true', onclick: e => { if (e.target === box) done(false); } },
      h('div', { class: 'card modal' },
        h('h2', {}, title),
        text && h('p', {}, text),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => done(true) }, ok),
        h('button', { class: 'btn', onclick: () => done(false) }, cancel)));
    document.body.append(box);
  });
}
