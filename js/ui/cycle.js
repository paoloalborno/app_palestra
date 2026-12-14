// Il "mese": 4 settimane / 8 sessioni, con obiettivo personale, premio reale e trofeo finale.
import { h } from './dom.js';
import { launchConfetti } from './confetti.js';
import { medalIcon, TIER_LABEL } from './medals.js';
import { icon } from './icons.js';
import { ring } from './ring.js';
import { countUp } from './fx.js';
import { GOALS, REWARDS } from '../data/goals.js';
import { startCycle, closeCycle, cycleProgress, cycleSummary, cycleWeekCounts, evaluateMedals, MEDALS } from '../gamification.js';
import { mainIds } from './session.js';
import { weekStart, addWeeks } from '../time.js';

/** 'none' (nessun ciclo aperto), 'active' o 'ended' (dalla 5ª settimana in poi, da chiudere). */
export function cycleState(cycle, today) {
  if (!cycle || cycle.closedAt) return 'none';
  return weekStart(today) >= addWeeks(cycle.startWeek, 4) ? 'ended' : 'active';
}

/** Messaggio gentile (mai di colpa) se la settimana scorsa, dentro il ciclo, è stata di pausa. */
export function gentleNote(profile, cycle, today) {
  if (cycleState(cycle, today) !== 'active') return null;
  const prev = addWeeks(weekStart(today), -1);
  if (prev < cycle.startWeek) return null;
  const had = profile.sessions.some(s => weekStart(new Date(s.at)) === prev);
  return had ? null : 'Settimana scorsa è stata di pausa: nessun problema. Si riparte con calma, una sessione alla volta.';
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* si prova il metodo vecchio */ }
  try {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}

function copyButton(text) {
  const b = h('button', { class: 'btn' }, 'Copia dati per la nuova scheda');
  b.addEventListener('click', async () => { b.textContent = (await copyText(text)) ? 'Copiato ✓' : 'Non riesco a copiare: selezionali qui sopra'; });
  return b;
}

function trophyBlock(c, summary) {
  return h('div', { class: 'card trophy' },
    h('div', { class: 'trophy-icon' }, medalIcon('cycle-complete', c.trophy, false, 110)),
    h('h2', {}, 'Trofeo ' + TIER_LABEL[c.trophy]),
    c.reward && h('p', {}, 'Il tuo premio: ', h('strong', {}, c.reward)),
    h('pre', { class: 'summary' }, summary),
    copyButton(summary));
}

function ceremony(root, ctx, name, cycleId) {
  const now = new Date();
  let trophy = null, medals = [];
  ctx.store.updateProfile(name, prof => {
    const closed = closeCycle(prof, cycleId, now);
    trophy = closed.trophy;
    const m = evaluateMedals(closed.profile, mainIds(name), now);
    medals = m.newMedals;
    return m.profile;
  });
  const prof = ctx.store.getState().profiles[name];
  const c = prof.cycles.find(x => x.id === cycleId);
  const { done, goal } = cycleProgress(prof, c);
  if (trophy !== 'bronze') launchConfetti();
  ctx.cues.play('fanfare');
  const names = medals.map(m => ((MEDALS.find(x => x.id === m.id) || {}).name || '') + (m.tier ? ' · ' + TIER_LABEL[m.tier] : '')).filter(Boolean);
  root.replaceChildren(h('div', { class: 'screen' },
    h('h1', {}, 'Mese concluso!'),
    h('p', { class: 'big' }, done + '/' + goal + ' sessioni'),
    trophy === 'bronze' && h('p', { class: 'sub' }, 'Ogni sessione conta: hai costruito un\'abitudine. Il prossimo mese parte da qui.'),
    trophyBlock(c, cycleSummary(prof, c)),
    ...names.map(n => h('p', { class: 'big' }, icon('medal', { size: 28 }), ' ' + n)),
    h('button', { class: 'btn primary', onclick: () => ctx.nav('#/p/' + name + '/cycle', { replace: true }) }, 'Inizia un nuovo mese'),
    h('button', { class: 'link', onclick: () => ctx.nav('#/p/' + name) }, 'Torna alla home')));
}

/** Campo con icona accanto al titolo. */
const field = (ico, label, input) => h('label', { class: 'field' }, h('span', { class: 'field-t' }, icon(ico, { size: 18 }), label), input);

