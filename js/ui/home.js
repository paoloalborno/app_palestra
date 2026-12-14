import { h } from './dom.js';
import { icon } from './icons.js';
import { ring } from './ring.js';
import { countUp } from './fx.js';
import { crest, pieceThumb } from './crest.js';
import { TROFEI_SESSIONE } from '../data/collection.js';
import { XMAS_STICKERS } from '../data/natale.js';
import { inXmas, xmasCount, bestXmasCount, SEASON_THEMES, treeStatus } from '../season.js';
import { tree } from './xmas.js';
import { collectionState } from '../gamification.js';
import { PLANS } from '../data/plans.js';
import { EXERCISES } from '../data/exercises.js';
import { estimateMinutes } from '../data/schema.js';
import { levelForXp, titleForLevel, weekStatus, cycleProgress, unlockedAt } from '../gamification.js';
import { cycleState, gentleNote } from './cycle.js';
import { weekStart } from '../time.js';
import { restartSession } from './session.js';

const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

/** Alternanza A→B in base all'ultima sessione fatta; senza storico parte la A. */
export function nextSessionId(profile) {
  const last = [...profile.sessions].sort((a, b) => a.at.localeCompare(b.at)).pop();
  return last && last.sessionType === 'A' ? 'B' : 'A';
}

function greeting(now) {
  const hr = now.getHours();
  return hr < 6 ? 'Buonanotte' : hr < 13 ? 'Buongiorno' : hr < 18 ? 'Buon pomeriggio' : 'Buonasera';
}

/** Una riga che dice cosa c'è da fare adesso. */
function coachLine(profile, next, ip, now) {
  if (ip) return 'Sessione ' + ip.sessionType + ' a metà. Riprendi da dove eri.';
  if (weekStatus(profile, weekStart(now)).complete) return 'Settimana completata. Adesso recupera.';
  return 'Oggi tocca alla sessione ' + next + '.';
}

function levelBlock(profile) {
  const lv = levelForXp(profile.xp);
  const open = unlockedAt(lv.level);
  const extra = open.some(u => u.kind === 'title' && u.id === 'costante');
  const name = document.body.dataset.profile;
  return h('div', { class: 'pblock level', 'aria-label': 'Livello ' + lv.level },
    ring({ value: lv.into, max: lv.needed, size: 92, stroke: 5 },
      h('span', { class: 'ring-lv' }, 'Livello'), h('span', { class: 'ring-num' }, String(lv.level))),
    h('div', { class: 'level-body' },
      h('div', { class: 'level-title' }, titleForLevel(name, lv.level)),
      extra && h('div', { class: 'small-title' }, 'Il costante'),
      h('small', {}, h('b', {}, countUp(lv.into)), ' / ' + lv.needed + ' XP')));
}

function weekBlock(profile, now) {
  const ws = weekStart(now);
  const st = weekStatus(profile, ws);
  const w = profile.weekly;
  const pill = (ok, id) => h('div', { class: 'wk-pill' + (ok ? ' on' : '') },
    h('span', { class: 'wk-dot' }, ok ? icon('check', { size: 14, stroke: 3 }) : id), 'Sessione ' + id);
  return h('div', { class: 'pblock' },
    h('div', { class: 'ph' }, h('h2', {}, 'Questa settimana'),
      h('div', { class: 'streak', title: 'Settimane perfette di fila' }, icon('flame', { size: 20 }), w.streak)),
    h('div', { class: 'wk' }, pill(st.A, 'A'), pill(st.B, 'B')),
    w.shields ? h('span', { class: 'chip shield', title: 'Copre una settimana di pausa' }, icon('shield', { size: 14, stroke: 2.4 }), 'Scudo pausa pronto') : null);
}

function cycleBlock(profile, ctx, now) {
  const name = ctx.route.params.profile;
  const c = profile.cycles.find(x => !x.closedAt) || null;
  const go = () => ctx.nav('#/p/' + name + '/cycle');
  if (!c) {
    return h('div', { class: 'pblock' },
      h('h2', {}, 'Il mese'),
      h('div', { class: 'row' },
        h('span', { class: 'chip' }, icon('calendar', { size: 14, stroke: 2.4 }), '4 settimane'),
        h('span', { class: 'chip' }, icon('trophy', { size: 14, stroke: 2.4 }), '8 sessioni')),
      h('button', { class: 'btn', onclick: go }, 'Inizia il mese'));
  }
  const { done, goal } = cycleProgress(profile, c);
  const canClose = cycleState(c, now) === 'ended' || done >= goal;
  const note = gentleNote(profile, c, now);
  return h('div', { class: 'pblock clickable', onclick: go },
    h('div', { class: 'ph' }, h('h2', {}, 'Il mese'), h('span', { class: 'display' }, done + '/' + goal)),
    h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: 'width:' + Math.min(100, Math.round((done / goal) * 100)) + '%' })),
    c.personalGoal ? h('div', { class: 'small with-ico' }, icon('target', { size: 16 }), c.personalGoal) : null,
    note && h('div', { class: 'note with-ico' }, icon('heart', { size: 18 }), note),
    canClose && h('button', { class: 'btn primary', onclick: e => { e.stopPropagation(); go(); } }, 'Chiudi il mese'));
}

