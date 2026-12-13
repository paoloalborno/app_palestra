import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navDirection, parseRoute } from '../js/router.js';

const R = hash => parseRoute(hash);
test('prima apertura: nessun movimento', () => assert.equal(navDirection(null, R('#/p/TOPINO')), 'none'));
test('home → sessione → esercizio: avanti', () => {
  assert.equal(navDirection(R('#/p/TOPINO'), R('#/p/TOPINO/s/A')), 'forward');
  assert.equal(navDirection(R('#/p/TOPINO/s/A'), R('#/p/TOPINO/e/plank?from=A')), 'forward');
});
test('esercizio → sessione → home: indietro', () => {
  assert.equal(navDirection(R('#/p/TOPINO/e/plank?from=A'), R('#/p/TOPINO/s/A')), 'back');
  assert.equal(navDirection(R('#/p/TOPINO/s/A'), R('#/p/TOPINO')), 'back');
});
test('tra le sezioni della barra: di lato, secondo l\'ordine', () => {
  assert.equal(navDirection(R('#/p/TOPINO'), R('#/p/TOPINO/medals')), 'tab-next');
  assert.equal(navDirection(R('#/p/TOPINO/tools'), R('#/p/TOPINO/cycle')), 'tab-prev');
  assert.equal(navDirection(R('#/p/TOPINO/medals'), R('#/settings')), 'tab-next');
});
test('stessa schermata (anche con ?swap o ?done): dissolvenza', () => {
  assert.equal(navDirection(R('#/p/TOPINO/s/A'), R('#/p/TOPINO/s/A?swap=1')), 'fade');
  assert.equal(navDirection(R('#/p/TOPINO/e/plank'), R('#/p/TOPINO/e/crunch')), 'fade');
});
test('scelta profilo ↔ home', () => {
  assert.equal(navDirection(R('#/p/TOPINO'), R('#/?change=1')), 'back');
  assert.equal(navDirection(R('#/?change=1'), R('#/p/ROSPOLA')), 'forward');
});

test('tab Obiettivo: tra Mese e Medaglie', () => {
  assert.equal(navDirection(R('#/p/TOPINO/cycle'), R('#/p/TOPINO/goal')), 'tab-next');
  assert.equal(navDirection(R('#/p/TOPINO/goal'), R('#/p/TOPINO/cycle')), 'tab-prev');
  assert.equal(navDirection(R('#/p/TOPINO/goal'), R('#/p/TOPINO/medals')), 'tab-next');
  assert.equal(navDirection(R('#/p/TOPINO'), R('#/p/TOPINO/goal')), 'tab-next');
});
