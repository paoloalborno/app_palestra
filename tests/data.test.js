import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateExercise, validatePrescription, validatePlan, estimateMinutes, partMinutes, SWAP_MIN } from '../js/data/schema.js';
import { EXERCISES } from '../js/data/exercises.js';
import { PLANS } from '../js/data/plans.js';
import { makePose } from '../js/figure/skeleton.js';

const squatFigure = () => ({
  view: 'side', highlight: ['quads'], props: [],
  poses: [
    makePose({ root: [100, 61], ground: 'feet' }),
    makePose({ root: [100, 70], torso: 35, leg: { hip: 95, knee: 105, ankle: 10 }, ground: 'feet' }),
  ],
});
const goodEx = (over = {}) => ({
  id: 'squat-prova', name: 'Squat prova', group: 'main', mode: 'reps', perSide: false, tags: ['dumbbell'],
  muscles: ['quads'], cues: ['uno', 'due', 'tre'], mistakes: ['errore'], easier: null, harder: null,
  tempo: [3, 1, 1], figure: squatFigure(), ...over,
});
const byId = { 'squat-prova': goodEx() };
const presc = (over = {}) => ({ exerciseId: 'squat-prova', sets: 3, reps: [10, 10], restSec: 60, startKg: 3, ...over });
const emptyBlocks = () => ({ warmup: [], first: [], second: [], cooldown: [] });

test('validateExercise accetta un esercizio valido', () => {
  assert.deepEqual(validateExercise(goodEx()), []);
});
test('validateExercise rifiuta 2 cue invece di 3', () => {
  assert.ok(validateExercise(goodEx({ cues: ['a', 'b'] })).length > 0);
});
test('validateExercise rifiuta zero errori comuni', () => {
  assert.ok(validateExercise(goodEx({ mistakes: [] })).length > 0);
});
test('validateExercise rifiuta una sola posa', () => {
  const f = squatFigure(); f.poses = [f.poses[0]];
  assert.ok(validateExercise(goodEx({ figure: f })).length > 0);
});
test('validateExercise rifiuta un giunto sotto il suolo', () => {
  const f = squatFigure(); f.poses[0] = makePose({ root: [100, 71] });
  assert.ok(validateExercise(goodEx({ figure: f })).length > 0);
});
test('validateExercise controlla anche le pose delle varianti', () => {
  const bad = squatFigure(); bad.poses[0] = makePose({ root: [100, 71] });
  assert.ok(validateExercise(goodEx({ variants: [{ id: 'v', name: 'V', figure: bad }] })).length > 0);
});

test('validatePrescription: reps senza seconds; seconds solo per mode time', () => {
  assert.deepEqual(validatePrescription(presc(), goodEx()), []);
  assert.ok(validatePrescription(presc({ seconds: 30 }), goodEx()).length > 0);
  assert.ok(validatePrescription(presc({ reps: undefined }), goodEx()).length > 0);
});
test('validatePrescription: startKg solo con esercizi con manubri, e obbligatorio con tag dumbbell', () => {
  assert.ok(validatePrescription(presc({ startKg: 3 }), goodEx({ tags: [] })).length > 0);
  assert.ok(validatePrescription(presc({ startKg: null }), goodEx({ tags: ['dumbbell'] })).length > 0);
  assert.deepEqual(validatePrescription(presc({ startKg: null }), goodEx({ tags: ['dumbbell-optional'] })), []);
});

test('partMinutes: 3 serie da 10 rip a [3,1,1] con recupero 60 s = 6 minuti', () => {
  assert.equal(partMinutes([presc()], byId), 6);
});
test('estimateMinutes include il cambio manubri', () => {
  const session = { id: 'A', title: 't', dumbbellPart: 'first', blocks: { ...emptyBlocks(), first: [presc()] } };
  assert.equal(SWAP_MIN, 2);
  assert.equal(estimateMinutes(session, byId), 8);
});
test('partMinutes: a tempo e perSide raddoppia il lavoro', () => {
  const ex = goodEx({ id: 'plank-prova', mode: 'time', perSide: true, tags: [] });
  const p = { exerciseId: 'plank-prova', sets: 2, seconds: 30, restSec: 30, startKg: null };
  // 2 * (30*2 + 30) + 15 = 195 s = 3.25 → 3
  assert.equal(partMinutes([p], { 'plank-prova': ex }), 3);
});

test('validatePlan: rifiuta startKg nel riscaldamento e nella parte senza manubri', () => {
  const mk = blocks => ({ id: 'p', profile: 'TOPINO', sessions: [
    { id: 'A', title: 'A', dumbbellPart: 'first', blocks: { ...emptyBlocks(), ...blocks } },
    { id: 'B', title: 'B', dumbbellPart: 'first', blocks: emptyBlocks() }] });
  assert.deepEqual(validatePlan(mk({ first: [presc()] }), byId), []);
  assert.ok(validatePlan(mk({ warmup: [presc()] }), byId).length > 0);
  assert.ok(validatePlan(mk({ second: [presc()] }), byId).length > 0);
  assert.ok(validatePlan(mk({ first: [presc({ exerciseId: 'non-esiste' })] }), byId).length > 0);
});

test('catalogo: id unici e tutti validi', () => {
  const ids = EXERCISES.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, 'id duplicati');
  for (const e of EXERCISES) assert.deepEqual(validateExercise(e), [], e.id);
});
test('schede: tutte valide', () => {
  const map = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
  for (const plan of Object.values(PLANS)) assert.deepEqual(validatePlan(plan, map), [], plan.id);
});

