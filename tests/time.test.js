import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, addWeeks, weeksBetween, cycleWeeks, toISODate } from '../js/time.js';

test('domenica 23:59 resta nella settimana che inizia lunedì prima', () => {
  assert.equal(weekStart(new Date(2026, 11, 13, 23, 59)), '2026-12-07');
});
test('lunedì 00:00 apre una nuova settimana', () => {
  assert.equal(weekStart(new Date(2026, 11, 14, 0, 0)), '2026-12-14');
});
test('il cambio d\'anno non sposta la settimana', () => {
  assert.equal(weekStart(new Date(2027, 0, 1)), '2026-12-28');
});
test('addWeeks attraversa il cambio ora di ottobre', () => {
  assert.equal(addWeeks('2026-10-19', 1), '2026-10-26');
});
test('addWeeks attraversa il cambio d\'anno', () => {
  assert.equal(addWeeks('2026-12-28', 1), '2027-01-04');
});
test('weeksBetween conta settimane intere', () => {
  assert.equal(weeksBetween('2026-12-07', '2026-12-28'), 3);
});
test('cycleWeeks restituisce 4 lunedì consecutivi', () => {
  const w = cycleWeeks('2026-12-07');
  assert.equal(w.length, 4);
  assert.equal(w[3], '2026-12-28');
});
test('toISODate usa la data locale', () => {
  assert.equal(toISODate(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
