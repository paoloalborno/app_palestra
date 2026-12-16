import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateExercise, validatePrescription, validatePlan, estimateMinutes, partMinutes, SWAP_MIN } from '../js/data/schema.js';
import { EXERCISES } from '../js/data/exercises.js';
import { PLANS } from '../js/data/plans.js';
import { makePose } from '../js/figure/skeleton.js';
import { REQUIRED, OPTIONAL, SAFETY, CYCLE1_NOTE } from '../js/data/tools.js';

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
  for (const id of ['floor-press', 'alzate-laterali', 'shoulder-press-seduto', 'tricipiti-sopra-testa', 'rematore-un-braccio', 'alzate-posteriori', 'curl-bicipiti',
    'curl-martello', 'squat-goblet', 'stacco-rumeno', 'squat-sumo', 'rematore-due-manubri', 'kickback-tricipiti']) assert.ok(get(id).tags.includes('dumbbell'), id);
  for (const id of ['ponte-glutei', 'affondo-indietro', 'ytw-prono']) assert.ok(get(id).tags.includes('dumbbell-optional'), id);
  for (const id of ['squat-corpo-libero', 'piegamenti', 'dip-sedia', 'donkey-kick', 'fire-hydrant', 'mountain-climber']) {
    assert.ok(!get(id).tags.includes('dumbbell') && !get(id).tags.includes('dumbbell-optional'), id);
  }
});
test('catalogo 2: perSide e mode', () => {
  for (const id of ['rematore-un-braccio', 'affondo-indietro', 'affondo-bulgaro', 'donkey-kick', 'fire-hydrant']) assert.equal(get(id).perSide, true, id);
  for (const id of ['marcia-veloce', 'mountain-climber', 'squat-raggiungimento']) assert.equal(get(id).mode, 'time', id);
});