// ---- Task 5: catalogo, riscaldamento / core / defaticamento ----
const GRUPPO_1 = {
  warmup: ['gatto-cammello', 'cerchi-spalle', 'libro-aperto', 'angeli-pavimento', 'marcia-sul-posto', 'cerchi-anca', 'attivazione-glutei'],
  core: ['chin-tuck', 'plank', 'dead-bug', 'crunch-lento', 'plank-laterale', 'alzate-gambe', 'bicycle-crunch', 'russian-twist'],
  cooldown: ['stretch-petto', 'stretch-collo', 'posizione-bambino', 'stretch-quadricipiti', 'stretch-glutei', 'stretch-schiena'],
};
test('catalogo 1: i 21 esercizi esistono con il gruppo giusto', () => {
  for (const [group, ids] of Object.entries(GRUPPO_1)) {
    for (const id of ids) {
      const e = EXERCISES.find(x => x.id === id);
      assert.ok(e, 'manca ' + id);
      assert.equal(e.group, group, id);
    }
  }
});
test('catalogo 1: chin-tuck è sicuro per il collo e senza manubri', () => {
  const e = EXERCISES.find(x => x.id === 'chin-tuck');
  assert.ok(e.tags.includes('neck-safe'));
  assert.ok(!e.tags.includes('dumbbell') && !e.tags.includes('dumbbell-optional'));
  assert.ok(e.cues.join(' ').toLowerCase().includes('non forzare'));
});
test('catalogo 1: gli esercizi unilaterali sono perSide', () => {
  for (const id of ['plank-laterale', 'libro-aperto', 'stretch-quadricipiti', 'stretch-glutei', 'stretch-collo']) {
    assert.equal(EXERCISES.find(x => x.id === id).perSide, true, id);
  }
});
test('catalogo 1: nessun esercizio con il tag jump e gli stretch/plank sono a tempo', () => {
  assert.ok(EXERCISES.every(e => !e.tags.includes('jump')));
  for (const id of ['plank', 'plank-laterale', 'stretch-petto', 'stretch-collo', 'posizione-bambino', 'stretch-quadricipiti', 'stretch-glutei', 'stretch-schiena', 'marcia-sul-posto', 'cerchi-anca', 'cerchi-spalle']) {
    assert.equal(EXERCISES.find(x => x.id === id).mode, 'time', id);
  }
});

// ---- Task 6: catalogo, esercizi principali ----
const MAIN = ['floor-press', 'piegamenti', 'alzate-laterali', 'shoulder-press-seduto', 'tricipiti-sopra-testa', 'dip-sedia', 'rematore-un-braccio', 'ytw-prono',
  'alzate-posteriori', 'curl-bicipiti', 'curl-martello', 'squat-goblet', 'squat-corpo-libero', 'stacco-rumeno', 'ponte-glutei', 'affondo-indietro', 'donkey-kick',
  'fire-hydrant', 'marcia-veloce', 'mountain-climber', 'squat-raggiungimento', 'squat-sumo', 'rematore-due-manubri', 'kickback-tricipiti', 'affondo-bulgaro'];
const get = id => EXERCISES.find(x => x.id === id);
test('catalogo 2: i 25 esercizi principali esistono con gruppo main', () => {
  assert.equal(MAIN.length, 25);
  for (const id of MAIN) { assert.ok(get(id), 'manca ' + id); assert.equal(get(id).group, 'main', id); }
});
test('catalogo 2: piegamenti ha le tre varianti in ordine di difficoltà', () => {
  assert.deepEqual(get('piegamenti').variants.map(v => v.id), ['inclinati-sedia', 'ginocchia', 'standard']);
});
test('catalogo 2: dip-sedia e affondo-bulgaro dicono "sedia contro il muro" e hanno il tag chair', () => {
  for (const id of ['dip-sedia', 'affondo-bulgaro']) {
    assert.ok(get(id).cues.join(' ').includes('muro'), id);
    assert.ok(get(id).tags.includes('chair'), id);
  }
});
test('catalogo 2: nessun esercizio ha il tag jump', () => {
  assert.ok(EXERCISES.every(e => !e.tags.includes('jump')));
});
test('catalogo 2: tag manubri coerenti', () => {
  for (const id of ['floor-press', 'alzate-laterali', 'shoulder-press-seduto', 'tricipiti-sopra-testa', 'rematore-un-braccio', 'ytw-prono', 'alzate-posteriori', 'curl-bicipiti',
    'curl-martello', 'squat-goblet', 'stacco-rumeno', 'squat-sumo', 'rematore-due-manubri', 'kickback-tricipiti']) assert.ok(get(id).tags.includes('dumbbell'), id);
  for (const id of ['ponte-glutei', 'affondo-indietro']) assert.ok(get(id).tags.includes('dumbbell-optional'), id);
  for (const id of ['squat-corpo-libero', 'piegamenti', 'dip-sedia', 'donkey-kick', 'fire-hydrant', 'mountain-climber']) {
    assert.ok(!get(id).tags.includes('dumbbell') && !get(id).tags.includes('dumbbell-optional'), id);
  }
});
test('catalogo 2: perSide e mode', () => {
  for (const id of ['rematore-un-braccio', 'affondo-indietro', 'affondo-bulgaro', 'donkey-kick', 'fire-hydrant']) assert.equal(get(id).perSide, true, id);
  for (const id of ['marcia-veloce', 'mountain-climber', 'squat-raggiungimento']) assert.equal(get(id).mode, 'time', id);
});
