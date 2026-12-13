import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextPending, needsSwap } from '../js/ui/session.js';

const P = id => ({ exerciseId: id });
const S = () => ({ id: 'A', dumbbellPart: 'first', blocks: { warmup: [P('w1'), P('w2')], first: [P('f1'), P('f2')], second: [P('s1')], cooldown: [P('c1')] } });
const IP = (done = [], skipped = [], swapDone = false) => ({ doneIds: done, skippedIds: skipped, swapDone });

test('nextPending: nessuno fatto → il primo del riscaldamento', () => {
  assert.equal(nextPending(S(), IP()), 'w1');
});
test('nextPending: primo fatto e secondo saltato → il terzo', () => {
  assert.equal(nextPending(S(), IP(['w1'], ['w2'])), 'f1');
});
test('nextPending segue l\'ordine warmup → first → second → cooldown', () => {
  assert.equal(nextPending(S(), IP(['w1', 'w2', 'f1', 'f2'])), 's1');
  assert.equal(nextPending(S(), IP(['w1', 'w2', 'f1', 'f2', 's1'])), 'c1');
});
test('nextPending: tutto fatto o saltato → null', () => {
  assert.equal(nextPending(S(), IP(['w1', 'w2', 'f1', 'f2', 's1'], ['c1'])), null);
});
test('needsSwap: falso a metà della parte 1', () => {
  assert.equal(needsSwap(S(), IP(['w1', 'w2', 'f1'])), false);
});
test('needsSwap: vero a fine parte 1 (fatti o saltati) con la parte 2 da fare', () => {
  assert.equal(needsSwap(S(), IP(['w1', 'w2', 'f1', 'f2'])), true);
  assert.equal(needsSwap(S(), IP(['w1', 'w2', 'f1'], ['f2'])), true);
});
test('needsSwap: falso dopo swapDone, e falso se la parte 2 è vuota', () => {
  assert.equal(needsSwap(S(), IP(['w1', 'w2', 'f1', 'f2'], [], true)), false);
  const s = S(); s.blocks.second = [];
  assert.equal(needsSwap(s, IP(['w1', 'w2', 'f1', 'f2'])), false);
});
test('needsSwap: falso se la parte 2 è già tutta fatta (niente cambio inutile)', () => {
  assert.equal(needsSwap(S(), IP(['w1', 'w2', 'f1', 'f2', 's1'])), false);
});
