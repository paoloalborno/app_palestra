import { h } from './dom.js';
import { update } from '../store.js';
import { mascot } from './mascot.js';

/** Avviso di primo avvio. Si chiude con un tocco e non ricompare (settings.disclaimerSeen). */
export function mount(root, ctx) {
  const close = () => {
    update(s => ({ ...s, settings: { ...s.settings, disclaimerSeen: true } }));
    root.replaceChildren();
    root.hidden = true;
  };
  root.hidden = false;
  root.replaceChildren(h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'card modal' },
      mascot(document.body.dataset.profile || 'TOPINO', { mood: 'happy', size: 84 }),
      h('h2', {}, 'Prima di iniziare'),
      h('p', { class: 'big' }, 'Se senti dolore, fermati.'),
      h('p', {}, 'Questa app non è consulenza medica.'),
      h('button', { class: 'btn primary', onclick: close }, 'Ho capito'))));
}
