import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inXmas, xmasCount, bestXmasCount, SEASON_THEMES, themesUnlocked, themesJustUnlocked, TREE_GOAL, treeStatus } from '../js/season.js';

const d = (y, m, g, h = 12, min = 0) => new Date(y, m - 1, g, h, min);
const s = (...dates) => dates.map(x => ({ at: x.toISOString() }));

test('Natale: dal 1° dicembre al 6 gennaio compresi, ora locale', () => {
  assert.equal(inXmas(d(2026, 11, 30, 23, 59)), false);
  assert.equal(inXmas(d(2026, 12, 1, 0, 30)), true);
  assert.equal(inXmas(d(2027, 1, 6, 23, 59)), true);
  assert.equal(inXmas(d(2027, 1, 7, 0, 1)), false);
});
test('albero: contano solo le sessioni di questo Natale, anche a cavallo dell\'anno', () => {
  const list = s(d(2025, 12, 20), d(2026, 11, 28), d(2026, 12, 14), d(2026, 12, 31), d(2027, 1, 2), d(2027, 1, 20));
  assert.equal(xmasCount(list, d(2027, 1, 3)), 3);
  assert.equal(xmasCount(list, d(2026, 12, 14)), 3);
  assert.equal(xmasCount(list, d(2027, 2, 1)), 0);
  assert.equal(xmasCount([], d(2026, 12, 14)), 0);
});
test('il miglior Natale resta: un tema preso non si perde a feste finite', () => {
  const list = s(d(2025, 12, 2), d(2025, 12, 5), d(2026, 12, 14));
  assert.equal(bestXmasCount(list), 2);
  assert.deepEqual(themesUnlocked(list).map(t => t.id), ['neve']);
});
test('temi delle feste: due traguardi raggiungibili, e si annunciano una volta sola', () => {
  assert.deepEqual(SEASON_THEMES.map(t => [t.id, t.need]), [['neve', 2], ['natale', 5]]);
  const five = s(...[2, 4, 8, 11, 15].map(g => d(2026, 12, g)));
  assert.deepEqual(themesUnlocked(five).map(t => t.id), ['neve', 'natale']);
  assert.deepEqual(themesJustUnlocked(five).map(t => t.id), ['natale']);
  assert.deepEqual(themesJustUnlocked(five.slice(0, 3)), []);
  assert.deepEqual(themesJustUnlocked([]), []);
});
test('l\'albero è completo a 8 addobbi: un traguardo raggiungibile entro il 6 gennaio', () => {
  assert.equal(TREE_GOAL, 8);
  assert.deepEqual(treeStatus(5), { done: 5, goal: 8, complete: false });
  assert.deepEqual(treeStatus(8), { done: 8, goal: 8, complete: true });
  assert.deepEqual(treeStatus(11), { done: 8, goal: 8, complete: true });
});
