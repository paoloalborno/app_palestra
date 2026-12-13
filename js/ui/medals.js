// Bacheca delle medaglie e premi sbloccati.
import { h } from './dom.js';
import { MEDALS, UNLOCKS, levelForXp } from '../gamification.js';
import { icon } from './icons.js';

export const TIER_LABEL = { bronze: 'Bronzo', silver: 'Argento', gold: 'Oro' };
const TIER_COLOR = { bronze: '#c0804f', silver: '#c3c9d6', gold: '#e0b04e' };
/** Pallino colorato del tipo di trofeo (bronzo / argento / oro). */
export const tierDot = tier => h('span', { class: 'tier-dot', style: 'background:' + (TIER_COLOR[tier] || 'var(--p)') });
const ICON = { 'first-session': 'rocket', sessions: 'dumbbell', 'perfect-week': 'star', streak: 'flame', 'cycle-complete': 'trophy', 'variant-up': 'chart', 'new-max-load': 'dumbbell', explorer: 'compass' };
const KIND = { theme: 'Tema', title: 'Titolo', frame: 'Cornice' };

/** Distintivo a stella con l'icona della medaglia dentro (colore del trofeo se c'è). */
export function medalIcon(id, tier, locked = false, size = 64) {
  const col = locked ? 'rgba(255,255,255,.2)' : TIER_COLOR[tier] || 'var(--accent)';
  const b = h('span', { class: 'medal-badge' + (locked ? ' off' : ''), style: 'width:' + size + 'px;height:' + size + 'px' });
  b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="' + col + '" stroke-width="3"' + (locked ? ' stroke-dasharray="3 6"' : '') + '/>'
    + (locked ? '' : '<circle cx="50" cy="50" r="38" fill="none" stroke="' + col + '" stroke-width="1" opacity=".55"/>') + '</svg>';
  b.append(icon(locked ? 'lock' : ICON[id] || 'star', { size: Math.round(size * .42), stroke: 1.8 }));
  return b;
}

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const profile = ctx.store.getState().profiles[name];
  const lv = levelForXp(profile.xp).level;
  const have = Object.keys(profile.medals).length;

  const medal = m => {
    const got = profile.medals[m.id];
    return h('div', { class: 'medal' + (got ? ' got' : ' locked'), 'data-medal': m.id },
      medalIcon(m.id, got && got.tier, !got),
      h('div', { class: 'session-title' }, m.name),
      h('div', { class: 'small' }, m.criterion),
      got && got.tier && h('div', { class: 'tier' }, tierDot(got.tier), ' ' + TIER_LABEL[got.tier]));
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
    h('div', { class: 'page-title' }, h('h1', {}, 'Medaglie'), h('p', { class: 'sub' }, have + ' di ' + MEDALS.length + ' conquistate')),
    h('div', { class: 'medal-grid' }, ...MEDALS.map(medal)),
    h('h2', { class: 'section' }, 'Premi sbloccati'),
    h('p', { class: 'small' }, 'Salendo di livello si sbloccano temi, titoli e cornici.'),
    profile.theme && h('button', { class: 'btn', onclick: () => setTheme(null) }, 'Tema base'),
    ...UNLOCKS.map(unlock)));
}