// ---- Task 7: le due schede del ciclo 1 (una sola coppia di manubri) ----
const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
const ids = (plan, letter, block) => PLANS[plan].sessions.find(s => s.id === letter).blocks[block].map(p => p.exerciseId);
const sess = (plan, letter) => PLANS[plan].sessions.find(s => s.id === letter);
const EXPECTED = {
  TOPINO: {
    A: { dumbbellPart: 'first',
      warmup: ['gatto-cammello', 'cerchi-spalle', 'libro-aperto', 'angeli-pavimento'],
      first: ['floor-press', 'alzate-laterali', 'shoulder-press-seduto', 'tricipiti-sopra-testa'],
      second: ['piegamenti', 'dip-sedia', 'chin-tuck', 'plank', 'dead-bug'],
      cooldown: ['stretch-petto', 'stretch-collo', 'posizione-bambino'] },
    B: { dumbbellPart: 'second',
      warmup: ['gatto-cammello', 'cerchi-spalle', 'libro-aperto', 'angeli-pavimento'],
      first: ['ponte-glutei', 'squat-corpo-libero', 'crunch-lento', 'plank-laterale', 'alzate-gambe'],
      second: ['rematore-un-braccio', 'ytw-prono', 'alzate-posteriori', 'curl-bicipiti', 'curl-martello'],
      cooldown: ['stretch-quadricipiti', 'stretch-glutei', 'stretch-schiena'] },
  },
  ROSPOLA: {
    A: { dumbbellPart: 'second',
      warmup: ['gatto-cammello', 'cerchi-spalle', 'libro-aperto', 'angeli-pavimento'],
      first: ['dead-bug', 'plank', 'hollow-hold', 'plank-laterale', 'cento', 'alzate-gambe', 'bird-dog', 'superman'],
      second: ['rematore-due-manubri', 'piegamenti', 'shoulder-press-seduto', 'alzate-laterali', 'alzate-posteriori', 'ytw-prono', 'curl-bicipiti', 'kickback-tricipiti'],
      cooldown: ['stretch-petto', 'stretch-schiena', 'posizione-bambino'] },
    B: { dumbbellPart: 'first',
      warmup: ['marcia-sul-posto', 'cerchi-anca', 'attivazione-glutei'],
      first: ['squat-sumo', 'stacco-rumeno', 'ponte-glutei', 'affondo-indietro'],
      second: ['ponte-una-gamba', 'abduzione-fianco', 'donkey-kick', 'fire-hydrant', 'abduzione-in-piedi'],
      cooldown: ['stretch-quadricipiti', 'stretch-glutei', 'posizione-bambino'] },
  },
};
test('schede: validatePlan senza errori', () => {
  assert.deepEqual(Object.keys(PLANS).sort(), ['ROSPOLA', 'TOPINO']);
  for (const plan of Object.values(PLANS)) { assert.equal(plan.id, 'ciclo-1'); assert.deepEqual(validatePlan(plan, BY_ID), [], plan.profile); }
});
test('schede: gli esercizi di ogni blocco coincidono con la spec', () => {
  for (const [profile, letters] of Object.entries(EXPECTED)) for (const [letter, exp] of Object.entries(letters)) {
    assert.equal(sess(profile, letter).dumbbellPart, exp.dumbbellPart, profile + letter);
    for (const b of ['warmup', 'first', 'second', 'cooldown']) assert.deepEqual(ids(profile, letter, b), exp[b], profile + letter + ' ' + b);
  }
});
test('schede: durata di ogni sessione 55–65 minuti, blocchi nei limiti', () => {
  for (const profile of ['TOPINO', 'ROSPOLA']) for (const letter of ['A', 'B']) {
    const s = sess(profile, letter);
    const m = estimateMinutes(s, BY_ID);
    assert.ok(m >= 55 && m <= 65, profile + letter + ' totale ' + m);
    const pm = b => partMinutes(s.blocks[b], BY_ID);
    assert.ok(pm('warmup') >= 6 && pm('warmup') <= 10, profile + letter + ' warmup ' + pm('warmup'));
    for (const b of ['first', 'second']) assert.ok(pm(b) >= 17 && pm(b) <= 27, profile + letter + ' ' + b + ' ' + pm(b));
    assert.ok(pm('cooldown') >= 3 && pm('cooldown') <= 7, profile + letter + ' cooldown ' + pm('cooldown'));
  }
});
test('schede: parti corrispondenti dei due profili durano uguale (±4 minuti)', () => {
  for (const letter of ['A', 'B']) for (const b of ['first', 'second']) {
    const a = partMinutes(sess('TOPINO', letter).blocks[b], BY_ID), c = partMinutes(sess('ROSPOLA', letter).blocks[b], BY_ID);
    assert.ok(Math.abs(a - c) <= 4, letter + ' ' + b + ': ' + a + ' vs ' + c);
  }
});
test('schede: una sola coppia di manubri, mai usata da due persone insieme', () => {
  const usesBells = (plan, letter, b) => sess(plan, letter).blocks[b].some(p => p.startKg != null);
  for (const letter of ['A', 'B']) for (const b of ['first', 'second']) {
    const n = ['TOPINO', 'ROSPOLA'].filter(pf => usesBells(pf, letter, b)).length;
    assert.equal(n, 1, letter + ' ' + b + ': ' + n + ' profili con manubri');
  }
  for (const pf of ['TOPINO', 'ROSPOLA']) for (const letter of ['A', 'B']) {
    const s = sess(pf, letter), none = s.dumbbellPart === 'first' ? 'second' : 'first';
    assert.ok(s.blocks[s.dumbbellPart].some(p => p.startKg != null), pf + letter + ' parte con manubri senza manubri');
    assert.ok(!s.blocks[none].some(p => p.startKg != null), pf + letter);
    for (const b of ['warmup', 'cooldown']) assert.ok(!s.blocks[b].some(p => p.startKg != null), pf + letter + ' ' + b);
  }
});
test('schede: carichi di partenza bassi e nessun salto', () => {
  for (const plan of Object.values(PLANS)) for (const s of plan.sessions) for (const b of ['warmup', 'first', 'second', 'cooldown']) for (const p of s.blocks[b]) {
    assert.ok(!BY_ID[p.exerciseId].tags.includes('jump'));
    if (p.startKg != null) assert.ok(p.startKg <= 5, p.exerciseId);
    if (p.exerciseId === 'ytw-prono') assert.ok(p.startKg <= 2);
  }
});
test('schede: ponte-glutei ha manubri per ROSPOLA e non per TOPINO', () => {
  const kg = (pf, l, b) => sess(pf, l).blocks[b].find(p => p.exerciseId === 'ponte-glutei').startKg;
  assert.equal(kg('TOPINO', 'B', 'first'), null);
  assert.ok(kg('ROSPOLA', 'B', 'first') > 0);
});

test('schede: ogni esercizio compare una sola volta per sessione (il progresso della sessione si basa sull\'id)', () => {
  for (const [name, plan] of Object.entries(PLANS)) for (const s of plan.sessions) {
    const ids = Object.values(s.blocks).flat().map(p => p.exerciseId);
    assert.equal(new Set(ids).size, ids.length, name + ' ' + s.id + ' ha esercizi ripetuti');
  }
});

