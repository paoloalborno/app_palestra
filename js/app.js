// Guscio dell'app: sceglie la schermata dal percorso e la monta.
import { startRouter, navigate } from './router.js';
import * as store from './store.js';
import { createCues } from './cues.js';
import { h } from './ui/dom.js';
import * as pick from './ui/profile-pick.js';
import * as home from './ui/home.js';
import * as disclaimer from './ui/disclaimer.js';

const ACCENT = { TOPINO: '#f59e0b', ROSPOLA: '#ec4899' };
const cues = createCues();
const app = document.getElementById('app');
const overlay = document.getElementById('overlay');

/** Schermate non ancora costruite: mostrano un segnaposto con il tasto per tornare indietro. */
function soon(titolo) {
  return { mount(root, ctx) {
    const p = ctx.route.params.profile;
    root.replaceChildren(h('div', { class: 'screen center' },
      h('h1', {}, titolo), h('p', { class: 'sub' }, 'In arrivo.'),
      h('button', { class: 'btn', onclick: () => ctx.nav(p ? '#/p/' + p : '#/') }, '← Indietro')));
  } };
}
const SCREENS = {
  pick, home,
  session: soon('Sessione'), exercise: soon('Esercizio'), medals: soon('Medaglie'),
  tools: soon('Strumenti'), settings: soon('Impostazioni'), figure: soon('Figure'),
};

function render(route) {
  const profile = route.params.profile;
  document.body.style.setProperty('--accent', ACCENT[profile] || '#f59e0b');
  document.body.dataset.profile = profile || '';
  if (profile && store.getState().settings.lastProfile !== profile) {
    store.update(s => ({ ...s, settings: { ...s.settings, lastProfile: profile } }));
  }
  const ctx = { route, store, nav: navigate, cues };
  window.scrollTo(0, 0);
  (SCREENS[route.name] || pick).mount(app, ctx);
  if (!store.getState().settings.disclaimerSeen) disclaimer.mount(overlay, ctx);
}

// L'audio su Android parte solo dopo un tocco: al primo tocco lo sblocchiamo.
addEventListener('pointerdown', () => cues.unlock(), { once: true });
startRouter(render);
