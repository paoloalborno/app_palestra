import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canMigrate, restorePrev, STORAGE_KEY, CURRENT_VERSION, defaultState, defaultProfile, migrate, load, save, exportJson, importJson } from '../js/storage.js';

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

// ----- revisione finale: dati con tipi sbagliati non devono mai bloccare l'app
const isO = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function assertSane(p, where) {
  for (const k of ['awarded', 'sessions', 'sets', 'cycles', 'tried']) assert.ok(Array.isArray(p[k]), where + ' ' + k);
  for (const k of ['medals', 'variants', 'loads', 'steps', 'feedback']) assert.ok(isO(p[k]), where + ' ' + k);
  assert.ok(Number.isFinite(p.xp) && p.xp >= 0, where + ' xp');
  assert.ok(isO(p.weekly) && Number.isFinite(p.weekly.streak) && Number.isFinite(p.weekly.shields), where + ' weekly');
  assert.ok(p.weekly.lastCountedWeek === null || typeof p.weekly.lastCountedWeek === 'string', where + ' lastCountedWeek');
  assert.equal(typeof p.planId, 'string', where + ' planId');
  assert.ok(p.theme === null || typeof p.theme === 'string', where + ' theme');
  assert.ok(p.inProgress === null || (isO(p.inProgress) && typeof p.inProgress.sessionId === 'string' && ['A', 'B'].includes(p.inProgress.sessionType)
    && typeof p.inProgress.startedAt === 'string' && Array.isArray(p.inProgress.doneIds) && Array.isArray(p.inProgress.skippedIds) && typeof p.inProgress.swapDone === 'boolean'), where + ' inProgress');
}
test('migrate: ogni campo del profilo con un tipo sbagliato non lancia e produce un profilo sano', () => {
  const junks = [null, 'x', 42, true, [1, 'a', null], { a: 1 }];
  for (const key of Object.keys(defaultProfile())) for (const junk of junks) {
    const raw = JSON.parse(JSON.stringify(defaultState()));
    raw.profiles.TOPINO[key] = junk;
    let out;
    assert.doesNotThrow(() => { out = migrate(raw); }, key + '=' + JSON.stringify(junk));
    assertSane(out.profiles.TOPINO, key + '=' + JSON.stringify(junk));
  }
});
test('migrate: elementi rotti dentro gli array vengono scartati, quelli buoni restano', () => {
  const good = { id: 's1', sessionType: 'A', at: '2026-12-14T10:00:00.000Z', durationSec: 3000 };
  const raw = JSON.parse(JSON.stringify(defaultState()));
  raw.profiles.TOPINO.sessions = [null, 5, { id: 'x', sessionType: 'A', at: 'non-una-data' }, { id: 'y', sessionType: 'Z', at: '2026-12-14T10:00:00.000Z' }, good];
  raw.profiles.TOPINO.cycles = [null, { id: 'c', startWeek: 'boh' }, { id: 'cy-2026-12-07', startWeek: '2026-12-07', goalSessions: 8, personalGoal: '', reward: '', closedAt: null, trophy: null }];
  raw.profiles.TOPINO.awarded = ['ex:a:b', 5, null];
  const p = migrate(raw).profiles.TOPINO;
  assert.deepEqual(p.sessions, [good]);
  assert.equal(p.cycles.length, 1);
  assert.deepEqual(p.awarded, ['ex:a:b']);
});
test('migrate: xp come stringa o negativo → 0; valori buoni restano', () => {
  const raw = JSON.parse(JSON.stringify(defaultState()));
  raw.profiles.TOPINO.xp = '100'; raw.profiles.ROSPOLA.xp = -5;
  const out = migrate(raw);
  assert.equal(out.profiles.TOPINO.xp, 0);
  assert.equal(out.profiles.ROSPOLA.xp, 0);
  raw.profiles.TOPINO.xp = 250;
  assert.equal(migrate(raw).profiles.TOPINO.xp, 250);
});
test('migrate: lastProfile sconosciuto (anche in minuscolo) → null, impostazioni con tipo sbagliato → predefinite', () => {
  const raw = JSON.parse(JSON.stringify(defaultState()));
  raw.settings = { lastProfile: 'topino', sound: 'sì', disclaimerSeen: 1 };
  assert.deepEqual(migrate(raw).settings, { lastProfile: null, sound: true, disclaimerSeen: false, volume: 80 });
  raw.settings = { lastProfile: 'ROSPOLA', sound: false, disclaimerSeen: true };
  assert.deepEqual(migrate(raw).settings, { lastProfile: 'ROSPOLA', sound: false, disclaimerSeen: true, volume: 80 });
});
test('migrate: settings non è un oggetto → impostazioni predefinite', () => {
  const raw = JSON.parse(JSON.stringify(defaultState()));
  raw.settings = 'boh';
  assert.deepEqual(migrate(raw).settings, defaultState().settings);
});
test('canMigrate: vero solo per oggetti con versione intera tra 0 e quella corrente', () => {
  assert.equal(canMigrate({ version: 1 }), true);
  assert.equal(canMigrate({ version: 0 }), true);
  assert.equal(canMigrate({ version: 2 }), false);
  assert.equal(canMigrate({ version: '1' }), false);
  assert.equal(canMigrate({}), false);
  assert.equal(canMigrate(null), false);
  assert.equal(canMigrate([]), false);
});
test('load: JSON valido ma di una versione futura → stato di default, originale conservato in palestra.corrupt', () => {
  const st = fakeStorage();
  const text = JSON.stringify({ version: 2, profiles: { TOPINO: { xp: 9999 } } });
  st.setItem(STORAGE_KEY, text);
  assert.deepEqual(load(st), defaultState());
  assert.equal(st.getItem('palestra.corrupt'), text);
});
test('load: un valore JSON che non è un oggetto (es. null) → originale conservato', () => {
  const st = fakeStorage();
  st.setItem(STORAGE_KEY, 'null');
  load(st);
  assert.equal(st.getItem('palestra.corrupt'), 'null');
});
test('importJson rifiuta un file senza nessun profilo riconosciuto e non tocca i dati', () => {
  const st = fakeStorage();
  const s = defaultState(); s.profiles.TOPINO.xp = 500;
  save(s, st);
  for (const bad of [{ version: 1, profiles: {} }, { version: 0, profiles: {} }, { version: 1, profiles: { PIPPO: {} } }, { version: 1.5, profiles: { TOPINO: {} } }, { version: -1, profiles: { TOPINO: {} } }]) {
    const r = importJson(JSON.stringify(bad), st);
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.ok(r.error && r.error.length > 5);
  }
  assert.equal(load(st).profiles.TOPINO.xp, 500);
});
test('importJson: un secondo import non cancella la copia del primo stato (prev e prev2)', () => {
  const st = fakeStorage();
  const s0 = defaultState(); s0.profiles.TOPINO.xp = 100; save(s0, st);
  const s1 = defaultState(); s1.profiles.TOPINO.xp = 200;
  const s2 = defaultState(); s2.profiles.TOPINO.xp = 300;
  assert.equal(importJson(JSON.stringify(s1), st).ok, true);
  assert.equal(importJson(JSON.stringify(s2), st).ok, true);
  assert.equal(JSON.parse(st.getItem('palestra.prev')).profiles.TOPINO.xp, 200);
  assert.equal(JSON.parse(st.getItem('palestra.prev2')).profiles.TOPINO.xp, 100);
  assert.equal(load(st).profiles.TOPINO.xp, 300);
});
test('restorePrev scambia lo stato attuale con la copia precedente (e si può rifare)', () => {
  const st = fakeStorage();
  const a = defaultState(); a.profiles.TOPINO.xp = 1; const b = defaultState(); b.profiles.TOPINO.xp = 2;
  save(a, st); importJson(JSON.stringify(b), st);          // attuale = b, prev = a
  const r = restorePrev(st);
  assert.equal(r.ok, true);
  assert.equal(r.state.profiles.TOPINO.xp, 1);
  assert.equal(load(st).profiles.TOPINO.xp, 1);
  assert.equal(JSON.parse(st.getItem('palestra.prev')).profiles.TOPINO.xp, 2);
});
test('restorePrev senza copia precedente → errore leggibile e nessuna modifica', () => {
  const st = fakeStorage();
  const a = defaultState(); a.profiles.TOPINO.xp = 7; save(a, st);
  const r = restorePrev(st);
  assert.equal(r.ok, false);
  assert.ok(r.error);
  assert.equal(load(st).profiles.TOPINO.xp, 7);
});