/** Le 4 settimane, ciascuna con i suoi 2 pallini (sessione fatta = pieno). */
function weekGrid(profile, c, today) {
  const now = weekStart(today);
  return h('div', { class: 'weeks' }, ...cycleWeekCounts(profile, c).map((n, i) => h('div', {
    class: 'week' + (addWeeks(c.startWeek, i) === now ? ' now' : ''), 'aria-label': 'Settimana ' + (i + 1) + ': ' + n + ' sessioni',
  },
    h('div', { class: 'dots' }, ...[0, 1].map(k => h('span', { class: 'wdot' + (k < n ? ' on' : '') }, k < n ? icon('check', { size: 14, stroke: 3.2 }) : null))),
    h('span', { class: 'week-t' }, 'Sett. ' + (i + 1)))));
}

const goalRow = (ico, label, value) => h('div', { class: 'goal-row' },
  h('span', { class: 'ico-disc' }, icon(ico, { size: 22 })),
  h('div', {}, h('div', { class: 'gcol-t' }, label), h('div', { class: 'session-title' }, value)));

function setupScreen(root, ctx, name, profile) {
  const last = [...profile.cycles].reverse().find(c => c.closedAt);
  const goal = h('input', { type: 'number', min: 1, max: 8, value: 8, inputmode: 'numeric', id: 'goal-sessions' });
  const personal = h('input', { type: 'text', value: GOALS[name].personalGoal, id: 'goal-personal', maxlength: 80 });
  const reward = h('select', { id: 'goal-reward' }, ...REWARDS.map(r => h('option', { value: r }, r)));
  const begin = () => {
    const n = Math.min(8, Math.max(1, parseInt(goal.value, 10) || 8));
    ctx.store.updateProfile(name, p => startCycle(p, { startWeek: weekStart(new Date()), goalSessions: n, personalGoal: personal.value.trim(), reward: reward.value }));
    ctx.nav('#/p/' + name, { replace: true });
  };
  root.replaceChildren(h('div', { class: 'screen' },
    h('h1', {}, 'Inizia il mese'),
    h('div', { class: 'row' },
      h('span', { class: 'chip' }, icon('calendar', { size: 14, stroke: 2.4 }), '4 settimane'),
      h('span', { class: 'chip' }, icon('dumbbell', { size: 14, stroke: 2.4 }), '8 sessioni'),
      h('span', { class: 'chip' }, icon('gift', { size: 14, stroke: 2.4 }), 'un premio vero')),
    field('target', 'Sessioni da fare', goal),
    field('star', 'Obiettivo personale', personal),
    field('gift', 'Premio', reward),
    h('button', { class: 'btn primary start', onclick: begin }, icon('play', { size: 20 }), 'Inizia'),
    last && h('h2', { class: 'section' }, 'Il mese scorso'),
    last && trophyBlock(last, cycleSummary(profile, last))));
}

function statusScreen(root, ctx, name, profile, c, st) {
  const { done, goal } = cycleProgress(profile, c);
  const canClose = st === 'ended' || done >= goal;
  const note = gentleNote(profile, c, new Date());
  const from = new Date(c.startWeek + 'T00:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  root.replaceChildren(h('div', { class: 'screen' },
    h('h1', {}, 'Il mese'),
    h('div', { class: 'month-ring', 'aria-label': done + ' sessioni su ' + goal },
      ring({ value: done, max: goal, size: 208, stroke: 10 },
        h('span', { class: 'month-num' }, countUp(done), h('small', {}, '/' + goal)),
        h('span', { class: 'gcol-t' }, 'sessioni'))),
    h('section', { class: 'card' },
      weekGrid(profile, c, new Date()),
      h('div', { class: 'small center-t' }, 'Dal ' + from)),
    (c.personalGoal || c.reward) && h('section', { class: 'card' },
      c.personalGoal && goalRow('target', 'Obiettivo', c.personalGoal),
      c.reward && goalRow('gift', 'Premio', c.reward)),
    note && h('p', { class: 'note with-ico' }, icon('heart', { size: 20 }), note),
    st === 'ended' && h('p', { class: 'note with-ico' }, icon('trophy', { size: 20 }), 'Le 4 settimane sono finite: vediamo il trofeo.'),
    canClose
      ? h('button', { class: 'btn primary start', onclick: () => ceremony(root, ctx, name, c.id) }, icon('trophy', { size: 20 }), 'Chiudi il mese')
      : h('p', { class: 'small with-ico' }, icon('clock', { size: 18 }), 'Si chiude dopo la 4ª settimana, o appena raggiungi l\'obiettivo.')));
}

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const profile = ctx.store.getState().profiles[name];
  const c = profile.cycles.find(x => !x.closedAt) || null;
  const st = cycleState(c, new Date());
  if (st === 'none') setupScreen(root, ctx, name, profile); else statusScreen(root, ctx, name, profile, c, st);
}
