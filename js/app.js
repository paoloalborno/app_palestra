// Guscio dell'app: sceglie la schermata dal percorso e la monta.
import { startRouter, navigate } from './router.js';
import * as store from './store.js';
import { protectOnUpdate } from './storage.js';
import { APP_VERSION } from './version.js';
import { createCues } from './cues.js';
import { h } from './ui/dom.js';
import * as pick from './ui/profile-pick.js';
import * as home from './ui/home.js';
import * as disclaimer from './ui/disclaimer.js';
import * as session from './ui/session.js';
import * as exercise from './ui/exercise.js';
import * as medals from './ui/medals.js';
import * as cycle from './ui/cycle.js';
import * as tools from './ui/tools.js';
import * as settings from './ui/settings.js';

const ACCENT = { TOPINO: '#f59e0b', ROSPOLA: '#ec4899' };
// Prima di leggere i dati: copia di sicurezza se è la prima volta di questa versione; e si chiede ad Android di non cancellarli mai.
try { protectOnUpdate(localStorage, APP_VERSION); } catch { /* storage non disponibile */ }
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* non supportato */ }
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
  session, exercise, medals, cycle,
  tools, settings, figure: soon('Figure'),
};

let cleanup = null;

/** Se una schermata lancia un errore non si resta con la pagina bianca: i dati non si toccano e si può aprire Impostazioni. */
function crashScreen(err) {
  console.error(err);
  app.replaceChildren(h('div', { class: 'screen center' },
    h('h1', {}, 'Qualcosa non va'),
    h('p', { class: 'sub' }, 'I tuoi dati non sono stati cancellati.'),
    h('button', { class: 'btn primary', onclick: () => location.reload() }, 'Riprova'),
    h('button', { class: 'btn', onclick: () => navigate('#/settings') }, 'Apri Impostazioni (backup e ripristino)')));
}

function render(route) {
  try { renderRoute(route); } catch (err) { crashScreen(err); }
}

function renderRoute(route) {
  if (cleanup) { cleanup(); cleanup = null; }
  if (route.name !== 'exercise' && route.name !== 'session') cues.release();
  const profile = route.params.profile;
  document.body.style.setProperty('--accent', ACCENT[profile] || '#f59e0b');
  document.body.dataset.profile = profile || '';
  const prof = profile ? store.getState().profiles[profile] : null;
  document.body.dataset.theme = (prof && prof.theme) || '';
  if (profile && store.getState().settings.lastProfile !== profile) {
    store.update(s => ({ ...s, settings: { ...s.settings, lastProfile: profile } }));
  }
  cues.setMuted(!store.getState().settings.sound);
  const ctx = { route, store, nav: navigate, cues };
  window.scrollTo(0, 0);
  cleanup = (SCREENS[route.name] || pick).mount(app, ctx) || null;
  if (!store.getState().settings.disclaimerSeen) disclaimer.mount(overlay, ctx);
}

// L'audio su Android parte solo dopo un tocco: al primo tocco lo sblocchiamo.
addEventListener('pointerdown', () => cues.unlock(), { once: true });
startRouter(render);

// Funziona offline e si aggiorna da sola (sw.js: network-first). I dati stanno in localStorage e il SW non li tocca.
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* senza SW l'app funziona comunque online */ }));
}
