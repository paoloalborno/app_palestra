// Gamification: XP, livelli, serie settimanale con scudo. Funzioni pure sul Profile (mai in-place).
// Ogni premio vale UNA volta sola: le chiavi già assegnate stanno in profile.awarded.
import { weekStart, weeksBetween, cycleWeeks } from './time.js';

export const XP = { set: 10, exercise: 20, feedback: 5, session: 100, week: 50 };

/** XP necessari per salire dal livello n al successivo. */
const needed = n => 100 + 50 * n;

/** Livello (da 1) per un totale di XP, con i punti dentro il livello e quelli che servono. */
export function levelForXp(xp) {
  let level = 1, left = Math.max(0, xp);
  while (left >= needed(level)) { left -= needed(level); level++; }
  return { level, into: left, needed: needed(level) };
}

const TITLES = {
  TOPINO: ['Topino in riscaldamento', 'Topino determinato', 'Topino tenace', 'Topino d\'acciaio', 'Topino corazzato', 'Topino scolpito', 'Topino titano', 'Topino leggendario', 'Topino colossale', 'Re dei Topini'],
  ROSPOLA: ['Rospola in riscaldamento', 'Rospola scattante', 'Rospola tenace', 'Rospola fiammante', 'Rospola scolpita', 'Rospola inarrestabile', 'Rospola radiosa', 'Rospola leggendaria', 'Rospola sublime', 'Regina delle Rospole'],
};

export function titleForLevel(profile, level) {
  const list = TITLES[profile] || TITLES.TOPINO;
  return level <= list.length ? list[level - 1] : list[list.length - 1] + ' ★';
}

const clone = p => structuredClone(p);
const unique = (arr, v) => (arr.includes(v) ? arr : [...arr, v]);

/** XP per un esercizio completato. Una sola volta per (sessione, esercizio). */
export function awardExercise(p, e) {
  const key = 'ex:' + e.sessionId + ':' + e.exerciseId;
  if (p.awarded.includes(key)) return { profile: p, gained: 0 };
  const q = clone(p);
  const gained = XP.set * e.setsDone + XP.exercise + (e.feedback ? XP.feedback : 0);
  q.awarded.push(key);
  q.xp += gained;
  q.tried = unique(q.tried, e.exerciseId);
  if (e.feedback) q.feedback[e.exerciseId] = [...(q.feedback[e.exerciseId] || []), e.feedback];
  if (e.kg != null) q.loads[e.exerciseId] = e.kg;
  for (let i = 0; i < e.setsDone; i++) q.sets.push({ exerciseId: e.exerciseId, sessionId: e.sessionId, at: e.at.toISOString(), reps: null, seconds: null, kg: e.kg ?? null });
  return { profile: q, gained };
}

/** Quali sessioni sono fatte nella settimana che inizia a ws (lunedì). */
export function weekStatus(p, ws) {
  const inWeek = p.sessions.filter(s => weekStart(new Date(s.at)) === ws);
  const A = inWeek.some(s => s.sessionType === 'A');
  const B = inWeek.some(s => s.sessionType === 'B');
  return { A, B, complete: A && B };
}

/**
 * Sessione da proporre. Di norma si alterna A→B dall'ultima fatta; con byWeek (scheda ordinata)
 * la prima della settimana è sempre la A.
 */
export function nextSessionId(p, now = new Date(), byWeek = false) {
  if (byWeek) {
    const w = weekStatus(p, weekStart(now));
    return w.A && !w.B ? 'B' : 'A';
  }
  const last = [...p.sessions].sort((a, b) => a.at.localeCompare(b.at)).pop();
  return last && last.sessionType === 'A' ? 'B' : 'A';
}

function countWeek(q, ws) {
  const w = q.weekly;
  const gap = w.lastCountedWeek == null ? null : weeksBetween(w.lastCountedWeek, ws);
  if (gap !== null && gap < 1) return;            // settimana già contata o precedente: non tocca la serie
  if (gap === 1) w.streak += 1;
  else if (gap === 2 && w.shields > 0) { w.shields -= 1; w.streak += 1; }   // lo scudo copre la settimana mancata
  else w.streak = 1;
  if (w.streak % 4 === 0) w.shields = Math.min(1, w.shields + 1);
  w.lastCountedWeek = ws;
}

