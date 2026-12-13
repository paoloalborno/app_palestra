import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XP, levelForXp, titleForLevel, awardExercise, awardSession, weekStatus } from '../js/gamification.js';
import { defaultProfile } from '../js/storage.js';
import { addWeeks } from '../js/time.js';

const at = (y, m, d, h = 10, min = 0) => new Date(y, m - 1, d, h, min);
const dayOf = (ws, plus) => { const [y, m, d] = ws.split('-').map(Number); return new Date(y, m - 1, d + plus, 10, 0); };
const ex = (over = {}) => ({ sessionId: 's1', exerciseId: 'floor-press', setsDone: 3, feedback: 'ok', kg: 3, at: at(2026, 12, 7), ...over });
const ses = (over = {}) => ({ sessionId: 's1', sessionType: 'A', at: at(2026, 12, 7), durationSec: 3600, ...over });
/** Completa una settimana (A lunedì, B martedì) e restituisce il profilo. */
const doWeek = (p, ws) => {
  p = awardSession(p, { sessionId: 'A-' + ws, sessionType: 'A', at: dayOf(ws, 0), durationSec: 3600 }).profile;
  return awardSession(p, { sessionId: 'B-' + ws, sessionType: 'B', at: dayOf(ws, 1), durationSec: 3600 }).profile;
};
const W1 = '2026-12-07';

test('costanti XP della spec', () => {
  assert.deepEqual(XP, { set: 10, exercise: 20, feedback: 5, session: 100, week: 50 });
});
test('levelForXp: livello 1 parte da 0 e servono 150 XP per il 2', () => {
  assert.deepEqual(levelForXp(0), { level: 1, into: 0, needed: 150 });
  assert.deepEqual(levelForXp(149), { level: 1, into: 149, needed: 150 });
  assert.deepEqual(levelForXp(150), { level: 2, into: 0, needed: 200 });
  assert.deepEqual(levelForXp(350), { level: 3, into: 0, needed: 250 });
});
test('titleForLevel: titoli diversi per profilo, e oltre l\'ultimo si aggiunge la stella', () => {
  assert.ok(titleForLevel('TOPINO', 1).length > 0);
  assert.notEqual(titleForLevel('TOPINO', 1), titleForLevel('ROSPOLA', 1));
  assert.ok(titleForLevel('TOPINO', 99).endsWith(' ★'));
});

test('awardExercise: 3 serie + feedback = 55 XP e aggiorna tried, feedback e carichi', () => {
  const r = awardExercise(defaultProfile(), ex());
  assert.equal(r.gained, 55);
  assert.equal(r.profile.xp, 55);
  assert.deepEqual(r.profile.tried, ['floor-press']);
  assert.deepEqual(r.profile.feedback['floor-press'], ['ok']);
  assert.equal(r.profile.loads['floor-press'], 3);
});
test('awardExercise senza feedback: 50 XP', () => {
  assert.equal(awardExercise(defaultProfile(), ex({ feedback: null })).gained, 50);
});
test('awardExercise è idempotente per (sessione, esercizio)', () => {
  const a = awardExercise(defaultProfile(), ex());
  const b = awardExercise(a.profile, ex());
  assert.equal(b.gained, 0);
  assert.equal(b.profile.xp, 55);
  assert.deepEqual(b.profile.feedback['floor-press'], ['ok']);
});
test('lo stesso esercizio in due sessioni diverse dà XP due volte', () => {
  const a = awardExercise(defaultProfile(), ex());
  assert.equal(awardExercise(a.profile, ex({ sessionId: 's2' })).gained, 55);
});
test('un esercizio fatto da solo dà XP ma non crea una sessione', () => {
  const r = awardExercise(defaultProfile(), ex({ sessionId: 'solo:2026-12-07T10:00:00.000Z' }));
  assert.equal(r.gained, 55);
  assert.equal(r.profile.sessions.length, 0);
});
test('le funzioni non modificano il profilo in ingresso', () => {
  const p = defaultProfile(); const before = JSON.stringify(p);
  awardExercise(p, ex()); awardSession(p, ses());
  assert.equal(JSON.stringify(p), before);
});