test('strumenti: i facoltativi sono seconda coppia di manubri, elastici e panca, ciascuno con "come si fa senza"', () => {
  assert.deepEqual(OPTIONAL.map(o => o.id), ['manubri-2', 'elastici', 'panca']);
  for (const o of OPTIONAL) {
    assert.ok(o.name && o.unlocks && o.without && o.without.trim().length > 0, o.id);
  }
});
test('strumenti: servono una sola coppia di manubri 2–8 kg, due tappetini e due sedie', () => {
  const bells = REQUIRED.find(r => r.id === 'manubri');
  assert.ok(bells);
  assert.equal(bells.pairs, 1);
  assert.equal(bells.kgMin, 2);
  assert.equal(bells.kgMax, 8);
  assert.equal(REQUIRED.find(r => r.id === 'tappetini').qty, 2);
  assert.equal(REQUIRED.find(r => r.id === 'sedie').qty, 2);
});
test('strumenti: la sicurezza cita sedia al muro, pesi a vite e spazio per persona; il ciclo 1 non richiede nulla di facoltativo', () => {
  const all = SAFETY.join(' ').toLowerCase();
  assert.ok(all.includes('sedia') && all.includes('muro'));
  assert.ok(all.includes('vite'));
  assert.ok(all.includes('60 cm'));
  assert.ok(/non richiede/.test(CYCLE1_NOTE));
});
test('strumenti: nessun esercizio del ciclo 1 richiede il tag "bench" o "band"', () => {
  const byId = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
  for (const plan of Object.values(PLANS)) for (const s of plan.sessions) for (const p of Object.values(s.blocks).flat()) {
    const tags = byId[p.exerciseId].tags;
    assert.ok(!tags.includes('bench') && !tags.includes('band'), p.exerciseId);
  }
});

test('revisione: ytw-prono nel ciclo 1 si fa senza pesi (con manubri da 2 kg minimo sarebbe troppo per un principiante con cervicale delicata)', () => {
  for (const plan of Object.values(PLANS)) for (const s of plan.sessions) for (const p of Object.values(s.blocks).flat()) {
    if (p.exerciseId === 'ytw-prono') assert.equal(p.startKg, null);
  }
  assert.ok(!EXERCISES.find(e => e.id === 'ytw-prono').tags.includes('dumbbell'));
});
test('revisione: nessuna indicazione chiede pesi sotto il minimo dei manubri (2 kg)', () => {
  const txt = EXERCISES.flatMap(e => [...e.cues, ...e.mistakes]).join(' ');
  assert.ok(!/\b1\s*[–-]\s*2\s*kg|\b1 kg\b/.test(txt));
});
test('revisione: estensioni tricipiti sopra la testa dicono di controllare le ghiere e di fermarsi se il collo tira', () => {
  const e = EXERCISES.find(x => x.id === 'tricipiti-sopra-testa');
  const t = e.cues.join(' ').toLowerCase();
  assert.ok(t.includes('ghiere'));
  assert.ok(t.includes('collo'));
  assert.equal(e.cues.length, 3);
});

// ---- Nuova scheda di ROSPOLA (16/12/2026): A = core, braccia, spalle, schiena; B = parte bassa ----
const LOWER = ['glutes', 'quads', 'hamstrings', 'calves'];
test('ROSPOLA A: solo addominali, core, braccia, spalle e schiena (niente parte bassa né cardio)', () => {
  const s = sess('ROSPOLA', 'A');
  for (const b of ['warmup', 'first', 'second']) for (const p of s.blocks[b]) {
    const e = BY_ID[p.exerciseId];
    assert.ok(!e.muscles.some(m => LOWER.includes(m)), e.id + ' lavora la parte bassa');
    assert.ok(!e.tags.includes('cardio'), e.id);
  }
});
test('ROSPOLA B: nelle parti principali ogni esercizio è per glutei o gambe', () => {
  const s = sess('ROSPOLA', 'B');
  for (const p of [...s.blocks.first, ...s.blocks.second]) assert.ok(BY_ID[p.exerciseId].muscles.some(m => LOWER.includes(m)), p.exerciseId);
});
test('catalogo 3: i nuovi esercizi esistono, con gruppo, modo e lati giusti', () => {
  const exp = { 'hollow-hold': ['core', 'time', false], cento: ['core', 'time', false], 'bird-dog': ['core', 'reps', true], superman: ['core', 'reps', false],
    'ponte-una-gamba': ['main', 'reps', true], 'abduzione-fianco': ['main', 'reps', true], 'abduzione-in-piedi': ['main', 'reps', true] };
  for (const [id, [group, mode, perSide]] of Object.entries(exp)) {
    const e = get(id);
    assert.ok(e, 'manca ' + id);
    assert.deepEqual([e.group, e.mode, e.perSide], [group, mode, perSide], id);
  }
});