/** XP per una sessione completa (+ bonus alla settimana completa) e aggiornamento della serie. */
export function awardSession(p, e) {
  const key = 'se:' + e.sessionId;
  if (p.awarded.includes(key)) return { profile: p, gained: 0 };
  const q = clone(p);
  q.awarded.push(key);
  q.xp += XP.session;
  let gained = XP.session;
  q.sessions.push({ id: e.sessionId, sessionType: e.sessionType, at: e.at.toISOString(), durationSec: e.durationSec });
  if (q.inProgress && q.inProgress.sessionId === e.sessionId) q.inProgress = null;
  const ws = weekStart(e.at);
  const wkKey = 'wk:' + ws;
  if (weekStatus(q, ws).complete && !q.awarded.includes(wkKey)) {
    q.awarded.push(wkKey);
    q.xp += XP.week;
    gained += XP.week;
    countWeek(q, ws);
  }
  return { profile: q, gained };
}

// ---------------------------------------------------------------- medaglie

const TIER_ORDER = ['bronze', 'silver', 'gold'];
const tierFor = (value, steps) => { let t = null; for (const [tier, min] of steps) if (value >= min) t = tier; return t; };

/** Ogni medaglia: tiers null = medaglia semplice; check(p, ctx) → true/false oppure il tier raggiunto. */
export const MEDALS = [
  { id: 'first-session', name: 'Si parte!', criterion: 'Completa la tua prima sessione', tiers: null, check: p => p.sessions.length >= 1 },
  { id: 'sessions', name: 'Costanza', criterion: 'Completa 5 / 10 / 25 sessioni', tiers: ['bronze', 'silver', 'gold'],
    check: p => tierFor(p.sessions.length, [['bronze', 5], ['silver', 10], ['gold', 25]]) },
  { id: 'perfect-week', name: 'Settimana perfetta', criterion: 'Fai sia la sessione A sia la B nella stessa settimana', tiers: null, check: p => p.awarded.some(k => k.startsWith('wk:')) },
  { id: 'streak', name: 'Serie di fuoco', criterion: '2 / 4 / 8 settimane perfette di fila', tiers: ['bronze', 'silver', 'gold'],
    check: p => tierFor(p.weekly.streak, [['bronze', 2], ['silver', 4], ['gold', 8]]) },
  { id: 'cycle-complete', name: 'Mese completato', criterion: 'Chiudi un ciclo di 4 settimane raggiungendo l\'obiettivo di sessioni', tiers: null,
    check: p => p.cycles.some(c => c.closedAt && cycleProgress(p, c).done >= c.goalSessions) },
  { id: 'variant-up', name: 'Livello su!', criterion: 'Passa a una variante più difficile di un esercizio', tiers: null, check: p => Object.values(p.variants).some(v => v > 0) },
  { id: 'new-max-load', name: 'Più forte di ieri', criterion: 'Alza i kg di un esercizio rispetto a quando hai iniziato', tiers: null,
    check: p => {
      const byEx = {};
      for (const s of p.sets) if (s.kg != null) (byEx[s.exerciseId] ||= []).push(s.kg);
      return Object.values(byEx).some(a => Math.max(...a) > Math.min(...a));
    } },
  { id: 'explorer', name: 'Esploratore', criterion: 'Prova tutti gli esercizi principali', tiers: null, check: (p, ctx) => ctx.allMainIds.every(id => p.tried.includes(id)) },
];

/** Assegna le medaglie nuove e gli upgrade di tier. */
export function evaluateMedals(p, allMainIds, now) {
  const q = clone(p);
  const newMedals = [];
  for (const m of MEDALS) {
    const res = m.check(q, { allMainIds });
    if (!res) continue;
    const tier = m.tiers ? res : null;
    const have = q.medals[m.id];
    const better = !have || (tier && TIER_ORDER.indexOf(tier) > TIER_ORDER.indexOf(have.tier));
    if (!better) continue;
    q.medals[m.id] = { tier, at: now.toISOString() };
    newMedals.push({ id: m.id, tier });
  }
  return { profile: q, newMedals };
}

/** Un pezzo della collezione per ogni sessione completata: quanti sbloccati, l'ultimo, il prossimo (indici) e le sessioni oltre la fine. */
export function collectionState(sessions, total) {
  const unlocked = Math.min(sessions, total);
  return { unlocked, newest: unlocked > 0 ? unlocked - 1 : null, next: unlocked < total ? unlocked : null, extra: Math.max(0, sessions - total) };
}

