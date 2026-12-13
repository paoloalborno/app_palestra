import { h } from './dom.js';
import { icon } from './icons.js';
import { mascot, burstPoints } from './mascot.js';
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

/** Stella a 12 punte con il numero del livello. */
export function badge(n) {
  const b = h('div', { class: 'level-badge' });
  b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + burstPoints(12, 48, 40) + '" fill="#fff" stroke="#15152e" stroke-width="5" stroke-linejoin="round"/></svg>';
  b.append(h('span', {}, String(n)));
  return b;
}

const cap = n => n[0] + n.slice(1).toLowerCase();
/** Frase della mascotte: dipende da cosa c'è da fare adesso. */
function coachLine(profile, name, next, ip, now) {
  if (ip) return 'Sessione ' + ip.sessionType + ' a metà: riprendiamo?';
  if (weekStatus(profile, weekStart(now)).complete) return 'Settimana perfetta! Adesso un po\' di riposo te lo meriti.';
  return 'Ciao ' + cap(name) + '! Oggi tocca alla sessione ' + next + '.';
}

function levelCard(profile) {
  const lv = levelForXp(profile.xp);
  const open = unlockedAt(lv.level);
  const framed = open.some(u => u.kind === 'frame' && u.id === 'oro');
  const extra = open.some(u => u.kind === 'title' && u.id === 'costante');
  const name = document.body.dataset.profile;
  const fill = h('div', { class: 'xpbar-fill', style: 'width:0%' });
  const pct = Math.max(4, Math.round((lv.into / lv.needed) * 100));
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = pct + '%'; }));
  return h('section', { class: 'level' + (framed ? ' frame-oro' : ''), 'aria-label': 'Livello ' + lv.level },
    badge(lv.level),
    h('div', { class: 'level-body' },
      h('div', { class: 'level-title' }, titleForLevel(name, lv.level)),
      extra && h('div', { class: 'small-title' }, 'Il costante'),
      h('div', { class: 'xpbar', role: 'progressbar', 'aria-valuenow': lv.into, 'aria-valuemax': lv.needed }, fill),
      h('small', {}, lv.into + ' / ' + lv.needed + ' XP · livello ' + (lv.level + 1) + ' a ' + (lv.needed - lv.into) + ' XP')));
}

function weekCard(profile, now) {
  const ws = weekStart(now);
  const st = weekStatus(profile, ws);
  const w = profile.weekly;
  const pill = (ok, id) => h('div', { class: 'wk-pill' + (ok ? ' on' : '') },
    h('span', { class: 'wk-dot' }, ok ? icon('check', { size: 16, stroke: 3.2 }) : id), 'Sessione ' + id);
  return h('section', { class: 'panel' },
    h('div', { class: 'ph' }, h('h2', {}, 'Questa settimana'),
      h('div', { class: 'streak', title: 'Settimane perfette di fila' }, icon('flame', { size: 22 }), w.streak)),
    h('div', { class: 'wk' }, pill(st.A, 'A'), pill(st.B, 'B')),
    w.shields ? h('div', { class: 'small' }, icon('shield', { size: 16 }), ' Scudo pronto: copre una settimana di pausa') : null);
}

function cycleCard(profile, ctx, now) {
  const name = ctx.route.params.profile;
  const c = profile.cycles.find(x => !x.closedAt) || null;
  const go = () => ctx.nav('#/p/' + name + '/cycle');
  if (!c) {
    return h('section', { class: 'panel' },
      h('h2', {}, 'Il mese'),
      h('p', { class: 'sub' }, '4 settimane, 8 sessioni: un traguardo da raggiungere.'),
      h('button', { class: 'btn', onclick: go }, 'Inizia il mese'));
  }
  const { done, goal } = cycleProgress(profile, c);
  const canClose = cycleState(c, now) === 'ended' || done >= goal;
  const note = gentleNote(profile, c, now);
  return h('section', { class: 'panel clickable', onclick: go },
    h('div', { class: 'ph' }, h('h2', {}, 'Il mese'), h('span', { class: 'display' }, done + '/' + goal)),
    h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: 'width:' + Math.min(100, Math.round((done / goal) * 100)) + '%' })),
    c.personalGoal ? h('div', { class: 'small' }, 'Obiettivo: ' + c.personalGoal) : null,
    note && h('div', { class: 'note' }, note),
    canClose && h('button', { class: 'btn primary', onclick: e => { e.stopPropagation(); go(); } }, 'Chiudi il mese'));
}

function sessionTile(s, next, name, ctx) {
  const mins = estimateMinutes(s, BY_ID);
  const isNext = s.id === next;
  return h('button', { class: 'tile' + (isNext ? ' next' : ''), 'data-session': s.id, onclick: () => ctx.nav('#/p/' + name + '/s/' + s.id) },
    isNext && h('span', { class: 'tag' }, 'Prossima'),
    h('span', { class: 'tile-letter', 'aria-hidden': 'true' }, s.id),
    h('span', { class: 'tile-main' },
      h('span', { class: 'tile-title' }, s.title),
      h('span', { class: 'tile-meta' },
        h('span', {}, icon('clock', { size: 16, stroke: 2.4 }), '≈ ' + mins + ' min'),
        h('span', {}, icon('dumbbell', { size: 16, stroke: 2.4 }), 'Manubri nella ' + (s.dumbbellPart === 'first' ? '1ª' : '2ª') + ' parte'))),
    h('span', { class: 'tile-go' }, icon('next', { size: 20, stroke: 3 })),
    isNext && h('span', { class: 'tile-couple' }, 'In coppia: fate la stessa sessione insieme'));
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
      h('button', { class: 'chip-btn', onclick: () => ctx.nav('#/?change=1') }, icon('swap', { size: 18, stroke: 2.6 }), 'Cambia')),
    h('section', { class: 'coach' },
      mascot(name, { mood: ip ? 'effort' : 'happy', size: 112 }),
      h('div', { class: 'bubble' }, h('div', { class: 'display' }, coachLine(profile, name, next, ip, now)))),
    levelCard(profile),
    ip && h('div', { class: 'resume' },
      h('button', { class: 'resume-main', onclick: () => ctx.nav('#/p/' + name + '/s/' + ip.sessionType) },
        h('span', { class: 'pulse' }), 'Riprendi la sessione ' + ip.sessionType + ' · ' + ip.doneIds.length + (ip.doneIds.length === 1 ? ' esercizio fatto' : ' esercizi fatti')),
      h('button', { class: 'resume-restart', id: 'restart', onclick: async () => { if (await restartSession(ctx, name)) mount(root, ctx); } }, 'Ricomincia da zero')),
    h('h2', { class: 'section' }, 'Allenamenti'),
    ...plan.sessions.map(s => sessionTile(s, next, name, ctx)),
    weekCard(profile, now),
    cycleCard(profile, ctx, now)));
}
