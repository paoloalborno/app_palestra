// Bacheca delle medaglie e premi sbloccati.
import { h } from './dom.js';
import { MEDALS, UNLOCKS, levelForXp } from '../gamification.js';

export const TIER_LABEL = { bronze: 'Bronzo', silver: 'Argento', gold: 'Oro' };
export const TIER_ICON = { bronze: '🥉', silver: '🥈', gold: '🥇' };
const ICON = { 'first-session': '🚀', sessions: '💪', 'perfect-week': '⭐', streak: '🔥', 'cycle-complete': '🏆', 'variant-up': '📈', 'new-max-load': '🏋️', explorer: '🧭' };
const KIND = { theme: 'Tema', title: 'Titolo', frame: 'Cornice' };

export const medalIcon = id => ICON[id] || '🏅';

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const profile = ctx.store.getState().profiles[name];
  const lv = levelForXp(profile.xp).level;
  const have = Object.keys(profile.medals).length;

  const medal = m => {
    const got = profile.medals[m.id];
    return h('div', { class: 'medal' + (got ? ' got' : ' locked'), 'data-medal': m.id },
      h('div', { class: 'medal-icon' }, got ? medalIcon(m.id) : '🔒'),
      h('div', { class: 'session-title' }, m.name),
      h('div', { class: 'small' }, m.criterion),
      got && got.tier && h('div', { class: 'tier' }, TIER_ICON[got.tier] + ' ' + TIER_LABEL[got.tier]));
  };

  const setTheme = id => {
    ctx.store.updateProfile(name, p => ({ ...p, theme: id }));
    document.body.dataset.theme = id || '';
    mount(root, ctx);
  };
  const unlock = u => {
    const open = u.level <= lv;
    return h('div', { class: 'card unlock' + (open ? '' : ' locked'), 'data-unlock': u.id },
      h('div', {}, h('div', { class: 'session-title' }, u.name), h('div', { class: 'small' }, KIND[u.kind] + (open ? '' : ' · si sblocca al livello ' + u.level))),
      open && u.kind === 'theme' && h('button', { class: 'btn' + (profile.theme === u.id ? ' primary' : ''), onclick: () => setTheme(u.id) }, profile.theme === u.id ? 'In uso' : 'Usa'),
      open && u.kind !== 'theme' && h('span', { class: 'small' }, 'Attivo'));
  };

  root.replaceChildren(h('div', { class: 'screen' },
    h('button', { class: 'link', onclick: () => ctx.nav('#/p/' + name) }, '← Home'),
    h('h1', {}, '🏅 Medaglie'),
    h('p', { class: 'sub' }, have + ' di ' + MEDALS.length + ' conquistate'),
    h('div', { class: 'medal-grid' }, ...MEDALS.map(medal)),
    h('h2', { class: 'section' }, 'Premi sbloccati'),
    h('p', { class: 'small' }, 'Salendo di livello si sbloccano temi, titoli e cornici.'),
    profile.theme && h('button', { class: 'btn', onclick: () => setTheme(null) }, 'Tema base'),
    ...UNLOCKS.map(unlock)));
}
