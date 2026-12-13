import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cueForEvent, createCues } from '../js/cues.js';

class FakeAudioContext {
  constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; this.oscillators = 0; this.resumed = 0; FakeAudioContext.last = this; }
  resume() { this.resumed++; this.state = 'running'; return Promise.resolve(); }
  createOscillator() { this.oscillators++; return { frequency: { value: 0 }, type: '', connect() {}, start() {}, stop() {} }; }
  createGain() { return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
}
const env = (nav = {}) => ({ AudioContext: FakeAudioContext, navigator: nav });

test('cueForEvent: tabella degli eventi del player', () => {
  const m = t => cueForEvent({ type: t });
  assert.equal(m('last3'), 'beep3');
  assert.equal(m('setEnd'), 'setEnd');
  assert.equal(m('restEnd'), 'restEnd');
  assert.equal(m('rep'), 'tick');
  assert.equal(m('repPhase'), 'phase');
  assert.equal(m('done'), 'fanfare');
  assert.equal(m('restStart'), null);
  assert.equal(m('switchSide'), null);
});
test('play prima di unlock non lancia errori', () => {
  const c = createCues(env());
  assert.doesNotThrow(() => c.play('beep3'));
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
  await c.unlock(); c.setMuted(true); c.play('beep3');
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
