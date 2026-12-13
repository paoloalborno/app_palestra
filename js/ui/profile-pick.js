import { h } from './dom.js';
import { update } from '../store.js';
import { mascot } from './mascot.js';

const NAMES = { TOPINO: 'TOPINO', ROSPOLA: 'ROSPOLA' };
const BLURB = { TOPINO: 'Massa e postura', ROSPOLA: 'Tonificare e dimagrire' };

/** Scelta del profilo. Se c'è già un profilo usato l'ultima volta si entra direttamente (salvo ?change=1). */
export function mount(root, ctx) {
  const last = ctx.store.getState().settings.lastProfile;
  if ((last === 'TOPINO' || last === 'ROSPOLA') && !ctx.route.query.change) { ctx.nav('#/p/' + last, { replace: true }); return; }
  const choose = name => {
    update(s => ({ ...s, settings: { ...s.settings, lastProfile: name } }));
    ctx.nav('#/p/' + name);
  };
  root.replaceChildren(h('div', { class: 'screen center' },
    h('div', { class: 'pick-head' },
      h('h1', {}, 'Chi si allena?'),
      h('p', { class: 'sub' }, 'Ognuno ha i suoi dati, su questo telefono.')),
    ...Object.keys(NAMES).map(n => h('button', { class: 'profile-btn', 'data-profile': n, onclick: () => choose(n) },
      mascot(n, { mood: 'happy', size: 118 }),
      h('span', {}, h('span', { class: 'profile-name' }, NAMES[n]), h('span', { class: 'profile-blurb' }, BLURB[n]))))));
}
