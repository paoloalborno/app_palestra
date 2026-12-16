import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSessionId } from '../js/gamification.js';
import { PLANS } from '../js/data/plans.js';

const now = new Date(2026, 11, 23, 12);          // mercoledì
const sess = (d, type) => ({ id: 's' + d + type, sessionType: type, at: new Date(2026, 11, d, 12).toISOString(), durationSec: 3600 });
const next = (sessions, byWeek) => nextSessionId({ sessions }, now, byWeek);

test('alternanza: parte la A, poi si alterna con l\'ultima fatta', () => {
  assert.equal(next([]), 'A');
  assert.equal(next([sess(15, 'A')]), 'B');
  assert.equal(next([sess(15, 'A'), sess(17, 'B')]), 'A');
});
test('per settimana: la prima della settimana è sempre la A, anche se la scorsa si è chiusa con la A', () => {
  assert.equal(next([sess(15, 'A')], true), 'A');
  assert.equal(next([sess(21, 'A')], true), 'B');
  assert.equal(next([sess(21, 'B')], true), 'A');
  assert.equal(next([sess(21, 'A'), sess(22, 'B')], true), 'A');
});
test('solo la scheda di ROSPOLA è ordinata per settimana', () => {
  assert.equal(PLANS.ROSPOLA.byWeek, true);
  assert.ok(!PLANS.TOPINO.byWeek);
});
