// Tabella dei suoni: ogni suono è una lista di "voci" sintetizzate (nessun file audio).
// gain: moltiplicatore del livello base (può superare 1: le voci brevi hanno bisogno di più energia per sentirsi quanto le campane).
// kind: 'bell' (campana), 'wood' (legno), 'beep' (bip morbido); freq in Hz; dur e at (inizio) in secondi; gain 0–1 opzionale.

const bell = (freq, at, dur, gain = 1) => ({ kind: 'bell', freq, at, dur, gain });
const beep = (freq, at, dur, gain = 1) => ({ kind: 'beep', freq, at, dur, gain });
const wood = (freq, at, dur, gain = 1) => ({ kind: 'wood', freq, at, dur, gain });

export const SOUNDS = {
  go: [bell(784, 0, 0.3), bell(1175, 0.12, 0.5)],                       // due note ascendenti
  count3: [beep(660, 0, 0.12, 3.4)],                                    // ultimi 3 secondi: salgono di altezza
  count2: [beep(784, 0, 0.12, 3.4)],
  count1: [beep(988, 0, 0.18, 3.4)],
  restCount3: [bell(660, 0, 0.25, 2)],                                  // nel recupero: stessa altezza, timbro di campana morbida
  restCount2: [bell(784, 0, 0.25, 2)],
  restCount1: [bell(988, 0, 0.3, 2)],
  half: [bell(880, 0, 0.3, 1.8)],                                       // metà di una serie a tempo
  tick: [wood(1200, 0, 0.06, 3.2)],                                     // fine ripetizione
  down: [beep(392, 0, 0.09, 2.5)],                                      // scendi / tieni / sali: tre altezze
  hold: [beep(523, 0, 0.06, 2.2)],
  up: [beep(659, 0, 0.09, 2.5)],
  setEnd: [bell(880, 0, 0.6), bell(1175, 0.12, 0.8)],
  restEnd: [bell(740, 0, 0.25), bell(988, 0.1, 0.25), bell(1319, 0.2, 0.6)],   // arpeggio che porta al "via"
  fanfare: [bell(523, 0, 0.4), bell(659, 0.1, 0.4), bell(784, 0.2, 0.4), bell(523, 0.35, 1.2), bell(659, 0.35, 1.2), bell(784, 0.35, 1.2), bell(1047, 0.35, 1.2)],
};

/** Vibrazione (ms) per i suoni che ne hanno una. */
export const VIBRATION = {
  go: [80], count3: [40], count2: [40], count1: [40],
  setEnd: [200, 100, 200], restEnd: [150], fanfare: [100, 50, 100, 50, 300],
};
