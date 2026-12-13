import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultProfile, discardSession } from '../js/storage.js';
import { awardExercise } from '../js/gamification.js';

const at = new Date(2026, 11, 14, 10);

/** Profilo con una sessione appena iniziata (con foto dello stato di partenza) e un esercizio fatto dentro. */
function started() {
  const base = { ...defaultProfile(), xp: 40 };
  const snapshot = structuredClone({ ...base, inProgress: null });
  let p = { ...base, inProgress: { sessionId: 'se-1', sessionType: 'A', startedAt: at.toISOString(), doneIds: [], skippedIds: [], swapDone: false, snapshot } };
  p = awardExercise(p, { sessionId: 'se-1', exerciseId: 'floor-press', setsDone: 3, feedback: 'ok', kg: 4, at }).profile;
  p.inProgress = { ...p.inProgress, doneIds: ['floor-press'] };
  return { base, p };
}

test('discardSession: azzera la sessione e annulla XP, serie, feedback e carichi fatti dentro', () => {
  const { base, p } = started();
  assert.ok(p.xp > base.xp);
  const q = discardSession(p);
  assert.equal(q.inProgress, null);
  assert.equal(q.xp, 40);
  assert.deepEqual(q.sets, []);
  assert.deepEqual(q.awarded, []);
  assert.deepEqual(q.loads, {});
  assert.deepEqual(q.feedback, {});
  assert.deepEqual(q.tried, []);
});

test('discardSession: dopo aver ricominciato lo stesso esercizio dà di nuovo XP (una sola volta)', () => {
  const { p } = started();
  const q = discardSession(p);
  const again = awardExercise({ ...q, inProgress: null }, { sessionId: 'se-2', exerciseId: 'floor-press', setsDone: 3, feedback: 'ok', kg: 4, at });
  assert.equal(again.profile.xp, p.xp);
});

test('discardSession: non tocca sessioni già completate, serie, tema e mese', () => {
  const { p } = started();
  const withOthers = { ...p, theme: 'notte', sessions: [{ id: 'se-0', sessionType: 'B', at: at.toISOString(), durationSec: 3000 }],
    weekly: { streak: 3, shields: 1, lastCountedWeek: '2026-12-07' }, cycles: [{ id: 'c1', startWeek: '2026-12-14', goalSessions: 8, personalGoal: '', reward: '', closedAt: null, trophy: null }] };
  const q = discardSession(withOthers);
  assert.equal(q.theme, 'notte');
  assert.equal(q.sessions.length, 1);
  assert.equal(q.weekly.streak, 3);
  assert.equal(q.cycles.length, 1);
});

test('discardSession: senza sessione in corso non cambia nulla', () => {
  const p = defaultProfile();
  assert.equal(discardSession(p), p);
});

test('discardSession: sessione vecchia senza foto → si chiude comunque, XP già presi restano', () => {
  const { p } = started();
  const old = { ...p, inProgress: { ...p.inProgress, snapshot: undefined } };
  const q = discardSession(old);
  assert.equal(q.inProgress, null);
  assert.equal(q.xp, p.xp);
});
