// Bacheca delle medaglie e premi sbloccati.
import { h } from './dom.js';
import { MEDALS, UNLOCKS, levelForXp, medalProgress } from '../gamification.js';
import { icon } from './icons.js';
import { mainIds } from './session.js';
import { pieceThumb } from './crest.js';
import { TROFEI_SESSIONE } from '../data/collection.js';

export const TIER_LABEL = { bronze: 'Bronzo', silver: 'Argento', gold: 'Oro' };
const TIER_COLOR = { bronze: '#c0804f', silver: '#c3c9d6', gold: '#e0b04e' };
/** Pallino colorato del tipo di trofeo (bronzo / argento / oro). */
export const tierDot = tier => h('span', { class: 'tier-dot', style: 'background:' + (TIER_COLOR[tier] || 'var(--p)') });
const ICON = { 'first-session': 'rocket', sessions: 'dumbbell', 'perfect-week': 'star', streak: 'flame', 'cycle-complete': 'trophy', 'variant-up': 'chart', 'new-max-load': 'dumbbell', explorer: 'compass' };
const KIND = { theme: 'Tema', title: 'Titolo', frame: 'Cornice' };
const KIND_ICON = { theme: 'palette', title: 'user', frame: 'frame' };

/** Distintivo tondo con il simbolo della medaglia (colore del trofeo se c'è). Da conquistare: anello grigio con l'arco di quanto fatto (frac 0–1). */
export function medalIcon(id, tier, locked = false, size = 64, frac = 0) {
  const col = locked ? 'rgba(255,255,255,.12)' : TIER_COLOR[tier] || 'var(--accent)';
  const len = 2 * Math.PI * 46;
  const b = h('span', { class: 'medal-badge' + (locked ? ' off' : ''), style: 'width:' + size + 'px;height:' + size + 'px' });
  b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="' + col + '" stroke-width="3"/>'
    + (locked && frac > 0 ? '<circle class="medal-arc" cx="50" cy="50" r="46" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (len * Math.min(1, frac)).toFixed(1) + ' 999" transform="rotate(-90 50 50)"/>' : '')
    + (locked ? '' : '<circle cx="50" cy="50" r="38" fill="none" stroke="' + col + '" stroke-width="1" opacity=".55"/>') + '</svg>';
  b.append(icon(ICON[id] || 'star', { size: Math.round(size * .42), stroke: 1.8 }));
  return b;
}

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const profile = ctx.store.getState().profiles[name];
  const lv = levelForXp(profile.xp).level;
  const have = Object.keys(profile.medals).length;

  const now = new Date();
  const ids = mainIds(name);
  const medal = m => {
    const got = profile.medals[m.id];
    const { value, target } = medalProgress(profile, m, ids, now);
    const more = !got || (m.tiers && got.tier !== 'gold');
    return h('details', { class: 'medal' + (got ? ' got' : ' locked'), 'data-medal': m.id },
      h('summary', { 'aria-label': m.name + ': ' + (got ? 'conquistata' : value + ' su ' + target) },
        medalIcon(m.id, got && got.tier, !got, 68, target ? value / target : 0),
        h('span', { class: 'session-title' }, m.name),
        got && got.tier && h('span', { class: 'tier' }, tierDot(got.tier), ' ' + TIER_LABEL[got.tier]),
        more ? h('span', { class: 'chip' }, value + ' / ' + target) : h('span', { class: 'chip bells' }, icon('check', { size: 13, stroke: 3.2 }))),
      h('div', { class: 'small' }, m.criterion));
  };

  const setTheme = id => {
    ctx.store.updateProfile(name, p => ({ ...p, theme: id }));
    document.body.dataset.theme = id || '';
    mount(root, ctx);
  };
  const unlock = u => {
    const open = u.level <= lv;
    return h('div', { class: 'card unlock' + (open ? '' : ' locked'), 'data-unlock': u.id },
      h('span', { class: 'ico-disc' }, icon(KIND_ICON[u.kind] || 'gift', { size: 22 })),
      h('div', { class: 'unlock-main' }, h('div', { class: 'session-title' }, u.name), h('div', { class: 'small' }, KIND[u.kind])),
      !open && h('span', { class: 'chip', 'aria-label': 'Si sblocca al livello ' + u.level }, icon('lock', { size: 13, stroke: 2.4 }), 'Liv. ' + u.level),
      open && u.kind === 'theme' && h('button', { class: 'btn' + (profile.theme === u.id ? ' primary' : ''), onclick: () => setTheme(u.id) }, profile.theme === u.id ? 'In uso' : 'Usa'),
      open && u.kind !== 'theme' && h('span', { class: 'chip bells' }, icon('check', { size: 13, stroke: 3.2 }), 'Attivo'));
  };

  root.replaceChildren(h('div', { class: 'screen' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Medaglie'), h('p', { class: 'sub' }, have + ' di ' + MEDALS.length + ' conquistate')),
    h('div', { class: 'medal-grid' }, ...MEDALS.map(medal)),
    h('div', { class: 'ph section' }, h('h2', {}, 'Collezione'), h('span', { class: 'chip' }, Math.min(profile.sessions.length, TROFEI_SESSIONE.length) + ' / ' + TROFEI_SESSIONE.length)),
    h('p', { class: 'small with-ico' }, icon('gift', { size: 18 }), 'Un pezzo nuovo a ogni sessione completata.'),
    h('div', { class: 'pieces' }, ...TROFEI_SESSIONE.map((t, i) => {
      const open = i < profile.sessions.length;
      return h('figure', { class: 'piece-cell' + (open ? ' on' : i === profile.sessions.length ? ' next' : '') },
        h('span', { class: 'piece' + (open ? ' on' : '') }, pieceThumb(t)),
        h('figcaption', {}, t.name));
    })),
    h('h2', { class: 'section' }, 'Premi per livello'),
    profile.theme && h('button', { class: 'btn', onclick: () => setTheme(null) }, 'Tema base'),
    ...UNLOCKS.map(unlock)));
}
