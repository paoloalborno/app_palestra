import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countSessions, sessionCalories, cycleCalories, expectedFor, strengthChange, judge, parseMeasure } from '../js/goals.js';
import { GOALS, REWARDS } from '../js/data/goals.js';
import { validateGoals } from '../js/data/schema.js';

test('sessionCalories: MET 3.5–5.0 × peso × ore, arrotondate', () => {
  assert.deepEqual(sessionCalories(3600, 70), { low: 245, high: 350 });
  assert.deepEqual(sessionCalories(1800, 60), { low: 105, high: 150 });
});
test('sessionCalories: senza peso valido non si inventa nulla', () => {
  for (const w of [null, undefined, 0, -3, NaN, 'abc']) assert.equal(sessionCalories(3600, w), null);
  assert.equal(sessionCalories(NaN, 70), null);
});
test('cycleCalories: somma le sessioni del ciclo, ignora quelle fuori', () => {
  const s = (at, durationSec = 3600) => ({ id: at, sessionType: 'A', at, durationSec });
  const profile = { sessions: [...Array.from({ length: 8 }, (_, i) => s('2026-12-' + String(15 + i).padStart(2, '0') + 'T10:00:00.000Z')), s('2026-11-01T10:00:00.000Z'), s('2027-02-01T10:00:00.000Z')] };
  const cycle = { startWeek: '2026-12-14' };
  assert.deepEqual(cycleCalories(profile, cycle, 70), { low: 1960, high: 2800, sessions: 8 });
  assert.equal(cycleCalories(profile, cycle, null), null);
  assert.equal(cycleCalories({ sessions: [] }, cycle, 70).sessions, 0);
});
test('expectedFor: scala sulle sessioni fatte, limitata a 0–1', () => {
  const row = { low: 0.2, high: 0.5 };
  assert.deepEqual(expectedFor(row, 4, 8), { low: 0.1, high: 0.25 });
  assert.deepEqual(expectedFor(row, 8, 8), { low: 0.2, high: 0.5 });
  assert.deepEqual(expectedFor(row, 20, 8), { low: 0.2, high: 0.5 });
  assert.deepEqual(expectedFor(row, 0, 8), { low: 0, high: 0 });
  assert.deepEqual(expectedFor({ low: -2, high: 0 }, 4, 8), { low: -1, high: 0 });
});
test('judge: dentro, sotto, sopra, e "presto" se non pronto o senza valore', () => {
  const row = { low: 5, high: 15, tol: 3 };
  assert.equal(judge(row, 10, true), 'inLinea');
  assert.equal(judge(row, 1.5, true), 'sotto');          // sotto 5 − 3 di tolleranza
  assert.equal(judge(row, 3, true), 'inLinea');          // dentro la tolleranza
  assert.equal(judge(row, 19, true), 'sopra');
  assert.equal(judge(row, 10, false), 'presto');
  assert.equal(judge(row, null, true), 'presto');
  assert.equal(judge(row, NaN, true), 'presto');
  assert.equal(judge({ low: 0, high: 1, tol: null }, 1.2, true), 'sopra');
});
test('strengthChange: variazione % media tra il primo e l\'ultimo carico per esercizio', () => {
  const set = (exerciseId, at, kg) => ({ exerciseId, sessionId: 's', at, reps: 10, seconds: null, kg });
  const sets = [set('a', '2026-12-15T10:00:00.000Z', 4), set('a', '2026-12-29T10:00:00.000Z', 4.4), set('b', '2026-12-15T10:00:00.000Z', 5), set('b', '2026-12-29T10:00:00.000Z', 5), set('c', '2026-12-20T10:00:00.000Z', 3)];
  assert.equal(strengthChange(sets, '2026-12-14'), 5);
  assert.equal(strengthChange(sets.slice(0, 2), '2026-12-14'), 10);
  assert.equal(strengthChange([set('a', '2026-12-15T10:00:00.000Z', null), set('a', '2026-12-29T10:00:00.000Z', null)], '2026-12-14'), null);
  assert.equal(strengthChange(sets, '2027-01-01'), null);
});
test('parseMeasure: virgola ok, vuoti, zero, negativi, fuori scala e testo → null', () => {
  assert.equal(parseMeasure('72,5', 'weight'), 72.5);
  assert.equal(parseMeasure(' 72.5 ', 'weight'), 72.5);
  assert.equal(parseMeasure('80', 'waist'), 80);
  for (const t of ['', '   ', '0', '-3', '500', '19.9', 'abc', '7 2', '72,5,1']) assert.equal(parseMeasure(t, 'weight'), null, JSON.stringify(t));
  assert.equal(parseMeasure('20', 'waist'), null);       // vita sotto 30
  assert.equal(parseMeasure('300', 'waist'), null);
});
test('mese: ogni profilo ha un obiettivo personale preimpostato e i premi a scelta sono distinti', () => {
  for (const name of ['TOPINO', 'ROSPOLA']) {
    const g = GOALS[name].personalGoal;
    assert.ok(typeof g === 'string' && g.trim().length > 0 && g.length <= 80, name);
  }
  assert.ok(REWARDS.length >= 4);
  assert.equal(new Set(REWARDS).size, REWARDS.length);
  assert.ok(REWARDS.every(r => r.trim().length > 0 && r.length <= 80));
});
test('GOALS: dati validi per entrambi i profili', () => {
  assert.deepEqual(validateGoals(GOALS), []);
  for (const name of ['TOPINO', 'ROSPOLA']) {
    const ids = GOALS[name].rows.map(r => r.id);
    assert.deepEqual(ids, ['calorie', 'peso', 'vita', 'massa', 'forza']);
  }
});
test('validateGoals: segnala intervalli rovesci, id doppi e testi vuoti', () => {
  const bad = { TOPINO: { headline: '', assumptions: 'x', rows: [{ id: 'a', label: 'L', unit: 'kg', low: 2, high: 1, how: 'h', tol: null }, { id: 'a', label: '', unit: 'kg', low: 0, high: 1, how: 'h', tol: null }] } };
  const errs = validateGoals(bad);
  assert.ok(errs.length >= 3);
});

test('countSessions: sessioni dentro il ciclo, anche senza peso; senza ciclo tutte', () => {
  const s = at => ({ id: at, sessionType: 'A', at, durationSec: 3000 });
  const profile = { sessions: [s('2026-12-15T10:00:00.000Z'), s('2026-12-30T10:00:00.000Z'), s('2026-11-01T10:00:00.000Z')] };
  assert.equal(countSessions(profile, { startWeek: '2026-12-14' }), 2);
  assert.equal(countSessions(profile, null), 3);
});

test("judge: dove l'atteso è una discesa, scendere più del previsto non è 'sotto'", () => {
  const peso = { low: -2, high: 0, tol: 1 };
  assert.equal(judge(peso, -3.5, true), 'oltre');
  assert.equal(judge(peso, 2, true), 'sopra');
  const forza = { low: 5, high: 15, tol: 3 };
  assert.equal(judge(forza, 1, true), 'sotto');
});
