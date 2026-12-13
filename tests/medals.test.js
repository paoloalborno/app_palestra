import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEDALS, evaluateMedals, startCycle, cycleProgress, closeCycle, cycleSummary, UNLOCKS, unlockedAt } from '../js/gamification.js';
import { defaultProfile } from '../js/storage.js';
import { addWeeks } from '../js/time.js';

const NOW = new Date(2026, 11, 20, 12, 0);
const W1 = '2026-12-07';
const log = (id, ws, plus = 0, type = 'A') => { const [y, m, d] = ws.split('-').map(Number); return { id, sessionType: type, at: new Date(y, m - 1, d + plus, 10).toISOString(), durationSec: 3600 }; };
const withSessions = (n, p = defaultProfile()) => ({ ...p, sessions: Array.from({ length: n }, (_, i) => log('s' + i, addWeeks(W1, Math.floor(i / 2)), i % 2, i % 2 ? 'B' : 'A')) });
const tierOf = (r, id) => (r.profile.medals[id] || {}).tier;
const MAIN = ['floor-press', 'piegamenti'];

test('MEDALS elenca tutte le medaglie con criterio visibile', () => {
  assert.deepEqual(MEDALS.map(m => m.id).sort(), ['cycle-complete', 'explorer', 'first-session', 'new-max-load', 'perfect-week', 'sessions', 'streak', 'variant-up']);
  for (const m of MEDALS) assert.ok(m.name && m.criterion, m.id);
});
test('prima sessione: medaglia senza tier', () => {
  const r = evaluateMedals(withSessions(1), MAIN, NOW);
  assert.deepEqual(r.newMedals.find(m => m.id === 'first-session'), { id: 'first-session', tier: null });
});
test('5 sessioni → sessions bronzo; 10 → solo l\'upgrade ad argento; 25 → oro', () => {
  const a = evaluateMedals(withSessions(5), MAIN, NOW);
  assert.equal(tierOf(a, 'sessions'), 'bronze');
  const b = evaluateMedals(withSessions(10, a.profile), MAIN, NOW);
  assert.equal(tierOf(b, 'sessions'), 'silver');
  assert.deepEqual(b.newMedals.filter(m => m.id === 'sessions'), [{ id: 'sessions', tier: 'silver' }]);
  assert.equal(tierOf(evaluateMedals(withSessions(25), MAIN, NOW), 'sessions'), 'gold');
});
test('valutare due volte non riassegna nulla', () => {
  const a = evaluateMedals(withSessions(5), MAIN, NOW);
  assert.deepEqual(evaluateMedals(a.profile, MAIN, NOW).newMedals, []);
});
test('serie di 2, 4, 8 settimane → bronzo, argento, oro', () => {
  const t = s => tierOf(evaluateMedals({ ...defaultProfile(), weekly: { streak: s, shields: 0, lastCountedWeek: W1 } }, MAIN, NOW), 'streak');
  assert.equal(t(1), undefined);
  assert.equal(t(2), 'bronze');
  assert.equal(t(4), 'silver');
  assert.equal(t(8), 'gold');
});
test('settimana perfetta quando una settimana è stata contata', () => {
  const p = { ...defaultProfile(), awarded: ['wk:' + W1] };
  assert.ok(evaluateMedals(p, MAIN, NOW).newMedals.some(m => m.id === 'perfect-week'));
});
test('variant-up: primo salto di variante', () => {
  assert.ok(evaluateMedals({ ...defaultProfile(), variants: { piegamenti: 1 } }, MAIN, NOW).newMedals.some(m => m.id === 'variant-up'));
});
test('new-max-load: i kg di un esercizio superano quelli di partenza', () => {
  const set = (kg) => ({ exerciseId: 'curl-bicipiti', sessionId: 's', at: NOW.toISOString(), reps: null, seconds: null, kg });
  assert.ok(!evaluateMedals({ ...defaultProfile(), sets: [set(3), set(3)] }, MAIN, NOW).newMedals.some(m => m.id === 'new-max-load'));
  assert.ok(evaluateMedals({ ...defaultProfile(), sets: [set(3), set(4)] }, MAIN, NOW).newMedals.some(m => m.id === 'new-max-load'));
});
test('explorer: provati tutti gli esercizi principali', () => {
  assert.ok(!evaluateMedals({ ...defaultProfile(), tried: ['floor-press'] }, MAIN, NOW).newMedals.some(m => m.id === 'explorer'));
  assert.ok(evaluateMedals({ ...defaultProfile(), tried: MAIN }, MAIN, NOW).newMedals.some(m => m.id === 'explorer'));
});

