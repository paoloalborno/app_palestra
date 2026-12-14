import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TROFEI_SESSIONE } from '../js/data/collection.js';
import { collectionState } from '../js/gamification.js';

const N = TROFEI_SESSIONE.length;

test('collezione: almeno 24 pezzi (3 mesi), tutti distinti e disegnabili', () => {
  assert.ok(N >= 24);
  assert.equal(new Set(TROFEI_SESSIONE.map(t => t.id)).size, N);
  assert.equal(new Set(TROFEI_SESSIONE.map(t => t.name)).size, N);
  for (const t of TROFEI_SESSIONE) {
    assert.ok(/<(path|circle|rect|line)/.test(t.svg) && t.svg.includes('pathLength="1"'), t.id);
    assert.ok(!/NaN|undefined|dasharray/.test(t.svg), t.id);
    assert.ok(t.box.length === 4 && t.box.every(Number.isFinite), t.id);
  }
});
test('collectionState: senza sessioni niente di sbloccato, il primo pezzo è il prossimo', () => {
  assert.deepEqual(collectionState(0, N), { unlocked: 0, newest: null, next: 0, extra: 0 });
});
test('collectionState: ogni sessione sblocca un pezzo', () => {
  assert.deepEqual(collectionState(1, N), { unlocked: 1, newest: 0, next: 1, extra: 0 });
  assert.deepEqual(collectionState(5, N), { unlocked: 5, newest: 4, next: 5, extra: 0 });
});
test('collectionState: finita la collezione si continua a contare', () => {
  assert.deepEqual(collectionState(N + 6, N), { unlocked: N, newest: N - 1, next: null, extra: 6 });
});
