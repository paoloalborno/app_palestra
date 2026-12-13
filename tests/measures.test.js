import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMeasure, cleanMeasures, measureSpan } from '../js/measures.js';
import { defaultProfile } from '../js/storage.js';

const m = (at, weightKg, waistCm = null) => ({ at, weightKg, waistCm });

test('addMeasure aggiunge una misura e le tiene in ordine di data', () => {
  let p = defaultProfile();
  p = addMeasure(p, m('2026-12-21', 71));
  p = addMeasure(p, m('2026-12-14', 72, 80));
  assert.deepEqual(p.measures.map(x => x.at), ['2026-12-14', '2026-12-21']);
});
test('due misure nello stesso giorno: la seconda sostituisce la prima', () => {
  let p = addMeasure(defaultProfile(), m('2026-12-14', 72, 80));
  p = addMeasure(p, m('2026-12-14', 71.5, null));
  assert.deepEqual(p.measures, [m('2026-12-14', 71.5, null)]);
});
test('addMeasure ignora valori non validi e lascia il profilo com\'è', () => {
  const p = defaultProfile();
  assert.equal(addMeasure(p, m('2026-12-14', 500)), p);
  assert.equal(addMeasure(p, m('2026-12-14', 0)), p);
  assert.equal(addMeasure(p, m('2026-12-14', NaN)), p);
  assert.equal(addMeasure(p, m('ieri', 70)), p);
  assert.equal(addMeasure(p, m('2026-12-14', 70, 10)), p);        // vita fuori scala
  assert.equal(addMeasure(p, m('2026-12-14', 70, 90)).measures.length, 1);
});
test('cleanMeasures: scarta le voci rotte, tiene le buone, toglie i doppioni', () => {
  const out = cleanMeasures([m('2026-12-14', 70, 80), { at: 'nope', weightKg: 70, waistCm: null }, { at: '2026-12-15', weightKg: 'x', waistCm: null },
    m('2026-12-16', 500), null, 'x', m('2026-12-14', 69, null)]);
  assert.deepEqual(out, [m('2026-12-14', 69, null)]);
  assert.deepEqual(cleanMeasures(undefined), []);
});
test('measureSpan: prima e ultima misura del ciclo (28 giorni da startWeek)', () => {
  const list = [m('2026-12-01', 75), m('2026-12-14', 72), m('2026-12-28', 71.5), m('2027-01-09', 71), m('2027-01-20', 70)];
  const cycle = { startWeek: '2026-12-14' };
  assert.deepEqual(measureSpan(list, cycle), { first: m('2026-12-14', 72), last: m('2027-01-09', 71) });
  assert.deepEqual(measureSpan([m('2026-12-20', 72)], cycle), { first: m('2026-12-20', 72), last: m('2026-12-20', 72) });
  assert.equal(measureSpan([m('2026-12-01', 75)], cycle), null);
  assert.equal(measureSpan([], null), null);
});
test('measureSpan senza ciclo usa tutte le misure', () => {
  const list = [m('2026-12-01', 75), m('2027-01-20', 70)];
  assert.deepEqual(measureSpan(list, null), { first: list[0], last: list[1] });
});
