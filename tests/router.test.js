import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../js/router.js';

const R = (name, params = {}, query = {}) => ({ name, params, query });

test('hash vuoto o "#/" → scelta profilo', () => {
  assert.deepEqual(parseRoute(''), R('pick'));
  assert.deepEqual(parseRoute('#'), R('pick'));
  assert.deepEqual(parseRoute('#/'), R('pick'));
});
test('home di un profilo', () => {
  assert.deepEqual(parseRoute('#/p/TOPINO'), R('home', { profile: 'TOPINO' }));
  assert.deepEqual(parseRoute('#/p/ROSPOLA/'), R('home', { profile: 'ROSPOLA' }));
});
test('sessione A o B', () => {
  assert.deepEqual(parseRoute('#/p/TOPINO/s/A'), R('session', { profile: 'TOPINO', sessionId: 'A' }));
  assert.deepEqual(parseRoute('#/p/ROSPOLA/s/B'), R('session', { profile: 'ROSPOLA', sessionId: 'B' }));
});
test('esercizio singolo, con o senza sessione di provenienza', () => {
  assert.deepEqual(parseRoute('#/p/TOPINO/e/floor-press?from=A'), R('exercise', { profile: 'TOPINO', exerciseId: 'floor-press' }, { from: 'A' }));
  assert.deepEqual(parseRoute('#/p/TOPINO/e/plank'), R('exercise', { profile: 'TOPINO', exerciseId: 'plank' }));
});
test('medaglie, strumenti, impostazioni, figure', () => {
  assert.deepEqual(parseRoute('#/p/TOPINO/medals'), R('medals', { profile: 'TOPINO' }));
  assert.deepEqual(parseRoute('#/p/ROSPOLA/tools'), R('tools', { profile: 'ROSPOLA' }));
  assert.deepEqual(parseRoute('#/settings'), R('settings'));
  assert.deepEqual(parseRoute('#/figure'), R('figure'));
});
test('ciclo mensile', () => {
  assert.deepEqual(parseRoute('#/p/TOPINO/cycle'), R('cycle', { profile: 'TOPINO' }));
  assert.deepEqual(parseRoute('#/p/TOPINO/goal'), R('goal', { profile: 'TOPINO' }));
  assert.deepEqual(parseRoute('#/p/ROSPOLA/goal'), R('goal', { profile: 'ROSPOLA' }));
});
test('profilo sconosciuto o percorso senza senso → scelta profilo', () => {
  assert.equal(parseRoute('#/p/PIPPO').name, 'pick');
  assert.equal(parseRoute('#/p/PIPPO/s/A').name, 'pick');
  assert.equal(parseRoute('#/p/topino').name, 'pick');
  assert.equal(parseRoute('#/boh/boh').name, 'pick');
  assert.equal(parseRoute('#/p/TOPINO/s/C').name, 'pick');
});
test('la query viene letta anche sulla scelta profilo', () => {
  assert.deepEqual(parseRoute('#/?change=1'), R('pick', {}, { change: '1' }));
});
test('id esercizio con caratteri codificati e senza lanciare errori su input strano', () => {
  assert.equal(parseRoute('#/p/TOPINO/e/%E0%A4%A').name, 'pick');
  assert.doesNotThrow(() => parseRoute(null));
  assert.doesNotThrow(() => parseRoute(undefined));
});
