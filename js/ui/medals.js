// Bacheca delle medaglie e premi sbloccati.
import { h } from './dom.js';
import { MEDALS, UNLOCKS, levelForXp, medalProgress } from '../gamification.js';
import { icon } from './icons.js';
import { mainIds } from './session.js';
import { pieceThumb } from './crest.js';
import { TROFEI_SESSIONE } from '../data/collection.js';
import { MEDAL_ART } from '../data/natale.js';
import { inXmas, xmasCount, bestXmasCount, SEASON_THEMES, treeStatus } from '../season.js';
import { sticker, tree, album } from './xmas.js';

export const TIER_LABEL = { bronze: 'Bronzo', silver: 'Argento', gold: 'Oro' };
const TIER_COLOR = { bronze: '#c0804f', silver: '#c3c9d6', gold: '#e0b04e' };
/** Pallino colorato del tipo di trofeo (bronzo / argento / oro). */
export const tierDot = tier => h('span', { class: 'tier-dot', style: 'background:' + (TIER_COLOR[tier] || 'var(--p)') });
const ICON = { 'first-session': 'rocket', sessions: 'dumbbell', 'perfect-week': 'star', streak: 'flame', 'cycle-complete': 'trophy', 'variant-up': 'chart', 'new-max-load': 'dumbbell', explorer: 'compass' };
const KIND = { theme: 'Tema', title: 'Titolo', frame: 'Cornice' };
const KIND_ICON = { theme: 'palette', title: 'user', frame: 'frame' };
/** Colori dell'anteprima di ogni tema: fondo, pannello, accento. */
const THEME_LOOK = {
  notte: ['#070a18', '#171e3b', 'var(--accent)'], neon: ['#040406', '#15151c', '#2de3c2'],
  neve: ['#07111c', '#16293f', '#8fd3f4'], natale: ['#08130e', '#173126', '#e8565d'],
};

