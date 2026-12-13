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
const SET = ['half', 'last3', 'last3', 'last3', 'setEnd'];
const REST = ['restStart', 'last3', 'last3', 'last3', 'restEnd'];
const EXPECTED_3 = ['workStart', ...SET, ...REST, ...SET, ...REST, ...SET, 'done'];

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
  assert.deepEqual(types(pl.tick()), ['workStart', 'half', 'last3', 'last3']);   // via, metà serie (15 s), last3 a 27 s e 28 s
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
  assert.deepEqual(pl.tick().map(e => e.type + ':' + (e.phase || '')), ['workStart:', 'repPhase:down']);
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
  assert.deepEqual(evs, ['workStart', ...L3, 'switchSide', 'workStart', ...L3, 'setEnd', 'restStart', ...L3, 'restEnd', ...L3, 'switchSide', 'workStart', ...L3, 'setEnd', 'done']);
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
  assert.deepEqual(types(pl.tick()), ['workStart', 'half', 'last3', 'last3', 'last3', 'setEnd', 'done']);
});
test('manuale: la serie finisce solo con markSetDone', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps({ sets: 2 }), { now: c.now, guided: false });
  pl.start(); c.t = 600000;
  assert.deepEqual(types(pl.tick()), ['workStart']);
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
  c.t = 65000; assert.deepEqual(types(pl.tick()), ['last3', 'last3', 'last3', 'restEnd']);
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

test('workStart: uno solo al primo tick dopo start(), anche in modo manuale', () => {
  const c = clock(); const pl = createPlayer(PRESS, reps(), { now: c.now, guided: false });
  pl.start(); c.t = 10;
  assert.deepEqual(pl.tick(), [{ type: 'workStart', set: 1 }]);
  assert.deepEqual(pl.tick(), []);
});
test('dopo un recupero non c\'è workStart: basta restEnd', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed({ sets: 2 }), { now: c.now, guided: true });
  pl.start(); c.t = 1000; pl.tick();
  c.t = 51000;
  assert.equal(types(pl.tick()).filter(t => t === 'workStart').length, 0);
  assert.equal(pl.state().set, 2);
});
test('half: a metà di una serie a tempo da 40 s, mai in una da 20 s', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed({ sets: 1, seconds: 40 }), { now: c.now, guided: true });
  pl.start(); c.t = 19999; assert.equal(pl.tick().filter(e => e.type === 'half').length, 0);
  c.t = 20000; assert.deepEqual(pl.tick().filter(e => e.type === 'half'), [{ type: 'half', set: 1 }]);
  const c2 = clock(); const p2 = createPlayer(PLANK, timed({ sets: 1, seconds: 20 }), { now: c2.now, guided: true });
  p2.start(); c2.t = 25000; assert.equal(p2.tick().filter(e => e.type === 'half').length, 0);
});
test('last3 in lavoro porta phase work e n = 3, 2, 1', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed({ sets: 1 }), { now: c.now, guided: true });
  pl.start(); c.t = 40000;
  assert.deepEqual(pl.tick().filter(e => e.type === 'last3'), [
    { type: 'last3', set: 1, phase: 'work', n: 3 }, { type: 'last3', set: 1, phase: 'work', n: 2 }, { type: 'last3', set: 1, phase: 'work', n: 1 }]);
});
test('recupero da 20 s: last3 con phase rest ai 3, 2, 1 s finali', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 30000; pl.tick();
  c.t = 46999; assert.equal(pl.tick().filter(e => e.type === 'last3').length, 0);
  c.t = 47000; assert.deepEqual(pl.tick(), [{ type: 'last3', set: 1, phase: 'rest', n: 3 }]);
  c.t = 49000; assert.deepEqual(pl.tick().map(e => e.n), [2, 1]);
});
test('recupero sotto i 3 s: nessun last3', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed({ restSec: 2 }), { now: c.now, guided: true });
  pl.start(); c.t = 30000; pl.tick(); c.t = 33000;
  assert.equal(types(pl.tick()).filter(t => t === 'last3').length, 0);
});
test('addRest sposta il conto alla rovescia del recupero e lo rifà dopo', () => {
  const c = clock(); const pl = createPlayer(PLANK, timed(), { now: c.now, guided: true });
  pl.start(); c.t = 30000; pl.tick();
  c.t = 47500; assert.equal(pl.tick().length, 1);          // n = 3 già suonato
  pl.addRest(15000);                                       // il recupero ora finisce a 65 s
  c.t = 50000; assert.deepEqual(pl.tick(), []);
  c.t = 62000; assert.deepEqual(pl.tick().map(e => e.n), [3]);
  c.t = 65000; assert.deepEqual(types(pl.tick()), ['last3', 'last3', 'restEnd']);
});
