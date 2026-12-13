import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cycleState, gentleNote } from '../js/ui/cycle.js';

const cy = (over = {}) => ({ id: 'cy-2026-12-07', startWeek: '2026-12-07', goalSessions: 8, personalGoal: '', reward: '', closedAt: null, trophy: null, ...over });
const day = (y, m, d) => new Date(y, m - 1, d, 12, 0);
const sess = (y, m, d, type = 'A') => ({ id: 's' + y + m + d + type, sessionType: type, at: day(y, m, d).toISOString(), durationSec: 3600 });

test('cycleState: nessun ciclo → none', () => {
  assert.equal(cycleState(null, day(2026, 12, 20)), 'none');
});
test('cycleState: oggi nella 3ª settimana → active', () => {
  assert.equal(cycleState(cy(), day(2026, 12, 23)), 'active');
});
test('cycleState: ultimo giorno della 4ª settimana (domenica) → ancora active, lunedì dopo → ended', () => {
  assert.equal(cycleState(cy(), day(2027, 1, 3)), 'active');
  assert.equal(cycleState(cy(), day(2027, 1, 4)), 'ended');
});
test('cycleState: 2026-12-07 e oggi 2027-01-05 → ended', () => {
  assert.equal(cycleState(cy(), day(2027, 1, 5)), 'ended');
});
test('cycleState: ciclo chiuso → none, anche se la data è scaduta', () => {
  assert.equal(cycleState(cy({ closedAt: '2027-01-05T10:00:00.000Z', trophy: 'gold' }), day(2027, 1, 5)), 'none');
});
test('gentleNote: settimana scorsa senza sessioni dentro il ciclo → messaggio gentile, senza colpa', () => {
  const p = { sessions: [sess(2026, 12, 8)] };
  const msg = gentleNote(p, cy(), day(2026, 12, 23));
  assert.ok(msg && msg.length > 10);
  assert.ok(!/colpa|peccato|fallito|hai saltato/i.test(msg));
});
test('gentleNote: nessun messaggio se la settimana scorsa ha almeno una sessione', () => {
  const p = { sessions: [sess(2026, 12, 15, 'B')] };
  assert.equal(gentleNote(p, cy(), day(2026, 12, 23)), null);
});
test('gentleNote: nessun messaggio nella prima settimana del ciclo né senza ciclo', () => {
  assert.equal(gentleNote({ sessions: [] }, cy(), day(2026, 12, 9)), null);
  assert.equal(gentleNote({ sessions: [] }, null, day(2026, 12, 23)), null);
});
test('gentleNote: nessun messaggio se il ciclo è finito', () => {
  assert.equal(gentleNote({ sessions: [] }, cy(), day(2027, 1, 5)), null);
});