test('awardSession: 100 XP, registra la sessione, ripetuta con lo stesso id = 0', () => {
  const a = awardSession(defaultProfile(), ses());
  assert.equal(a.gained, 100);
  assert.equal(a.profile.sessions.length, 1);
  assert.equal(a.profile.sessions[0].id, 's1');
  const b = awardSession(a.profile, ses());
  assert.equal(b.gained, 0);
  assert.equal(b.profile.sessions.length, 1);
  assert.equal(b.profile.xp, 100);
});
test('awardSession azzera inProgress della stessa sessione', () => {
  const p = { ...defaultProfile(), inProgress: { sessionId: 's1', sessionType: 'A', startedAt: 'x', doneIds: [], skippedIds: [], swapDone: false } };
  assert.equal(awardSession(p, ses()).profile.inProgress, null);
});
test('A e B nella stessa settimana: la seconda dà 100 + 50 e parte la serie', () => {
  const a = awardSession(defaultProfile(), ses({ sessionId: 'a', sessionType: 'A', at: at(2026, 12, 7) }));
  const b = awardSession(a.profile, ses({ sessionId: 'b', sessionType: 'B', at: at(2026, 12, 8) }));
  assert.equal(b.gained, 150);
  assert.equal(b.profile.weekly.streak, 1);
  assert.equal(b.profile.weekly.lastCountedWeek, W1);
});
test('domenica 23:59 e lunedì dopo NON completano la stessa settimana', () => {
  const a = awardSession(defaultProfile(), ses({ sessionId: 'a', sessionType: 'A', at: at(2026, 12, 13, 23, 59) }));
  const b = awardSession(a.profile, ses({ sessionId: 'b', sessionType: 'B', at: at(2026, 12, 14, 0, 0) }));
  assert.equal(b.gained, 100);
  assert.deepEqual(weekStatus(b.profile, W1), { A: true, B: false, complete: false });
  assert.equal(b.profile.weekly.streak, 0);
});
test('weekStatus segnala quali sessioni sono fatte', () => {
  const p = awardSession(defaultProfile(), ses({ sessionType: 'B', at: at(2026, 12, 9) })).profile;
  assert.deepEqual(weekStatus(p, W1), { A: false, B: true, complete: false });
});

test('serie: settimane consecutive 1, 2, 3, 4 e uno scudo alla quarta', () => {
  let p = defaultProfile();
  const got = [];
  for (let i = 0; i < 4; i++) { p = doWeek(p, addWeeks(W1, i)); got.push(p.weekly.streak); }
  assert.deepEqual(got, [1, 2, 3, 4]);
  assert.equal(p.weekly.shields, 1);
});
test('settimana saltata con scudo: la serie continua e lo scudo si consuma', () => {
  let p = defaultProfile();
  for (let i = 0; i < 4; i++) p = doWeek(p, addWeeks(W1, i));
  p = doWeek(p, addWeeks(W1, 5));          // salta la settimana 4 (indice)
  assert.equal(p.weekly.streak, 5);
  assert.equal(p.weekly.shields, 0);
});
test('settimana saltata senza scudo: la serie riparte da 1', () => {
  let p = doWeek(defaultProfile(), W1);
  p = doWeek(p, addWeeks(W1, 2));
  assert.equal(p.weekly.streak, 1);
});
test('lo scudo non supera 1 nemmeno dopo 8 settimane di fila', () => {
  let p = defaultProfile();
  for (let i = 0; i < 8; i++) p = doWeek(p, addWeeks(W1, i));
  assert.equal(p.weekly.streak, 8);
  assert.equal(p.weekly.shields, 1);
});
test('due settimane saltate: serie a 1 anche con lo scudo', () => {
  let p = defaultProfile();
  for (let i = 0; i < 4; i++) p = doWeek(p, addWeeks(W1, i));
  p = doWeek(p, addWeeks(W1, 6));
  assert.equal(p.weekly.streak, 1);
});
