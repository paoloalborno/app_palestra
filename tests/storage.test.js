import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, CURRENT_VERSION, defaultState, defaultProfile, migrate, load, save, exportJson, importJson } from '../js/storage.js';

function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    _m: m,
  };
}

test('defaultState ha versione 1 e due profili', () => {
  const s = defaultState();
  assert.equal(s.version, 1);
  assert.equal(CURRENT_VERSION, 1);
  assert.deepEqual(Object.keys(s.profiles).sort(), ['ROSPOLA', 'TOPINO']);
  assert.equal(s.profiles.TOPINO.xp, 0);
  assert.equal(s.profiles.TOPINO.planId, 'ciclo-1');
  assert.equal(s.profiles.TOPINO.weekly.streak, 0);
  assert.equal(s.profiles.TOPINO.inProgress, null);
  assert.equal(s.settings.lastProfile, null);
});

test('defaultProfile accetta un planId', () => {
  assert.equal(defaultProfile('x').planId, 'x');
});

test('save poi load restituisce lo stesso stato', () => {
  const st = fakeStorage();
  const s = defaultState();
  s.profiles.TOPINO.xp = 123;
  s.settings.lastProfile = 'TOPINO';
  save(s, st);
  assert.deepEqual(load(st), s);
  assert.ok(st._m.has(STORAGE_KEY));
});

test('load senza dati restituisce lo stato di default', () => {
  assert.deepEqual(load(fakeStorage()), defaultState());
});

test('migrate di una versione 0 non lancia e produce uno stato valido', () => {
  const s = migrate({ version: 0, xp: 50 });
  assert.equal(s.version, 1);
  assert.ok(s.profiles.TOPINO);
});

test('migrate di forma sbagliata o versione futura restituisce il default', () => {
  assert.deepEqual(migrate(null), defaultState());
  assert.deepEqual(migrate('boh'), defaultState());
  assert.deepEqual(migrate({ version: 99, profiles: {} }), defaultState());
});

test('migrate di uno stato v1 con campi mancanti li completa senza perdere i dati', () => {
  const s = migrate({ version: 1, settings: {}, profiles: { TOPINO: { xp: 70 } } });
  assert.equal(s.profiles.TOPINO.xp, 70);
  assert.deepEqual(s.profiles.TOPINO.awarded, []);
  assert.ok(s.profiles.ROSPOLA);
  assert.equal(s.settings.sound, true);
});

test('JSON corrotto: default e copia del testo originale in palestra.corrupt', () => {
  const st = fakeStorage({ [STORAGE_KEY]: '{non json' });
  assert.deepEqual(load(st), defaultState());
  assert.equal(st.getItem('palestra.corrupt'), '{non json');
});

test('import di testo non JSON fallisce e lascia lo stato salvato', () => {
  const st = fakeStorage();
  const s = defaultState(); s.profiles.ROSPOLA.xp = 9; save(s, st);
  const before = st.getItem(STORAGE_KEY);
  const r = importJson('questo non è json', st);
  assert.equal(r.ok, false);
  assert.ok(r.error.length > 0);
  assert.equal(st.getItem(STORAGE_KEY), before);
});

test('import senza profiles fallisce', () => {
  const st = fakeStorage();
  const r = importJson(JSON.stringify({ version: 1 }), st);
  assert.equal(r.ok, false);
});

test('import valido sostituisce lo stato e copia il precedente in palestra.prev', () => {
  const st = fakeStorage();
  const old = defaultState(); old.profiles.TOPINO.xp = 5; save(old, st);
  const nuovo = defaultState(); nuovo.profiles.TOPINO.xp = 777;
  const r = importJson(JSON.stringify(nuovo), st);
  assert.equal(r.ok, true);
  assert.equal(load(st).profiles.TOPINO.xp, 777);
  assert.equal(JSON.parse(st.getItem('palestra.prev')).profiles.TOPINO.xp, 5);
});

test('export poi import: round-trip identico', () => {
  const st = fakeStorage();
  const s = defaultState();
  s.profiles.ROSPOLA.xp = 321;
  s.profiles.ROSPOLA.medals['first-session'] = { tier: null, at: '2026-12-14T10:00:00.000Z' };
  const r = importJson(exportJson(s), st);
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, s);
});

test('i profili salvati prima dell\'aggiunta di "steps" vengono completati senza perdere nulla', () => {
  const old = defaultState();
  delete old.profiles.TOPINO.steps;
  old.profiles.TOPINO.xp = 77;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(s.profiles.TOPINO.steps, {});
  assert.equal(s.profiles.TOPINO.xp, 77);
  assert.deepEqual(defaultProfile().steps, {});
});

test('il tema scelto è per profilo, vuoto all\'inizio e completato nei dati vecchi', () => {
  assert.equal(defaultProfile().theme, null);
  const old = defaultState(); delete old.profiles.ROSPOLA.theme;
  assert.equal(migrate(JSON.parse(JSON.stringify(old))).profiles.ROSPOLA.theme, null);
});
