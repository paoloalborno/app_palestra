import { test } from 'node:test';
import assert from 'node:assert/strict';
import { medalProgress, cycleWeekCounts, MEDALS } from '../js/gamification.js';
import { rangeGeometry } from '../js/goals.js';
import { defaultProfile } from '../js/storage.js';

const medal = id => MEDALS.find(m => m.id === id);
const now = new Date(2026, 11, 23, 12);          // mercoledì
const sess = (d, type = 'A') => ({ id: 's' + d + type, sessionType: type, at: new Date(2026, 11, d, 12).toISOString(), durationSec: 3600 });
const prof = over => ({ ...defaultProfile(), ...over });
const prog = (id, over, ids = []) => medalProgress(prof(over), medal(id), ids, now);

test('medalProgress: costanza punta al prossimo grado e si ferma all\'oro', () => {
  const n = k => ({ sessions: Array.from({ length: k }, (_, i) => sess(i + 1)) });
  assert.deepEqual(prog('sessions', n(3)), { value: 3, target: 5 });
  assert.deepEqual(prog('sessions', n(5)), { value: 5, target: 10 });
  assert.deepEqual(prog('sessions', n(30)), { value: 25, target: 25 });
});
test('medalProgress: con un grado già preso si punta al successivo, anche se la serie riparte', () => {
  const held = (tier, streak) => ({ medals: { streak: { tier, at: now.toISOString() } }, weekly: { streak, shields: 0, lastCountedWeek: null } });
  assert.deepEqual(prog('streak', held('bronze', 0)), { value: 0, target: 4 });
  assert.deepEqual(prog('streak', held('silver', 1)), { value: 1, target: 8 });
  assert.deepEqual(prog('streak', held('gold', 0)), { value: 8, target: 8 });
});
test('medalProgress: serie di fuoco, prima sessione, settimana perfetta', () => {
  assert.deepEqual(prog('streak', { weekly: { streak: 3, shields: 0, lastCountedWeek: null } }), { value: 3, target: 4 });
  assert.deepEqual(prog('first-session', {}), { value: 0, target: 1 });
  assert.deepEqual(prog('perfect-week', { sessions: [sess(21, 'A')] }), { value: 1, target: 2 });
});
test('medalProgress: una medaglia già presa senza gradi è piena', () => {
  assert.deepEqual(prog('perfect-week', { medals: { 'perfect-week': { tier: null, at: now.toISOString() } } }), { value: 2, target: 2 });
});
test('medalProgress: mese, variante, carico, esploratore', () => {
  const cy = { id: 'c', startWeek: '2026-12-07', goalSessions: 6, personalGoal: '', reward: '', closedAt: null, trophy: null };
  assert.deepEqual(prog('cycle-complete', { cycles: [cy], sessions: [sess(8), sess(15)] }), { value: 2, target: 6 });
  assert.deepEqual(prog('variant-up', { variants: { piegamenti: 1 } }), { value: 1, target: 1 });
  assert.deepEqual(prog('new-max-load', {}), { value: 0, target: 1 });
  assert.deepEqual(prog('explorer', { tried: ['a', 'x'] }, ['a', 'b', 'c']), { value: 1, target: 3 });
});
test('cycleWeekCounts: sessioni per ciascuna delle 4 settimane, fuori ciclo escluse', () => {
  const cy = { startWeek: '2026-12-07' };
  assert.deepEqual(cycleWeekCounts(prof({ sessions: [sess(1), sess(8), sess(10, 'B'), sess(22)] }), cy), [2, 0, 1, 0]);
});
test('rangeGeometry: zona al centro, punto dentro la zona', () => {
  const g = rangeGeometry(0, 1, 0.5);
  assert.ok(g.from > 0 && g.to < 100 && g.from < g.at && g.at < g.to);
});
test('rangeGeometry: intervalli negativi e valori fuori scala restano sulla barra', () => {
  const g = rangeGeometry(-2, -0.5, -9);
  assert.equal(g.at, 0);
  assert.ok(g.from >= 0 && g.to <= 100 && g.from < g.to);
  assert.equal(rangeGeometry(-2, -0.5, 9).at, 100);
});
test('rangeGeometry: senza valore niente punto', () => {
  assert.equal(rangeGeometry(5, 15, null).at, null);
});
