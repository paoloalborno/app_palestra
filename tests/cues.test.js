import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cueForEvent, createCues, bestCue } from '../js/cues.js';

class FakeAudioContext {
  constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; this.oscillators = 0; this.resumed = 0; FakeAudioContext.last = this; }
  resume() { this.resumed++; this.state = 'running'; return Promise.resolve(); }
  createOscillator() { this.oscillators++; return { frequency: { value: 0 }, type: '', connect() {}, start() {}, stop() {} }; }
  createGain() { return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
}
const env = (nav = {}) => ({ AudioContext: FakeAudioContext, navigator: nav });

test('cueForEvent: tabella degli eventi del player', () => {
  const m = t => cueForEvent({ type: t });
  assert.equal(m('last3'), 'count3');
  assert.equal(cueForEvent({ type: 'last3', phase: 'work', n: 1 }), 'count1');
  assert.equal(cueForEvent({ type: 'last3', phase: 'rest', n: 2 }), 'restCount2');
  assert.equal(m('workStart'), 'go');
  assert.equal(m('half'), 'half');
  assert.equal(m('setEnd'), 'setEnd');
  assert.equal(m('restEnd'), 'restEnd');
  assert.equal(m('rep'), 'tick');
  for (const ph of ['down', 'hold', 'up']) assert.equal(cueForEvent({ type: 'repPhase', phase: ph }), ph);
  assert.equal(m('repPhase'), null);
  assert.equal(m('done'), 'fanfare');
  assert.equal(m('restStart'), null);
  assert.equal(m('switchSide'), null);
});
test('play prima di unlock non lancia errori', () => {
  const c = createCues(env());
  assert.doesNotThrow(() => c.play('count3'));
});
test('unlock crea il contesto e lo riprende se sospeso', async () => {
  const c = createCues(env());
  await c.unlock();
  assert.equal(FakeAudioContext.last.resumed, 1);
  assert.equal(FakeAudioContext.last.state, 'running');
});
test('play suona dopo unlock e produce oscillatori', async () => {
  const c = createCues(env());
  await c.unlock(); c.play('setEnd');
  assert.ok(FakeAudioContext.last.oscillators >= 2);      // doppio beep
});
test('con l\'audio spento non si creano oscillatori', async () => {
  const c = createCues(env());
  await c.unlock(); c.setMuted(true); c.play('count3');
  assert.equal(FakeAudioContext.last.oscillators, 0);
});
test('setEnd fa vibrare il telefono se può, ma non se è muto per il suono (la vibrazione resta)', async () => {
  const calls = [];
  const c = createCues(env({ vibrate: p => calls.push(p) }));
  await c.unlock(); c.play('setEnd');
  assert.equal(calls.length, 1);
});
test('wake senza navigator.wakeLock si risolve senza errori', async () => {
  const c = createCues(env({}));
  await c.wake();
  await c.release();
});
test('wake richiede lo schermo acceso e release lo rilascia', async () => {
  let released = 0, requested = 0;
  const nav = { wakeLock: { request: async kind => { requested++; assert.equal(kind, 'screen'); return { release: async () => { released++; } }; } } };
  const c = createCues(env(nav));
  await c.wake(); await c.release();
  assert.equal(requested, 1); assert.equal(released, 1);
});

test('bestCue: nessun evento o nessun segnale → null', () => {
  assert.equal(bestCue([]), null);
  assert.equal(bestCue([{ type: 'restStart' }, { type: 'switchSide' }]), null);
});
test('bestCue: fine serie + inizio recupero → solo il segnale di fine serie', () => {
  assert.equal(bestCue([{ type: 'setEnd' }, { type: 'restStart' }]), 'setEnd');
});
test('bestCue: raffica dopo il ritorno dallo sfondo → un solo segnale, il più importante', () => {
  const burst = [...Array(23).fill({ type: 'repPhase', phase: 'up' }), ...Array(8).fill({ type: 'rep' }), { type: 'setEnd' }, { type: 'restStart' }, { type: 'restEnd' }, { type: 'last3' }];
  assert.equal(bestCue(burst), 'setEnd');
  assert.equal(bestCue([...burst, { type: 'done' }]), 'fanfare');
});
test('bestCue: priorità fanfare > fine serie > fine recupero > via > ultimi 3 s > metà > ripetizione > fase', () => {
  assert.equal(bestCue([{ type: 'restEnd' }, { type: 'last3' }]), 'restEnd');
  assert.equal(bestCue([{ type: 'workStart' }, { type: 'last3', n: 1 }]), 'go');
  assert.equal(bestCue([{ type: 'last3', n: 3 }, { type: 'last3', n: 1 }]), 'count1');
  assert.equal(bestCue([{ type: 'half' }, { type: 'rep' }]), 'half');
  assert.equal(bestCue([{ type: 'last3' }, { type: 'rep' }]), 'count3');
  assert.equal(bestCue([{ type: 'repPhase', phase: 'down' }, { type: 'rep' }]), 'tick');
  assert.equal(bestCue([{ type: 'repPhase', phase: 'down' }, { type: 'repPhase', phase: 'up' }]), 'down');
});