/** La collezione in una riga: a che punto si è e cosa sblocca la prossima sessione. */
function collectionRow(profile, name, ctx) {
  const s = collectionState(profile.sessions.length, TROFEI_SESSIONE.length);
  const next = s.next === null ? null : TROFEI_SESSIONE[s.next];
  const shown = next || TROFEI_SESSIONE[s.newest];
  return h('button', { class: 'collect', onclick: () => ctx.nav('#/p/' + name + '/medals') },
    h('span', { class: 'piece' + (next ? ' next' : ' on') }, pieceThumb(shown)),
    h('span', { class: 'collect-main' },
      h('span', { class: 'gcol-t' }, next ? 'La prossima sessione sblocca' : 'Collezione completa'),
      h('span', { class: 'session-title' }, next ? next.name : s.extra ? '+' + s.extra + ' oltre lo stemma' : 'Stemma completo'),
      h('span', { class: 'bar' }, h('span', { class: 'bar-fill', style: 'width:' + Math.round((s.unlocked / TROFEI_SESSIONE.length) * 100) + '%' }))),
    h('span', { class: 'chip' }, s.unlocked + ' / ' + TROFEI_SESSIONE.length));
}

/** A Natale la riga della collezione mostra l'albero: cosa appende la prossima sessione e quanto manca al prossimo tema. */
function treeRow(profile, name, ctx, now) {
  const count = xmasCount(profile.sessions, now);
  const { done, goal, complete } = treeStatus(count);
  const next = complete ? null : XMAS_STICKERS[count];
  const theme = SEASON_THEMES.find(t => bestXmasCount(profile.sessions) < t.need);
  const missing = theme && theme.need - count;
  return h('button', { class: 'collect xmas', onclick: () => ctx.nav('#/p/' + name + '/medals') },
    tree(count, { width: 84 }),
    h('span', { class: 'collect-main' },
      h('span', { class: 'gcol-t' }, next ? 'La prossima sessione appende' : 'Albero completo'),
      h('span', { class: 'session-title' }, next ? next.name : 'Buone feste!'),
      theme && h('span', { class: 'small' }, theme.name + ': ancora ' + missing + (missing === 1 ? ' sessione' : ' sessioni')),
      h('span', { class: 'bar' }, h('span', { class: 'bar-fill', style: 'width:' + Math.round((done / goal) * 100) + '%' }))),
    h('span', { class: 'chip' }, done + ' / ' + goal));
}

/** Livello, settimana e mese in un solo pannello, separati da linee sottili. */
function progressPanel(profile, ctx, now) {
  const framed = unlockedAt(levelForXp(profile.xp).level).some(u => u.kind === 'frame' && u.id === 'oro');
  return h('section', { class: 'panel progress' + (framed ? ' frame-oro' : '') },
    levelBlock(profile), weekBlock(profile, now), cycleBlock(profile, ctx, now));
}

function sessionTile(s, next, name, ctx) {
  const mins = estimateMinutes(s, BY_ID);
  const isNext = s.id === next;
  return h('button', { class: 'tile' + (isNext ? ' next' : ''), 'data-session': s.id, onclick: () => ctx.nav('#/p/' + name + '/s/' + s.id) },
    h('span', { class: 'tile-letter', 'aria-hidden': 'true' }, s.id),
    h('span', { class: 'tile-main' },
      isNext && h('span', { class: 'tag' }, 'Prossima'),
      h('span', { class: 'tile-title' }, s.title),
      h('span', { class: 'tile-meta' },
        h('span', {}, icon('clock', { size: 15, stroke: 1.8 }), '≈ ' + mins + ' min'),
        h('span', { class: 'halves', role: 'img', 'aria-label': 'Manubri nella ' + (s.dumbbellPart === 'first' ? '1ª' : '2ª') + ' parte' },
          icon('dumbbell', { size: 15, stroke: 1.8 }),
          ...['first', 'second'].map(b => h('i', { class: s.dumbbellPart === b ? 'on' : '' }, b === 'first' ? '1ª' : '2ª'))))),
    h('span', { class: 'tile-go' }, icon('next', { size: 20, stroke: 2 })),
    isNext && h('span', { class: 'tile-couple' }, icon('users', { size: 18, stroke: 1.8 }), 'Fatela insieme'));
}

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const st = ctx.store.getState();
  const profile = st.profiles[name];
  const plan = PLANS[name];
  const now = new Date();
  const next = nextSessionId(profile);
  const ip = profile.inProgress;
  root.replaceChildren(h('div', { class: 'screen' },
    h('header', { class: 'home-top' },
      h('div', {}, h('div', { class: 'small' }, greeting(now)), h('h1', {}, name)),
      h('button', { class: 'emblem-btn crest-btn', 'aria-label': 'Cambia profilo', onclick: () => ctx.nav('#/?change=1') }, crest(name, profile.sessions.length, { size: 112, draw: true }))),
    h('p', { class: 'lede' }, coachLine(profile, next, ip, now)),
    inXmas(now) ? treeRow(profile, name, ctx, now) : collectionRow(profile, name, ctx),
    ip && h('div', { class: 'resume' },
      h('button', { class: 'resume-main', onclick: () => ctx.nav('#/p/' + name + '/s/' + ip.sessionType) },
        h('span', { class: 'pulse' }), 'Riprendi la sessione ' + ip.sessionType + ' · ' + ip.doneIds.length + (ip.doneIds.length === 1 ? ' esercizio fatto' : ' esercizi fatti')),
      h('button', { class: 'resume-restart', id: 'restart', onclick: async () => { if (await restartSession(ctx, name)) mount(root, ctx); } }, 'Ricomincia da zero')),
    h('h2', { class: 'section' }, 'Allenamenti'),
    ...plan.sessions.map(s => sessionTile(s, next, name, ctx)),
    h('h2', { class: 'section' }, 'I tuoi progressi'),
    progressPanel(profile, ctx, now)));
}