test('startCycle crea il ciclo con valori predefiniti e non lo duplica', () => {
  const p = startCycle(defaultProfile(), { startWeek: W1, personalGoal: '10 piegamenti', reward: 'pizza' });
  assert.equal(p.cycles.length, 1);
  assert.equal(p.cycles[0].goalSessions, 8);
  assert.equal(p.cycles[0].closedAt, null);
  assert.equal(startCycle(p, { startWeek: W1, personalGoal: 'x', reward: 'y' }).cycles.length, 1);
});
test('cycleProgress conta solo le sessioni nelle 4 settimane del ciclo', () => {
  let p = startCycle(defaultProfile(), { startWeek: W1, personalGoal: '', reward: '' });
  p = { ...p, sessions: [log('a', W1), log('b', addWeeks(W1, 3), 6, 'B'), log('c', addWeeks(W1, 4), 0), log('z', addWeeks(W1, -1), 6)] };
  assert.deepEqual(cycleProgress(p, p.cycles[0]), { done: 2, goal: 8 });
});
const cycleWith = n => {
  let p = startCycle(defaultProfile(), { startWeek: W1, personalGoal: '10 piegamenti standard', reward: 'pizza insieme' });
  return { ...p, sessions: Array.from({ length: n }, (_, i) => log('s' + i, addWeeks(W1, Math.floor(i / 2)), i % 2)) };
};
test('trofeo: 8/8 oro, 6/8 argento, 2/8 bronzo', () => {
  assert.equal(closeCycle(cycleWith(8), 'cy-' + W1, NOW).trophy, 'gold');
  assert.equal(closeCycle(cycleWith(6), 'cy-' + W1, NOW).trophy, 'silver');
  assert.equal(closeCycle(cycleWith(2), 'cy-' + W1, NOW).trophy, 'bronze');
});
test('closeCycle chiamata due volte: stesso trofeo, closedAt invariato', () => {
  const a = closeCycle(cycleWith(8), 'cy-' + W1, NOW);
  const b = closeCycle(a.profile, 'cy-' + W1, new Date(2027, 0, 5));
  assert.equal(b.trophy, 'gold');
  assert.equal(b.profile.cycles[0].closedAt, a.profile.cycles[0].closedAt);
});
test('chiudere un ciclo completo assegna la medaglia cycle-complete', () => {
  const r = evaluateMedals(closeCycle(cycleWith(8), 'cy-' + W1, NOW).profile, MAIN, NOW);
  assert.ok(r.newMedals.some(m => m.id === 'cycle-complete'));
  assert.ok(!evaluateMedals(closeCycle(cycleWith(3), 'cy-' + W1, NOW).profile, MAIN, NOW).newMedals.some(m => m.id === 'cycle-complete'));
});
test('cycleSummary contiene obiettivo personale, premio e la parola ciclo', () => {
  const p = { ...cycleWith(4), feedback: { piegamenti: ['ok', 'easy'] }, loads: { 'curl-bicipiti': 5 } };
  const s = cycleSummary(p, p.cycles[0]);
  assert.ok(s.includes('10 piegamenti standard'));
  assert.ok(s.includes('pizza insieme'));
  assert.ok(s.toLowerCase().includes('ciclo'));
  assert.ok(s.includes('4/8'));
  assert.ok(s.includes('piegamenti') && s.includes('easy'));
});
test('premi in-app: nessuno al livello 1, almeno uno al livello 3', () => {
  assert.deepEqual(unlockedAt(1), []);
  assert.ok(unlockedAt(3).length >= 1);
  assert.ok(UNLOCKS.length >= 3);
  assert.ok(UNLOCKS.every(u => u.level >= 2 && ['theme', 'title', 'frame'].includes(u.kind)));
});
