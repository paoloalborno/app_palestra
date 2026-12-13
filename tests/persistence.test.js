import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STORAGE_KEY, defaultState, load, save, migrate, exportJson, importJson, defaultProfile, sessionSnapshot, discardSession } from '../js/storage.js';
import { awardExercise, awardSession, evaluateMedals, startCycle } from '../js/gamification.js';

const fakeStorage = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; };

/** Stato "vissuto": XP, medaglie, ciclo, carichi, feedback, tema, sessione in corso. */
function livedState() {
  const s = defaultState();
  let p = s.profiles.TOPINO;
  const at = new Date(2026, 11, 14, 10);
  p = awardExercise(p, { sessionId: 'se-1', exerciseId: 'floor-press', setsDone: 3, feedback: 'easy', kg: 4, at }).profile;
  p = awardSession(p, { sessionId: 'se-1', sessionType: 'A', at, durationSec: 3500 }).profile;
  p = evaluateMedals(p, ['floor-press'], at).profile;
  p = startCycle(p, { startWeek: '2026-12-14', goalSessions: 8, personalGoal: '10 piegamenti', reward: 'pizza' });
  p = { ...p, variants: { piegamenti: 1 }, steps: { 'floor-press': { reps: 10, tempo: 1 } }, theme: 'notte',
    inProgress: { sessionId: 'se-2', sessionType: 'B', startedAt: at.toISOString(), doneIds: ['ponte-glutei'], skippedIds: [], swapDone: false } };
  s.profiles.TOPINO = p;
  s.settings = { lastProfile: 'TOPINO', sound: false, disclaimerSeen: true, volume: 80 };
  return s;
}

test('un aggiornamento dell\'app (moduli ricaricati) non cambia lo stato salvato', async () => {
  const st = fakeStorage();
  const before = livedState();
  save(before, st);
  // "aggiornamento": si ricarica il modulo storage come farebbe il browser con la nuova versione
  const fresh = await import('../js/storage.js?update=' + Date.now());
  assert.deepEqual(fresh.load(st), before);
});
test('migrate di uno stato version:1 non perde nessun campo, nemmeno quelli aggiunti dopo', () => {
  const before = livedState();
  const copy = JSON.parse(JSON.stringify(before));
  copy.profiles.TOPINO.campoFuturo = 'x';             // un campo che questa versione non conosce
  const after = migrate(copy);
  assert.deepEqual(after.profiles.TOPINO.medals, before.profiles.TOPINO.medals);
  assert.equal(after.profiles.TOPINO.xp, before.profiles.TOPINO.xp);
  assert.deepEqual(after.profiles.TOPINO.cycles, before.profiles.TOPINO.cycles);
  assert.deepEqual(after.profiles.TOPINO.inProgress, before.profiles.TOPINO.inProgress);
  assert.equal(after.profiles.TOPINO.theme, 'notte');
  assert.equal(after.profiles.TOPINO.campoFuturo, 'x');
  assert.deepEqual(after.settings, before.settings);
});
test('esporta → azzera → importa restituisce lo stesso stato e tiene la copia precedente', () => {
  const st = fakeStorage();
  const before = livedState();
  save(before, st);
  const backup = exportJson(load(st));
  const other = fakeStorage();
  save(defaultState(), other);
  const r = importJson(backup, other);
  assert.equal(r.ok, true);
  assert.deepEqual(load(other), before);
  assert.ok(other.getItem('palestra.prev'), 'la copia dello stato precedente resta');
});
test('dati corrotti: stato di default ma l\'originale è conservato in palestra.corrupt', () => {
  const st = fakeStorage();
  st.setItem(STORAGE_KEY, '{non json');
  assert.deepEqual(load(st), defaultState());
  assert.equal(st.getItem('palestra.corrupt'), '{non json');
});
test('il service worker non tocca i dati: niente localStorage e cancella solo le cache con nome diverso da CACHE', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(!/localStorage/.test(sw));
  assert.ok(/k !== CACHE/.test(sw), 'deve cancellare solo le cache diverse da CACHE');
  assert.ok(!/caches\.delete\(\s*['"]palestra['"]/.test(sw));
  assert.ok(!/indexedDB/.test(sw));
});
test('sw.js elenca tutti i file di js/, lo stile, il manifest e le icone', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const walk = d => readdirSync(new URL('../' + d + '/', import.meta.url)).flatMap(f => (statSync(new URL('../' + d + '/' + f, import.meta.url)).isDirectory() ? walk(d + '/' + f) : [d + '/' + f]));
  const missing = [...walk('js'), 'style.css', 'manifest.json', 'index.html', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png'].filter(f => !sw.includes("'" + f + "'"));
  assert.deepEqual(missing, []);
});

test('settings.volume: predefinito 80, e i vecchi stati senza volume lo ricevono', () => {
  assert.equal(defaultState().settings.volume, 80);
  const st = fakeStorage();
  st.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: { lastProfile: 'TOPINO', sound: true, disclaimerSeen: true }, profiles: {} }));
  assert.equal(load(st).settings.volume, 80);
});
test('settings.volume: valori fuori scala o non numerici tornano sani', () => {
  const vol = v => { const s = fakeStorage(); s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: { volume: v }, profiles: {} })); return load(s).settings.volume; };
  assert.equal(vol(55), 55);
  assert.equal(vol('abc'), 80);
  assert.equal(vol(null), 80);
  assert.equal(vol(-5), 0);
  assert.equal(vol(250), 100);
  assert.equal(vol(33.6), 34);
});
test('un backup importato conserva il volume', () => {
  const st = fakeStorage(); const s = defaultState(); s.settings.volume = 40;
  importJson(exportJson(s), st);
  assert.equal(load(st).settings.volume, 40);
});

test('measures: i vecchi profili senza misure ne ricevono una lista vuota', () => {
  const st = fakeStorage();
  st.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: {}, profiles: { TOPINO: { xp: 10 } } }));
  const s = load(st);
  assert.deepEqual(s.profiles.TOPINO.measures, []);
  assert.deepEqual(s.profiles.ROSPOLA.measures, []);
  assert.equal(s.profiles.TOPINO.xp, 10);
});
test('measures: le voci rotte si scartano, le buone restano', () => {
  const st = fakeStorage();
  const good = { at: '2026-12-14', weightKg: 70, waistCm: 80 };
  st.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: {}, profiles: { TOPINO: { measures: [good, { at: 'nope', weightKg: 70, waistCm: null }, { at: '2026-12-15', weightKg: 'x', waistCm: null }, { at: '2026-12-16', weightKg: 500, waistCm: null }] } } }));
  assert.deepEqual(load(st).profiles.TOPINO.measures, [good]);
});
test('measures: "Ricomincia da zero" non le cancella', () => {
  const base = defaultProfile();
  const p = { ...base, measures: [{ at: '2026-12-14', weightKg: 70, waistCm: null }], xp: 50, inProgress: { sessionId: 'x', sessionType: 'A', startedAt: '2026-12-14T10:00:00.000Z', doneIds: [], skippedIds: [], swapDone: false, snapshot: sessionSnapshot(base) } };
  const out = discardSession(p);
  assert.equal(out.xp, 0);
  assert.deepEqual(out.measures, p.measures);
});
test('measures: esporta e importa le conserva', () => {
  const st = fakeStorage(); const s = defaultState();
  s.profiles.ROSPOLA.measures = [{ at: '2026-12-14', weightKg: 60.5, waistCm: 70 }];
  importJson(exportJson(s), st);
  assert.deepEqual(load(st).profiles.ROSPOLA.measures, s.profiles.ROSPOLA.measures);
});