/** Quanto manca a una medaglia: {value, target} verso il prossimo grado (o 1/1 se si fa in un colpo solo). */
export function medalProgress(p, m, allMainIds, now) {
  /** Il grado già preso non si perde: si punta sempre a quello dopo, anche se il conteggio riparte. */
  const step = (value, all) => {
    const held = ['bronze', 'silver', 'gold'].indexOf(p.medals[m.id]?.tier);
    if (held === all.length - 1) return { value: all[held], target: all[held] };
    const steps = all.slice(held + 1);
    const target = steps.find(t => value < t) ?? steps[steps.length - 1];
    return { value: Math.min(value, target), target };
  };
  const got = !!p.medals[m.id];
  const done = n => ({ value: n, target: n });
  if (m.id === 'sessions') return step(p.sessions.length, [5, 10, 25]);
  if (m.id === 'streak') return step(p.weekly.streak, [2, 4, 8]);
  if (m.id === 'perfect-week') {
    if (got) return done(2);
    const w = weekStatus(p, weekStart(now));
    return { value: Number(w.A) + Number(w.B), target: 2 };
  }
  if (m.id === 'explorer') {
    if (got) return done(allMainIds.length);
    return { value: allMainIds.filter(id => p.tried.includes(id)).length, target: allMainIds.length };
  }
  if (got) return done(1);
  if (m.id === 'cycle-complete') {
    const c = p.cycles.find(x => !x.closedAt);
    if (c) { const { done: n, goal } = cycleProgress(p, c); return { value: Math.min(n, goal), target: goal }; }
  }
  return { value: m.check(p, { allMainIds }) ? 1 : 0, target: 1 };
}

/** Sessioni fatte in ciascuna delle 4 settimane del ciclo. */
export function cycleWeekCounts(p, c) {
  return cycleWeeks(c.startWeek).map(w => p.sessions.filter(s => weekStart(new Date(s.at)) === w).length);
}

// ---------------------------------------------------------------- cicli di 4 settimane

/** Avvia un ciclo (se non esiste già uno con la stessa settimana di partenza). */
export function startCycle(p, o) {
  const id = 'cy-' + o.startWeek;
  if (p.cycles.some(c => c.id === id)) return p;
  const q = clone(p);
  q.cycles.push({ id, startWeek: o.startWeek, goalSessions: o.goalSessions ?? 8, personalGoal: o.personalGoal || '', reward: o.reward || '', closedAt: null, trophy: null });
  return q;
}

/** Sessioni (non esercizi singoli) fatte nelle 4 settimane del ciclo. */
export function cycleProgress(p, c) {
  const weeks = cycleWeeks(c.startWeek);
  const done = p.sessions.filter(s => weeks.includes(weekStart(new Date(s.at)))).length;
  return { done, goal: c.goalSessions };
}

/** Chiude il ciclo e assegna il trofeo: ≥100 % oro, ≥75 % argento, altrimenti bronzo (mai senza trofeo). */
export function closeCycle(p, cycleId, now) {
  const c = p.cycles.find(x => x.id === cycleId);
  if (!c) throw new Error('ciclo inesistente: ' + cycleId);
  if (c.closedAt) return { profile: p, trophy: c.trophy };
  const { done, goal } = cycleProgress(p, c);
  const ratio = goal > 0 ? done / goal : 1;
  const trophy = ratio >= 1 ? 'gold' : ratio >= 0.75 ? 'silver' : 'bronze';
  const q = clone(p);
  const cc = q.cycles.find(x => x.id === cycleId);
  cc.closedAt = now.toISOString();
  cc.trophy = trophy;
  return { profile: q, trophy };
}

/** Testo copiabile "Dati per la nuova scheda". */
export function cycleSummary(p, c) {
  const { done, goal } = cycleProgress(p, c);
  const lines = [
    'Dati per la nuova scheda – ciclo dal ' + c.startWeek + ' (4 settimane)',
    'Sessioni: ' + done + '/' + goal,
    'Obiettivo personale: ' + (c.personalGoal || '—'),
    'Premio: ' + (c.reward || '—'),
    '',
    'Esercizi (ultimo feedback / kg raggiunti / variante):',
  ];
  const ids = [...new Set([...Object.keys(p.feedback), ...Object.keys(p.loads), ...Object.keys(p.variants)])].sort();
  for (const id of ids) {
    const fb = p.feedback[id] || [];
    lines.push('- ' + id + ': ' + (fb.length ? fb[fb.length - 1] : '—') + (p.loads[id] != null ? ' / ' + p.loads[id] + ' kg' : '') + (p.variants[id] ? ' / variante ' + (p.variants[id] + 1) : ''));
  }
  if (!ids.length) lines.push('(nessun dato)');
  return lines.join('\n');
}

// ---------------------------------------------------------------- premi in-app

export const UNLOCKS = [
  { level: 2, kind: 'title', id: 'costante', name: 'Titolo "Il costante"' },
  { level: 3, kind: 'theme', id: 'notte', name: 'Tema Notte' },
  { level: 5, kind: 'frame', id: 'oro', name: 'Cornice dorata' },
  { level: 8, kind: 'theme', id: 'neon', name: 'Tema Neon' },
];

/** Tutti i premi sbloccati a quel livello. */
export function unlockedAt(level) {
  return UNLOCKS.filter(u => u.level <= level);
}
