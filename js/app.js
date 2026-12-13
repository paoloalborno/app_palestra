// Guscio dell'app: sceglie la schermata dal percorso e la monta.
import { startRouter, navigate, navDirection } from './router.js';
import * as store from './store.js';
import { protectOnUpdate } from './storage.js';
import { APP_VERSION } from './version.js';
import { createCues } from './cues.js';
import { h } from './ui/dom.js';
import { icon } from './ui/icons.js';
import * as pick from './ui/profile-pick.js';
import * as home from './ui/home.js';
import * as disclaimer from './ui/disclaimer.js';
import * as session from './ui/session.js';
import * as exercise from './ui/exercise.js';
import * as medals from './ui/medals.js';
import * as cycle from './ui/cycle.js';
import * as goal from './ui/goal.js';
import * as tools from './ui/tools.js';
import * as settings from './ui/settings.js';

const TABS = [
  { name: 'home', label: 'Home', ico: 'home', hash: p => '#/p/' + p },
  { name: 'cycle', label: 'Mese', ico: 'calendar', hash: p => '#/p/' + p + '/cycle' },
  { name: 'goal', label: 'Obiettivo', ico: 'target', hash: p => '#/p/' + p + '/goal' },
  { name: 'medals', label: 'Medaglie', ico: 'medal', hash: p => '#/p/' + p + '/medals' },
  { name: 'tools', label: 'Strumenti', ico: 'toolbox', hash: p => '#/p/' + p + '/tools' },
  { name: 'settings', label: 'Opzioni', ico: 'sliders', hash: () => '#/settings' },
];
const tabbar = document.querySelector('#tabbar nav');

/** Barra in basso: solo nelle schermate "principali"; sessione ed esercizio sono a tutto schermo. */
function renderTabs(route, profile) {
  const p = profile || store.getState().settings.lastProfile;
  const show = !!p && TABS.some(t => t.name === route.name);
  document.body.classList.toggle('has-tabs', show);
  if (!show) return;
  tabbar.replaceChildren(...TABS.map(t => h('button', { class: 'tab' + (t.name === route.name ? ' on' : ''), 'aria-current': t.name === route.name ? 'page' : null, onclick: () => navigate(t.hash(p)) },
    icon(t.ico, { size: 24 }), t.label)));
}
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
  session, exercise, medals, cycle, goal,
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
  document.body.dataset.profile = profile || store.getState().settings.lastProfile || '';
  const prof = profile ? store.getState().profiles[profile] : null;
  document.body.dataset.theme = (prof && prof.theme) || '';
  if (profile && store.getState().settings.lastProfile !== profile) {
    store.update(s => ({ ...s, settings: { ...s.settings, lastProfile: profile } }));
  }
  cues.setMuted(!store.getState().settings.sound);
  cues.setVolume(store.getState().settings.volume / 100);
  renderTabs(route, profile);
  const ctx = { route, store, nav: navigate, cues };
  window.scrollTo(0, 0);
  cleanup = (SCREENS[route.name] || pick).mount(app, ctx) || null;
  if (!store.getState().settings.disclaimerSeen) disclaimer.mount(overlay, ctx);
}

// ---- animazioni di navigazione: avanti scorre da destra, indietro da sinistra, tra le sezioni della barra di lato
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let prev = null;

function navigateTo(route) {
  const dir = navDirection(prev, route);
  prev = route;
  if (dir === 'none' || reduced.matches || typeof document.startViewTransition !== 'function') { render(route); return; }
  document.documentElement.dataset.nav = dir;
  document.documentElement.classList.add('vt');
  document.startViewTransition(() => render(route));
}

// L'audio su Android parte solo dopo un tocco: al primo tocco lo sblocchiamo.
addEventListener('pointerdown', () => cues.unlock(), { once: true });
startRouter(navigateTo);

// Funziona offline e si aggiorna da sola (sw.js: network-first). I dati stanno in localStorage e il SW non li tocca.
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* senza SW l'app funziona comunque online */ }));
}
