// Il "mese": 4 settimane / 8 sessioni, con obiettivo personale, premio reale e trofeo finale.
import { h } from './dom.js';
import { launchConfetti } from './confetti.js';
import { TIER_ICON, TIER_LABEL } from './medals.js';
import { startCycle, closeCycle, cycleProgress, cycleSummary, evaluateMedals, MEDALS } from '../gamification.js';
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
  return had ? null : 'Settimana scorsa è stata di pausa: nessun problema. Si riparte con calma, una sessione alla volta. 💪';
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
    h('div', { class: 'trophy-icon' }, TIER_ICON[c.trophy]),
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
    ...names.map(n => h('p', { class: 'big' }, '🏅 ' + n)),
    h('button', { class: 'btn primary', onclick: () => ctx.nav('#/p/' + name + '/cycle', { replace: true }) }, 'Inizia un nuovo mese'),
    h('button', { class: 'link', onclick: () => ctx.nav('#/p/' + name) }, 'Torna alla home')));
}

function setupScreen(root, ctx, name, profile) {
  const last = [...profile.cycles].reverse().find(c => c.closedAt);
  const goal = h('input', { type: 'number', min: 1, max: 8, value: 8, inputmode: 'numeric', id: 'goal-sessions' });
  const personal = h('input', { type: 'text', placeholder: 'Es. 10 piegamenti di fila', id: 'goal-personal', maxlength: 80 });
  const reward = h('input', { type: 'text', placeholder: 'Es. una pizza insieme', id: 'goal-reward', maxlength: 80 });
  const begin = () => {
    const n = Math.min(8, Math.max(1, parseInt(goal.value, 10) || 8));
    ctx.store.updateProfile(name, p => startCycle(p, { startWeek: weekStart(new Date()), goalSessions: n, personalGoal: personal.value.trim(), reward: reward.value.trim() }));
    ctx.nav('#/p/' + name, { replace: true });
  };
  root.replaceChildren(h('div', { class: 'screen' },
    h('button', { class: 'link', onclick: () => ctx.nav('#/p/' + name) }, '← Home'),
    h('h1', {}, 'Inizia il mese'),
    h('p', { class: 'sub' }, '4 settimane di allenamento, fino a 8 sessioni. Scegli un traguardo e un premio vero.'),
    h('label', { class: 'field' }, h('span', {}, 'Sessioni da fare nel mese'), goal),
    h('label', { class: 'field' }, h('span', {}, 'Il tuo obiettivo personale'), personal),
    h('label', { class: 'field' }, h('span', {}, 'Il premio (quello vero!)'), reward),
    h('button', { class: 'btn primary start', onclick: begin }, 'Inizia'),
    last && h('h2', { class: 'section' }, 'Il mese scorso'),
    last && trophyBlock(last, cycleSummary(profile, last))));
}

function statusScreen(root, ctx, name, profile, c, st) {
  const { done, goal } = cycleProgress(profile, c);
  const canClose = st === 'ended' || done >= goal;
  const note = gentleNote(profile, c, new Date());
  root.replaceChildren(h('div', { class: 'screen' },
    h('button', { class: 'link', onclick: () => ctx.nav('#/p/' + name) }, '← Home'),
    h('h1', {}, 'Il mese'),
    h('div', { class: 'card' },
      h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: 'width:' + Math.min(100, Math.round((done / goal) * 100)) + '%' })),
      h('div', { class: 'big' }, done + '/' + goal + ' sessioni'),
      c.personalGoal && h('div', {}, 'Obiettivo: ', h('strong', {}, c.personalGoal)),
      c.reward && h('div', {}, 'Premio: ', h('strong', {}, c.reward)),
      h('div', { class: 'small' }, 'Dal ' + c.startWeek + ' · 4 settimane')),
    note && h('p', { class: 'note' }, note),
    st === 'ended' && h('p', { class: 'sub' }, 'Le 4 settimane sono finite: chiudiamo il mese e vediamo il trofeo.'),
    canClose
      ? h('button', { class: 'btn primary start', onclick: () => ceremony(root, ctx, name, c.id) }, 'Chiudi il mese')
      : h('p', { class: 'small' }, 'Il mese si chiude da solo alla fine della quarta settimana, o prima se raggiungi l\'obiettivo.')));
}

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const profile = ctx.store.getState().profiles[name];
  const c = profile.cycles.find(x => !x.closedAt) || null;
  const st = cycleState(c, new Date());
  if (st === 'none') setupScreen(root, ctx, name, profile); else statusScreen(root, ctx, name, profile, c, st);
}
