import { h } from './dom.js';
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

function xpBar(profile, name) {
  const lv = levelForXp(profile.xp);
  const open = unlockedAt(lv.level);
  const framed = open.some(u => u.kind === 'frame' && u.id === 'oro');
  const extra = open.some(u => u.kind === 'title' && u.id === 'costante') ? ' · Il costante' : '';
  return h('section', { class: 'card hero' + (framed ? ' frame-oro' : '') },
    h('div', { class: 'hello' }, 'Ciao ' + name + ' · Lv ' + lv.level),
    h('div', { class: 'title' }, titleForLevel(name, lv.level) + extra),
    h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': lv.into, 'aria-valuemax': lv.needed },
      h('div', { class: 'bar-fill', style: 'width:' + Math.round((lv.into / lv.needed) * 100) + '%' })),
    h('div', { class: 'small' }, lv.into + ' / ' + lv.needed + ' XP al prossimo livello'));
}

function weekCard(profile, now) {
  const ws = weekStart(now);
  const st = weekStatus(profile, ws);
  const w = profile.weekly;
  const dot = (ok, label) => h('span', { class: 'dot' + (ok ? ' on' : '') }, ok ? '✓ ' + label : label);
  return h('section', { class: 'card' },
    h('h2', {}, 'Questa settimana'),
    h('div', { class: 'row' }, dot(st.A, 'Sessione A'), dot(st.B, 'Sessione B')),
    h('div', { class: 'small' },
      'Serie: ' + w.streak + (w.streak === 1 ? ' settimana' : ' settimane') + (w.shields ? ' · 🛡️ scudo pronto' : '')));
}

function cycleCard(profile, ctx, now) {
  const name = ctx.route.params.profile;
  const c = profile.cycles.find(x => !x.closedAt) || null;
  const go = () => ctx.nav('#/p/' + name + '/cycle');
  if (!c) {
    return h('section', { class: 'card' },
      h('h2', {}, 'Il mese'),
      h('p', {}, '4 settimane, 8 sessioni: un traguardo da raggiungere.'),
      h('button', { class: 'btn', onclick: go }, 'Inizia il mese'));
  }
  const { done, goal } = cycleProgress(profile, c);
  const canClose = cycleState(c, now) === 'ended' || done >= goal;
  const note = gentleNote(profile, c, now);
  return h('section', { class: 'card clickable', onclick: go },
    h('h2', {}, 'Il mese'),
    h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: 'width:' + Math.min(100, Math.round((done / goal) * 100)) + '%' })),
    h('div', { class: 'small' }, done + '/' + goal + ' sessioni' + (c.personalGoal ? ' · ' + c.personalGoal : '')),
    note && h('div', { class: 'note' }, note),
    canClose && h('button', { class: 'btn primary', onclick: e => { e.stopPropagation(); go(); } }, 'Chiudi il mese'));
}

function sessionCard(plan, s, next, name, ctx) {
  const mins = estimateMinutes(s, BY_ID);
  const isNext = s.id === next;
  return h('button', { class: 'card session' + (isNext ? ' next' : ''), 'data-session': s.id, onclick: () => ctx.nav('#/p/' + name + '/s/' + s.id) },
    isNext && h('span', { class: 'tag' }, 'Prossima'),
    h('span', { class: 'session-id' }, s.id),
    h('span', { class: 'session-body' },
      h('span', { class: 'session-title' }, s.title),
      h('span', { class: 'small' }, '≈ ' + mins + ' min · manubri nella ' + (s.dumbbellPart === 'first' ? '1ª' : '2ª') + ' parte'),
      isNext && h('span', { class: 'small couple' }, 'In coppia: fate la stessa sessione insieme')));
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
    xpBar(profile, name),
    ip && h('div', { class: 'card resume' },
      h('button', { class: 'resume-main', onclick: () => ctx.nav('#/p/' + name + '/s/' + ip.sessionType) },
        h('strong', {}, 'Riprendi sessione ' + ip.sessionType), h('span', { class: 'small' }, ' · ' + ip.doneIds.length + ' esercizi fatti')),
      h('button', { class: 'resume-restart', id: 'restart', onclick: async () => { if (await restartSession(ctx, name)) mount(root, ctx); } }, 'Ricomincia da zero')),
    h('h2', { class: 'section' }, 'Le tue sessioni'),
    ...plan.sessions.map(s => sessionCard(plan, s, next, name, ctx)),
    weekCard(profile, now),
    cycleCard(profile, ctx, now),
    h('nav', { class: 'grid2' },
      h('button', { class: 'btn', onclick: () => ctx.nav('#/p/' + name + '/tools') }, '🧰 Strumenti'),
      h('button', { class: 'btn', onclick: () => ctx.nav('#/p/' + name + '/medals') }, '🏅 Medaglie'),
      h('button', { class: 'btn', onclick: () => ctx.nav('#/settings') }, '⚙️ Impostazioni'),
      h('button', { class: 'btn', onclick: () => ctx.nav('#/?change=1') }, '👤 Cambia profilo'))));
}
