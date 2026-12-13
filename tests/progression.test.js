import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextStep, prevStep, suggestion, stepFor, applyStep } from '../js/progression.js';
import { EXERCISES } from '../js/data/exercises.js';

const get = id => EXERCISES.find(e => e.id === id);
const push = get('piegamenti');          // 3 varianti, nessun manubrio
const curl = get('curl-bicipiti');       // manubri
const plank = get('plank');              // a tempo
const P = (over = {}) => ({ exerciseId: 'x', sets: 3, reps: [8, 12], restSec: 60, startKg: null, ...over });

test('prima leva: più ripetizioni fino al massimo', () => {
  assert.deepEqual(nextStep(push, P(), { reps: 10, tempo: 0, variant: 0, kg: null }), { reps: 11, tempo: 0, variant: 0, kg: null });
});
test('al massimo di ripetizioni sale il tempo sotto tensione e le ripetizioni ripartono dal minimo', () => {
  assert.deepEqual(nextStep(push, P(), { reps: 12, tempo: 0, variant: 0, kg: null }), { reps: 8, tempo: 1, variant: 0, kg: null });
});
test('a tempo 2 sale la variante e il tempo torna normale', () => {
  assert.deepEqual(nextStep(push, P(), { reps: 12, tempo: 2, variant: 0, kg: null }), { reps: 8, tempo: 0, variant: 1, kg: null });
});
test("all'ultima variante senza manubri non c'è altro: null", () => {
  assert.equal(nextStep(push, P(), { reps: 12, tempo: 2, variant: 2, kg: null }), null);
});
test('con i manubri, dopo il tempo massimo sale 1 kg; a 8 kg si ferma', () => {
  assert.deepEqual(nextStep(curl, P({ startKg: 3 }), { reps: 12, tempo: 2, variant: 0, kg: 3 }), { reps: 8, tempo: 0, variant: 0, kg: 4 });
  assert.equal(nextStep(curl, P({ startKg: 3 }), { reps: 12, tempo: 2, variant: 0, kg: 8 }), null);
});
test('un esercizio a tempo sale solo di variante, mai di ripetizioni', () => {
  assert.equal(nextStep(plank, { exerciseId: 'plank', sets: 3, seconds: 30, restSec: 30, startKg: null }, { reps: 0, tempo: 0, variant: 0, kg: null }), null);
});
test('prevStep è l\'inverso di nextStep a ogni livello della scala', () => {
  const cases = [
    [push, P(), { reps: 10, tempo: 0, variant: 0, kg: null }],
    [push, P(), { reps: 12, tempo: 0, variant: 0, kg: null }],
    [push, P(), { reps: 12, tempo: 2, variant: 0, kg: null }],
    [curl, P({ startKg: 3 }), { reps: 12, tempo: 2, variant: 0, kg: 3 }],
  ];
  for (const [ex, p, x] of cases) assert.deepEqual(prevStep(ex, p, nextStep(ex, p, x)), x);
});
test('prevStep al punto di partenza è null', () => {
  assert.equal(prevStep(push, P(), { reps: 8, tempo: 0, variant: 0, kg: null }), null);
});
test('stepFor: partenza dal minimo di ripetizioni, kg e variante salvati, altrimenti i valori della scheda', () => {
  const prof = { steps: {}, variants: {}, loads: {} };
  assert.deepEqual(stepFor(prof, curl, P({ startKg: 3 })), { reps: 8, tempo: 0, variant: 0, kg: 3 });
  const saved = { steps: { 'curl-bicipiti': { reps: 11, tempo: 1 } }, variants: { 'curl-bicipiti': 0 }, loads: { 'curl-bicipiti': 5 } };
  assert.deepEqual(stepFor(saved, curl, P({ startKg: 3 })), { reps: 11, tempo: 1, variant: 0, kg: 5 });
});
test('stepFor: esercizio a tempo e senza manubri → reps 0 e kg null', () => {
  const s = stepFor({ steps: {}, variants: {}, loads: {} }, plank, { exerciseId: 'plank', sets: 3, seconds: 30, restSec: 30, startKg: null });
  assert.deepEqual(s, { reps: 0, tempo: 0, variant: 0, kg: null });
});
test('applyStep salva ripetizioni, tempo, variante e kg senza toccare il profilo di partenza', () => {
  const prof = { steps: {}, variants: {}, loads: {} };
  const out = applyStep(prof, 'curl-bicipiti', { reps: 9, tempo: 1, variant: 0, kg: 4 });
  assert.deepEqual(out.steps['curl-bicipiti'], { reps: 9, tempo: 1 });
  assert.equal(out.variants['curl-bicipiti'], 0);
  assert.equal(out.loads['curl-bicipiti'], 4);
  assert.deepEqual(prof, { steps: {}, variants: {}, loads: {} });
});
test('applyStep con kg null non crea un carico', () => {
  const out = applyStep({ steps: {}, variants: {}, loads: {} }, 'piegamenti', { reps: 8, tempo: 0, variant: 1, kg: null });
  assert.equal('piegamenti' in out.loads, false);
  assert.equal(out.variants.piegamenti, 1);
});
test('due "facile" di fila: sali', () => {
  const s = suggestion(['ok', 'easy', 'easy'], push, P(), { reps: 10, tempo: 0, variant: 0, kg: null });
  assert.equal(s.kind, 'up');
  assert.equal(s.to.reps, 11);
});
test('"troppo duro" come ultimo: scendi', () => {
  const s = suggestion(['easy', 'hard'], push, P(), { reps: 10, tempo: 0, variant: 0, kg: null });
  assert.equal(s.kind, 'down');
  assert.equal(s.to.reps, 9);
});
test('un solo "facile": resta', () => {
  assert.equal(suggestion(['easy'], push, P(), { reps: 10, tempo: 0, variant: 0, kg: null }).kind, 'stay');
});
test('"hard" quando non si può scendere: resta', () => {
  assert.equal(suggestion(['hard'], push, P(), { reps: 8, tempo: 0, variant: 0, kg: null }).kind, 'stay');
});
test('due "facile" in cima alla scala: resta', () => {
  assert.equal(suggestion(['easy', 'easy'], push, P(), { reps: 12, tempo: 2, variant: 2, kg: null }).kind, 'stay');
});
