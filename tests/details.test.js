import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detailCells, setSegments, muscleLabel } from '../js/details.js';

const timedEx = { mode: 'time', perSide: false };
const repsEx = { mode: 'reps', perSide: false };
const sideEx = { mode: 'reps', perSide: true };
const row = cells => cells.map(c => c.value + '|' + c.label);

test('esercizio a ripetizioni senza carico: serie, ripetizioni, recupero', () => {
  const cells = detailCells(repsEx, { sets: 3, reps: [8, 12], restSec: 60 }, { kg: null });
  assert.deepEqual(row(cells), ['3|serie', '8–12|ripetizioni', '60 s|recupero']);
});
test('con i manubri compare il carico "per mano" tra ripetizioni e recupero', () => {
  const cells = detailCells(repsEx, { sets: 3, reps: [8, 12], restSec: 60 }, { kg: 4 });
  assert.deepEqual(row(cells), ['3|serie', '8–12|ripetizioni', '4 kg|per mano', '60 s|recupero']);
  assert.equal(detailCells(repsEx, { sets: 3, reps: [8, 12], restSec: 60 }, { kg: 2.5 })[2].value, '2,5 kg');
});
test('ripetizioni uguali: un solo numero; senza step il carico manca', () => {
  assert.equal(detailCells(repsEx, { sets: 2, reps: [10, 10], restSec: 45 }, undefined)[1].value, '10');
  assert.equal(detailCells(repsEx, { sets: 2, reps: [10, 10], restSec: 45 }, undefined).length, 3);
});
test('esercizio a tempo: durata al posto delle ripetizioni', () => {
  const cells = detailCells(timedEx, { sets: 3, seconds: 30, restSec: 20 }, { kg: null });
  assert.deepEqual(row(cells), ['3|serie', '30 s|durata', '20 s|recupero']);
});
test('esercizio unilaterale: etichetta "per lato"', () => {
  assert.equal(detailCells(sideEx, { sets: 2, reps: [6, 6], restSec: 30 }, {})[1].label, 'ripetizioni per lato');
  assert.equal(detailCells({ mode: 'time', perSide: true }, { sets: 2, seconds: 20, restSec: 30 }, {})[1].label, 'durata per lato');
});
test('setSegments: fatte, corrente (solo se in corso), da fare', () => {
  assert.deepEqual(setSegments(3, 1, true), ['done', 'current', 'todo']);
  assert.deepEqual(setSegments(3, 0, false), ['todo', 'todo', 'todo']);
  assert.deepEqual(setSegments(3, 3, false), ['done', 'done', 'done']);
  assert.deepEqual(setSegments(3, 3, true), ['done', 'done', 'done']);
});
test('setSegments: valori fuori scala restano limitati', () => {
  assert.deepEqual(setSegments(2, 5, true), ['done', 'done']);
  assert.deepEqual(setSegments(2, -1, true), ['current', 'todo']);
  assert.deepEqual(setSegments(0, 0, true), []);
});
test('muscleLabel: nomi italiani per tutti i muscoli dei dati; sconosciuto → null', async () => {
  const { EXERCISES } = await import('../js/data/exercises.js');
  for (const id of new Set(EXERCISES.flatMap(e => e.muscles))) assert.ok(muscleLabel(id), 'manca il nome di ' + id);
  assert.equal(muscleLabel('glutes'), 'Glutei');
  assert.equal(muscleLabel('xyz'), null);
});
