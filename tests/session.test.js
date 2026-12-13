import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextPending, needsSwap, attributionDate, isCompleteEnough } from '../js/ui/session.js';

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

// ----- revisione finale
test('attributionDate: una sessione iniziata domenica 23:15 e finita lunedì 00:20 conta per la domenica', () => {
  const start = new Date(2026, 11, 13, 23, 15);
  const d = attributionDate({ startedAt: start.toISOString() }, new Date(2026, 11, 14, 0, 20));
  assert.equal(d.getTime(), start.getTime());
});
test('attributionDate: sessione "dimenticata" da più di 12 ore, data non valida o nel futuro → ora attuale', () => {
  const now = new Date(2026, 11, 16, 10, 0);
  assert.equal(attributionDate({ startedAt: new Date(2026, 11, 13, 23, 15).toISOString() }, now), now);
  assert.equal(attributionDate({ startedAt: 'boh' }, now), now);
  assert.equal(attributionDate({ startedAt: new Date(2026, 11, 17, 10, 0).toISOString() }, now), now);
});
test('isCompleteEnough: tutto saltato → no; almeno metà degli esercizi delle due parti principali → sì', () => {
  const s = S();   // parte 1: f1 f2, parte 2: s1 → 3 principali, serve ceil(3/2) = 2
  assert.equal(isCompleteEnough(s, IP([], ['w1', 'w2', 'f1', 'f2', 's1', 'c1'])), false);
  assert.equal(isCompleteEnough(s, IP(['w1', 'w2', 'c1'], ['f1', 'f2', 's1'])), false);
  assert.equal(isCompleteEnough(s, IP(['f1'], ['f2', 's1'])), false);
  assert.equal(isCompleteEnough(s, IP(['f1', 'f2'], ['s1'])), true);
  assert.equal(isCompleteEnough(s, IP(['f1', 's1'], ['f2'])), true);
});
test('isCompleteEnough: senza esercizi principali conta sempre come completa', () => {
  const s = S(); s.blocks.first = []; s.blocks.second = [];
  assert.equal(isCompleteEnough(s, IP([], ['w1'])), true);
});
