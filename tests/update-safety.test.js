import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { protectOnUpdate, defaultState, save, STORAGE_KEY } from '../js/storage.js';
import { APP_VERSION } from '../js/version.js';

const fakeStorage = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; };

test('APP_VERSION coincide con CACHE di sw.js (si aggiornano insieme)', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.equal(/const CACHE = '([^']+)'/.exec(sw)[1], APP_VERSION);
});

test('primo avvio di una nuova versione: copia dei dati in palestra.preupdate', () => {
  const st = fakeStorage();
  const s = defaultState(); s.profiles.TOPINO.xp = 500;
  save(s, st);
  st.setItem('palestra.appVersion', 'palestra-v1');
  assert.equal(protectOnUpdate(st, 'palestra-v2'), true);
  assert.equal(st.getItem('palestra.preupdate'), st.getItem(STORAGE_KEY));
  assert.equal(st.getItem('palestra.appVersion'), 'palestra-v2');
});

test('stessa versione: nessuna nuova copia', () => {
  const st = fakeStorage();
  save(defaultState(), st);
  st.setItem('palestra.appVersion', 'palestra-v2');
  assert.equal(protectOnUpdate(st, 'palestra-v2'), false);
  assert.equal(st.getItem('palestra.preupdate'), null);
});

test('senza dati salvati si segna solo la versione', () => {
  const st = fakeStorage();
  protectOnUpdate(st, 'palestra-v2');
  assert.equal(st.getItem('palestra.preupdate'), null);
  assert.equal(st.getItem('palestra.appVersion'), 'palestra-v2');
});

test('la copia pre-aggiornamento non viene mai sovrascritta da dati illeggibili', () => {
  const st = fakeStorage();
  const s = defaultState(); s.profiles.TOPINO.xp = 9; save(s, st);
  st.setItem('palestra.appVersion', 'v1');
  protectOnUpdate(st, 'v2');
  const good = st.getItem('palestra.preupdate');
  st.setItem(STORAGE_KEY, '{rotto');
  protectOnUpdate(st, 'v3');
  assert.equal(st.getItem('palestra.preupdate'), good);
});

test('storage che lancia errori non rompe l\'avvio', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() {} };
  assert.doesNotThrow(() => protectOnUpdate(bad, 'v2'));
});