/** Distintivo tondo con il simbolo della medaglia (colore del trofeo se c'è). Da conquistare: anello grigio con l'arco di quanto fatto (frac 0–1). */
export function medalIcon(id, tier, locked = false, size = 64, frac = 0) {
  const col = locked ? 'rgba(255,255,255,.12)' : TIER_COLOR[tier] || 'var(--accent)';
  const len = 2 * Math.PI * 46;
  const xmas = inXmas(new Date()) && MEDAL_ART[id];
  const b = h('span', { class: 'medal-badge' + (locked ? ' off' : '') + (xmas ? ' xmas' : ''), style: 'width:' + size + 'px;height:' + size + 'px' });
  b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="' + col + '" stroke-width="3"/>'
    + (locked && frac > 0 ? '<circle class="medal-arc" cx="50" cy="50" r="46" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (len * Math.min(1, frac)).toFixed(1) + ' 999" transform="rotate(-90 50 50)"/>' : '')
    + (locked || xmas ? '' : '<circle cx="50" cy="50" r="38" fill="none" stroke="' + col + '" stroke-width="1" opacity=".55"/>') + '</svg>';
  b.append(xmas ? sticker(xmas, Math.round(size * .8)) : icon(ICON[id] || 'star', { size: Math.round(size * .42), stroke: 1.8 }));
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
  const useButton = id => h('button', { class: 'btn' + (profile.theme === id ? ' primary' : ''), onclick: () => setTheme(id) }, profile.theme === id ? 'In uso' : 'Usa');
  const unlock = u => {
    const open = u.level <= lv;
    return h('div', { class: 'card unlock' + (open ? '' : ' locked'), 'data-unlock': u.id },
      h('span', { class: 'ico-disc' }, icon(KIND_ICON[u.kind] || 'gift', { size: 22 })),
      h('div', { class: 'unlock-main' }, h('div', { class: 'session-title' }, u.name), h('div', { class: 'small' }, KIND[u.kind])),
      !open && h('span', { class: 'chip', 'aria-label': 'Si sblocca al livello ' + u.level }, icon('lock', { size: 13, stroke: 2.4 }), 'Liv. ' + u.level),
      open && h('span', { class: 'chip bells' }, icon('check', { size: 13, stroke: 3.2 }), 'Attivo'));
  };

  // i premi grandi: i temi dell'app (di livello e delle feste)
  const xmas = inXmas(now);
  const count = xmasCount(profile.sessions, now);
  const best = bestXmasCount(profile.sessions);
  const themeCard = ({ id, name: label, open, lock }) => {
    const [bg, s2, accent] = THEME_LOOK[id];
    return h('div', { class: 'theme-card' + (open ? '' : ' locked'), 'data-unlock': id },
      h('div', { class: 'theme-view ' + id, style: '--t-bg:' + bg + ';--t-s:' + s2 + ';--t-a:' + accent }, h('i'), h('i'), h('i')),
      h('div', { class: 'session-title' }, label),
      open ? useButton(id) : h('span', { class: 'chip' }, icon('lock', { size: 13, stroke: 2.4 }), lock));
  };
  const themes = [
    ...SEASON_THEMES.filter(t => xmas || best >= t.need).map(t => themeCard({
      id: t.id, name: t.name, open: best >= t.need, lock: (t.need - count) + (t.need - count === 1 ? ' addobbo' : ' addobbi'),
    })),
    ...UNLOCKS.filter(u => u.kind === 'theme').map(u => themeCard({ id: u.id, name: u.name, open: u.level <= lv, lock: 'Liv. ' + u.level })),
  ];

  const stemma = h('div', { class: 'pieces' }, ...TROFEI_SESSIONE.map((t, i) => {
    const open = i < profile.sessions.length;
    return h('figure', { class: 'piece-cell' + (open ? ' on' : i === profile.sessions.length ? ' next' : '') },
      h('span', { class: 'piece' + (open ? ' on' : '') }, pieceThumb(t)),
      h('figcaption', {}, t.name));
  }));
  const pieces = Math.min(profile.sessions.length, TROFEI_SESSIONE.length) + ' / ' + TROFEI_SESSIONE.length;
  const head = (title, chip) => h('div', { class: 'ph section' }, h('h2', {}, title), h('span', { class: 'chip' }, chip));

  root.replaceChildren(h('div', { class: 'screen' },
    h('div', { class: 'page-title' }, h('h1', {}, xmas ? 'Premi di Natale' : 'Medaglie'), h('p', { class: 'sub' }, have + ' di ' + MEDALS.length + ' medaglie conquistate')),
    xmas && head('Il tuo albero', treeStatus(count).done + ' / ' + treeStatus(count).goal),
    xmas && h('div', { class: 'tree-panel' }, tree(count)),
    xmas && h('p', { class: 'small with-ico' }, icon('gift', { size: 18 }), 'Fino al 6 gennaio ogni sessione appende un addobbo. Con 8 l\'albero è completo, poi arrivano gli extra.'),
    xmas && album(count),
    xmas && head('Medaglie', have + ' / ' + MEDALS.length),
    h('div', { class: 'medal-grid' }, ...MEDALS.map(medal)),
    h('h2', { class: 'section' }, 'Premi grandi: i temi'),
    h('div', { class: 'themes' }, ...themes),
    profile.theme && h('button', { class: 'btn', onclick: () => setTheme(null) }, 'Tema base'),
    h('h2', { class: 'section' }, 'Premi per livello'),
    ...UNLOCKS.filter(u => u.kind !== 'theme').map(unlock),
    xmas
      ? h('details', { class: 'fold section' }, h('summary', {}, icon('gift', { size: 20 }), 'Il tuo stemma · ' + pieces), stemma)
      : [head('Collezione', pieces), h('p', { class: 'small with-ico' }, icon('gift', { size: 18 }), 'Un pezzo nuovo a ogni sessione completata.'), stemma]));
}
