import { test } from 'node:test';
import assert from 'node:assert/strict';
import { animationU } from '../js/figure/render.js';

test('animationU: all\'inizio resta sulla prima posa', () => {
  assert.equal(animationU(0, 2), 0);
  assert.equal(animationU(300, 2), 0);          // pausa iniziale
});
test('animationU: con 2 pose va da 0 a 1 e torna a 0 (ping-pong)', () => {
  const HOLD = 350, MOVE = 1100;
  assert.equal(animationU(HOLD + MOVE, 2), 1);                       // arrivo
  assert.equal(animationU(2 * (HOLD + MOVE), 2), 0);                 // di nuovo alla partenza
  const mid = animationU(HOLD + MOVE / 2, 2);
  assert.ok(mid > 0 && mid < 1);
});
test('animationU: tempo negativo (il primo frame può precedere t0) non dà NaN e vale la prima posa', () => {
  assert.equal(animationU(-5, 2), 0);
  assert.equal(animationU(-5000, 3), 0);
});
test('animationU: resta sempre tra 0 e n-1, anche dopo ore', () => {
  for (const n of [2, 3]) for (const t of [0, 1, 999, 123456, 3.6e6, 7.2e9, 1e12]) {
    const u = animationU(t, n);
    assert.ok(Number.isFinite(u) && u >= 0 && u <= n - 1, 'n=' + n + ' t=' + t + ' u=' + u);
  }
});
