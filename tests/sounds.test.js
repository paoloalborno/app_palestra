import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOUNDS, VIBRATION } from '../js/sounds.js';
import { cueForEvent } from '../js/cues.js';

const NAMES = ['start', 'go', 'count3', 'count2', 'count1', 'restCount3', 'restCount2', 'restCount1', 'half', 'tick', 'down', 'hold', 'up', 'setEnd', 'restEnd', 'fanfare'];

test('SOUNDS ha tutti i suoni previsti', () => {
  for (const n of NAMES) assert.ok(Array.isArray(SOUNDS[n]) && SOUNDS[n].length > 0, 'manca ' + n);
});
test('ogni voce ha timbro, altezza, durata e inizio nei limiti', () => {
  for (const [name, voices] of Object.entries(SOUNDS)) {
    for (const v of voices) {
      assert.ok(['bell', 'wood', 'beep', 'kick'].includes(v.kind), name + ': timbro');
      assert.ok(v.freq >= 150 && v.freq <= 4000, name + ': frequenza');
      assert.ok(v.dur >= 0.02 && v.dur <= 1.5, name + ': durata');
      assert.ok(v.at >= 0 && v.at + v.dur <= 2.5, name + ': inizio e fine');
    }
  }
});
test('ogni segnale che gli eventi del player possono produrre esiste in SOUNDS', () => {
  const evs = [{ type: 'workStart' }, { type: 'half' }, { type: 'rep' }, { type: 'setEnd' }, { type: 'restEnd' }, { type: 'done' },
    ...['down', 'hold', 'up'].map(phase => ({ type: 'repPhase', phase })),
    ...['work', 'rest'].flatMap(phase => [3, 2, 1].map(n => ({ type: 'last3', phase, n })))];
  for (const e of evs) { const c = cueForEvent(e); assert.ok(c && SOUNDS[c], JSON.stringify(e) + ' → ' + c); }
});
test('i suoni di inizio sono motivetti: cassa, almeno 3 note che salgono, chiusura sulla più acuta', () => {
  for (const name of ['start', 'go']) {
    const v = SOUNDS[name];
    assert.ok(v.some(x => x.kind === 'kick'), name + ': cassa');
    const notes = v.filter(x => x.kind === 'bell' || x.kind === 'beep').sort((a, b) => a.at - b.at);
    assert.ok(new Set(notes.map(x => x.freq)).size >= 3, name);
    assert.equal(notes[notes.length - 1].freq, Math.max(...notes.map(x => x.freq)), name + ': finisce in alto');
  }
  assert.ok(Math.max(...SOUNDS.go.map(x => x.at + x.dur)) <= 1, 'il via resta breve');
});
test('il conto alla rovescia sale: count1 più acuto di count3, lo stesso nel recupero', () => {
  const top = n => Math.max(...SOUNDS[n].map(v => v.freq));
  assert.ok(top('count1') > top('count2') && top('count2') > top('count3'));
  assert.ok(top('restCount1') > top('restCount2') && top('restCount2') > top('restCount3'));
});
test('giù è più basso di su; la vibrazione è definita solo per suoni che esistono', () => {
  assert.ok(SOUNDS.down[0].freq < SOUNDS.up[0].freq);
  for (const k of Object.keys(VIBRATION)) assert.ok(SOUNDS[k], 'vibrazione senza suono: ' + k);
});
