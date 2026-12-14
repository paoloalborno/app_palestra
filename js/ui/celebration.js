// Celebrazione a fine sessione: coriandoli, XP, livello, medaglie, serie.
import { h } from './dom.js';
import { launchConfetti } from './confetti.js';
import { medalIcon, tierDot, TIER_LABEL } from './medals.js';
import { icon } from './icons.js';
import { crest } from './crest.js';
import { TROFEI_SESSIONE } from '../data/collection.js';
import { XMAS_STICKERS } from '../data/natale.js';
import { inXmas, xmasCount, themesJustUnlocked, treeStatus } from '../season.js';
import { sticker, tree } from './xmas.js';
import { MEDALS, UNLOCKS, levelForXp, titleForLevel, cycleProgress, collectionState } from '../gamification.js';

/** r = {name, sid, gained, medals:[{id,tier}], levelBefore, levelAfter, durationSec} */
export function mount(root, ctx, r) {
  const profile = ctx.store.getState().profiles[r.name];
  const lv = levelForXp(profile.xp);
  const up = r.levelAfter > r.levelBefore;
  const unlocked = UNLOCKS.filter(u => u.level > r.levelBefore && u.level <= r.levelAfter);
  const cycle = profile.cycles.find(c => !c.closedAt);
  const minutes = Math.max(1, Math.round(r.durationSec / 60));
  const col = collectionState(profile.sessions.length, TROFEI_SESSIONE.length);
  const last = profile.sessions[profile.sessions.length - 1];
  const day = last ? new Date(last.at) : new Date();
  const xmas = inXmas(day);
  const count = xmas ? xmasCount(profile.sessions, day) : 0;
  const added = xmas ? XMAS_STICKERS[count - 1] : null;
  const themes = xmas ? themesJustUnlocked(profile.sessions) : [];
  const useTheme = (b, id) => {
    ctx.store.updateProfile(r.name, p => ({ ...p, theme: id }));
    document.body.dataset.theme = id;
    b.textContent = 'In uso';
  };
  const stop = launchConfetti();
  root.replaceChildren(h('div', { class: 'screen celebration' },
    h('h1', {}, 'Sessione completata!'),
    h('div', { class: 'party' }, xmas ? tree(count, { width: 300, draw: true }) : crest(r.name, profile.sessions.length, { size: 232, draw: true })),
    xmas ? h('div', { class: 'reveal' },
      added && sticker(added.id, 96),
      h('span', { class: 'chip bells' }, icon('gift', { size: 14, stroke: 2.4 }), !added ? 'Albero completo' : count < treeStatus(count).goal ? 'Nuovo addobbo ' + count + ' / ' + treeStatus(count).goal : count === treeStatus(count).goal ? 'Albero completo!' : 'Addobbo extra'),
      h('div', { class: 'big' }, added ? added.name : 'Buone feste!'))
    : h('div', { class: 'reveal' },
      h('span', { class: 'chip bells' }, icon('gift', { size: 14, stroke: 2.4 }), col.extra ? 'Collezione completa' : 'Nuovo pezzo ' + col.unlocked + ' / ' + TROFEI_SESSIONE.length),
      h('div', { class: 'big' }, col.extra ? 'Un punto in più sullo stemma' : TROFEI_SESSIONE[col.newest].name)),
    h('div', { class: 'xp-gain' }, '+' + r.gained + ' XP'),
    h('div', { class: 'card' },
      h('div', { class: 'ph' }, h('h2', {}, up ? 'Livello ' + lv.level + '!' : 'Livello ' + lv.level), h('span', { class: 'title' }, titleForLevel(r.name, lv.level))),
      h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: 'width:' + Math.round((lv.into / lv.needed) * 100) + '%' })),
      h('div', { class: 'small' }, lv.into + ' / ' + lv.needed + ' XP al prossimo livello')),
    ...themes.map(t => h('div', { class: 'card unlock-new theme-new' },
      h('div', {}, icon('gift', { size: 22 }), ' ', h('strong', {}, 'Premio grande: '), t.name),
      h('button', { class: 'btn primary', onclick: e => useTheme(e.currentTarget, t.id) }, 'Usa subito'))),
    ...unlocked.map(u => h('div', { class: 'card unlock-new' }, h('div', {}, icon('gift', { size: 22 }), ' ', h('strong', {}, 'Sbloccato: '), u.name))),
    r.medals.length > 0 && h('div', { class: 'card' },
      h('div', { class: 'small' }, r.medals.length === 1 ? 'Nuova medaglia' : 'Nuove medaglie'),
      ...r.medals.map(m => h('div', { class: 'medal-new' },
        medalIcon(m.id, m.tier, false, 52),
        h('span', { class: 'session-title' }, (MEDALS.find(x => x.id === m.id) || {}).name),
        m.tier && h('span', { class: 'tier' }, tierDot(m.tier), ' ' + TIER_LABEL[m.tier])))),
    h('div', { class: 'card' },
      h('div', {}, icon('flame', { size: 20 }), ' Serie: ' + profile.weekly.streak + (profile.weekly.streak === 1 ? ' settimana' : ' settimane')),
      cycle && h('div', {}, icon('calendar', { size: 20 }), ' Mese: ' + cycleProgress(profile, cycle).done + '/' + cycleProgress(profile, cycle).goal + ' sessioni'),
      h('div', { class: 'small' }, minutes + (minutes === 1 ? ' minuto' : ' minuti') + ' di allenamento')),
    h('button', { class: 'btn primary start', onclick: () => { stop(); ctx.nav('#/p/' + r.name, { replace: true }); } }, 'Torna alla home')));
}
