import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer } from '../js/player.js';
import { EXERCISES } from '../js/data/exercises.js';

const get = id => EXERCISES.find(e => e.id === id);
const PLANK = get('plank'), PRESS = get('floor-press'), SIDE = get('plank-laterale');
const timed = (over = {}) => ({ exerciseId: 'plank', sets: 3, seconds: 30, restSec: 20, startKg: null, ...over });
const reps = (over = {}) => ({ exerciseId: 'floor-press', sets: 2, reps: [10, 10], restSec: 60, startKg: 3, ...over });
function clock() { const c = { t: 0, now: () => c.t }; return c; }

test('progress: a tempo, 3 serie da 30 s e 2 recuperi da 20 s = 130 s totali, prima di partire', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  assert.deepEqual(pl.progress(), { totalMs: 130000, remainingMs: 130000 });
});
test('progress: scende col tempo e arriva a 0 alla fine', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start();
  c.t = 10000; pl.tick();
  assert.equal(pl.progress().remainingMs, 120000);
  c.t = 45000; pl.tick();                       // 30 s di serie + 15 s di recupero
  assert.equal(pl.progress().remainingMs, 85000);
  c.t = 200000; pl.tick();
  assert.equal(pl.progress().remainingMs, 0);
  assert.equal(pl.progress().totalMs, 130000);
});
test('progress: la pausa congela il tempo rimasto', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 10000; pl.pause(); c.t = 60000;
  assert.equal(pl.progress().remainingMs, 120000);
});
test('progress: +15 s di recupero allunga il tempo rimasto (e il totale)', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 31000; pl.tick();          // in recupero
  const before = pl.progress();
  pl.addRest(15000);
  const after = pl.progress();
  assert.equal(after.remainingMs, before.remainingMs + 15000);
  assert.equal(after.totalMs, before.totalMs + 15000);
});
test('progress: unilaterale conta due lati e il cambio lato (3 s)', () => {
  const c = clock(); const pl = createPlayer(SIDE, timed({ exerciseId: 'plank-laterale', sets: 2, seconds: 20, restSec: 10 }), { now: c.now, guided: true });
  // per serie: 20 + 3 + 20 = 43 s; 2 serie + 1 recupero da 10 s
  assert.equal(pl.progress().totalMs, 96000);
});
test('progress: ripetizioni guidate = ripetizioni × ritmo; manuale → null', () => {
  const c = clock();
  const g = createPlayer(PRESS, reps(), { now: c.now, guided: true });
  assert.equal(g.progress().totalMs, 2 * 50000 + 60000);      // 10 rip × 5 s, 2 serie, 1 recupero
  const m = createPlayer(PRESS, reps(), { now: c.now, guided: false });
  assert.equal(m.progress(), null);
});
