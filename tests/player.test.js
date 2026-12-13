import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer } from '../js/player.js';
import { EXERCISES } from '../js/data/exercises.js';

const get = id => EXERCISES.find(e => e.id === id);
const PLANK = get('plank');                       // a tempo
const PRESS = get('floor-press');                 // ripetizioni, tempo [3,1,1]
const SIDE = get('plank-laterale');               // a tempo, perSide
const timed = (over = {}) => ({ exerciseId: 'plank', sets: 3, seconds: 30, restSec: 20, startKg: null, ...over });
const reps = (over = {}) => ({ exerciseId: 'floor-press', sets: 1, reps: [10, 10], restSec: 60, startKg: 3, ...over });
function clock() { const c = { t: 0, now: () => c.t }; return c; }
const types = evs => evs.map(e => e.type);
/** Avanza di 1 s alla volta fino a end e raccoglie gli eventi. */
function run(pl, c, endSec, stepMs = 1000) {
  const out = [];
  while (c.t < endSec * 1000) { c.t += stepMs; out.push(...pl.tick()); }
  return out;
}
const SET = ['last3', 'last3', 'last3', 'setEnd'];
const EXPECTED_3 = [...SET, 'restStart', 'restEnd', ...SET, 'restStart', 'restEnd', ...SET, 'done'];

test('3 serie a tempo da 30 s con recupero 20 s: sequenza di eventi attesa', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start();
  assert.deepEqual(types(run(pl, c, 140)), EXPECTED_3);
  assert.equal(pl.state().phase, 'done');
});
test('un salto di 200 s con un solo tick dà gli stessi eventi, senza duplicati', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 200000;
  assert.deepEqual(types(pl.tick()), EXPECTED_3);
  assert.deepEqual(pl.tick(), []);
});
test('due tick con lo stesso orario: il secondo è vuoto', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 28000;
  assert.equal(pl.tick().length, 2);        // last3 a 27 s e 28 s
  assert.deepEqual(pl.tick(), []);
});
test('guidato: 10 ripetizioni a [3,1,1] = 10 eventi rep e setEnd esattamente al 50° secondo', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps(), { now: c.now, guided: true });
  pl.start(); c.t = 49999;
  const before = pl.tick();
  assert.equal(before.filter(e => e.type === 'rep').length, 9);
  assert.ok(!types(before).includes('setEnd'));
  c.t = 50000;
  const after = pl.tick();
  assert.deepEqual(types(after), ['rep', 'setEnd', 'done']);
  assert.equal(after[0].rep, 10);
});
test('guidato: fasi della ripetizione down, hold, up', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps(), { now: c.now, guided: true });
  pl.start();
  assert.deepEqual(pl.tick().map(e => e.type + ':' + (e.phase || '')), ['repPhase:down']);
  c.t = 3000; assert.equal(pl.state().repPhase, 'hold');
  c.t = 4000; assert.equal(pl.state().repPhase, 'up');
  c.t = 5000; assert.equal(pl.state().rep, 2);
});
test('pause per 60 s non cambia il tempo rimasto', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 10000;
  const before = pl.state().remainingMs;
  pl.pause(); c.t = 70000; assert.deepEqual(pl.tick(), []);
  pl.resume();
  assert.equal(pl.state().remainingMs, before);
  c.t = 71000; pl.tick();
  assert.equal(pl.state().remainingMs, before - 1000);
});
test('perSide: switchSide tra L e R e recupero solo dopo R', () => {
  const c = clock(); const pl = createPlayer(SIDE, { exerciseId: 'plank-laterale', sets: 2, seconds: 10, restSec: 5, startKg: null }, { now: c.now, guided: true });
  pl.start();
  assert.equal(pl.state().side, 'L');
  const evs = types(run(pl, c, 60));
  const L3 = ['last3', 'last3', 'last3'];
  assert.deepEqual(evs, [...L3, 'switchSide', ...L3, 'setEnd', 'restStart', 'restEnd', ...L3, 'switchSide', ...L3, 'setEnd', 'done']);
});
test('skip durante il recupero emette restEnd e parte la serie successiva', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 31000; pl.tick();
  assert.equal(pl.state().phase, 'rest');
  pl.skip();
  assert.deepEqual(types(pl.tick()), ['restEnd']);
  assert.equal(pl.state().phase, 'work');
  assert.equal(pl.state().set, 2);
});
test('nessun recupero dopo l\'ultima serie', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed({ sets: 1 }), { now: c.now, guided: true });
  pl.start(); c.t = 40000;
  assert.deepEqual(types(pl.tick()), ['last3', 'last3', 'last3', 'setEnd', 'done']);
});
test('manuale: la serie finisce solo con markSetDone', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps({ sets: 2 }), { now: c.now, guided: false });
  pl.start(); c.t = 600000;
  assert.deepEqual(pl.tick(), []);
  pl.markSetDone();
  assert.deepEqual(types(pl.tick()), ['setEnd', 'restStart']);
  assert.equal(pl.state().phase, 'rest');
});
test('step.tempo = 1 usa la discesa lenta [4,1,1]', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps(), { now: c.now, guided: true, step: { reps: 10, tempo: 1, variant: 0, kg: 3 } });
  pl.start(); c.t = 59999;
  assert.equal(pl.tick().filter(e => e.type === 'rep').length, 9);
  c.t = 60000;
  assert.ok(types(pl.tick()).includes('setEnd'));
});
test('step.reps cambia il numero di ripetizioni guidate (8 invece di 10)', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps({ reps: [8, 12] }), { now: c.now, guided: true, step: { reps: 8, tempo: 0, variant: 0, kg: 3 } });
  pl.start(); c.t = 40000;
  const evs = pl.tick();
  assert.equal(evs.filter(e => e.type === 'rep').length, 8);
  assert.ok(types(evs).includes('setEnd'));
});
test('addRest allunga il recupero in corso di 15 s', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 31000; pl.tick();                     // recupero da 20 s iniziato a 30 s
  pl.addRest(15000);
  c.t = 52000; assert.deepEqual(pl.tick(), []);           // senza +15 sarebbe già finito a 50 s
  c.t = 65000; assert.deepEqual(types(pl.tick()), ['restEnd']);
});
test('addRest fuori dal recupero non fa nulla', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); pl.addRest(15000);
  assert.equal(pl.state().remainingMs, 30000);
});
test('prima di start() lo stato è ready e tick non emette nulla', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  assert.equal(pl.state().phase, 'ready');
  c.t = 5000; assert.deepEqual(pl.tick(), []);
});
