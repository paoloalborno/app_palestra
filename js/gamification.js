// Gamification: XP, livelli, serie settimanale con scudo. Funzioni pure sul Profile (mai in-place).
// Ogni premio vale UNA volta sola: le chiavi già assegnate stanno in profile.awarded.
import { weekStart, weeksBetween } from './time.js';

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
