// Tabella dei suoni: ogni suono è una lista di "voci" sintetizzate (nessun file audio).
// gain: moltiplicatore del livello base (può superare 1: le voci brevi hanno bisogno di più energia per sentirsi quanto le campane).
// kind: 'bell' (campana), 'wood' (legno), 'beep' (bip morbido), 'kick' (colpo di cassa); freq in Hz; dur e at (inizio) in secondi; gain 0–1 opzionale.

const bell = (freq, at, dur, gain = 1) => ({ kind: 'bell', freq, at, dur, gain });
const beep = (freq, at, dur, gain = 1) => ({ kind: 'beep', freq, at, dur, gain });
const wood = (freq, at, dur, gain = 1) => ({ kind: 'wood', freq, at, dur, gain });

const kick = (at, gain = 1) => ({ kind: 'kick', freq: 170, at, dur: 0.18, gain });

export const SOUNDS = {
  // "Inizia sessione": il motivetto dell'app (sol-do-mi-sol, pausa, do in alto con scintillio)
  start: [kick(0, 4), beep(392, 0, 0.1, 2.6), beep(523, 0.1, 0.1, 2.6), beep(659, 0.2, 0.1, 2.6), kick(0.3, 3), beep(784, 0.3, 0.14, 2.6),
    kick(0.56, 4), bell(784, 0.56, 0.6, 0.8), bell(1047, 0.56, 0.9), bell(1319, 0.62, 0.8, 0.7), bell(1568, 0.68, 0.7, 0.5)],
  go: [kick(0, 4.5), beep(523, 0, 0.09, 3), beep(784, 0.08, 0.09, 3), kick(0.16, 3), bell(1047, 0.16, 0.6, 1.2), bell(1568, 0.24, 0.5, 0.6)],   // il "via": colpo e scatto verso l'alto
  count3: [wood(900, 0, 0.06, 2), beep(660, 0, 0.12, 3)],               // ultimi 3 secondi: salgono di altezza, con un battito
  count2: [wood(1100, 0, 0.06, 2), beep(784, 0, 0.12, 3)],
  count1: [wood(1300, 0, 0.06, 2), kick(0, 2.5), beep(988, 0, 0.18, 3)],
  restCount3: [bell(660, 0, 0.25, 2)],                                  // nel recupero: stessa altezza, timbro di campana morbida
  restCount2: [bell(784, 0, 0.25, 2)],
  restCount1: [bell(988, 0, 0.3, 2)],
  half: [bell(880, 0, 0.3, 1.8)],                                       // metà di una serie a tempo
  tick: [wood(1200, 0, 0.06, 3.2)],                                     // fine ripetizione
  down: [beep(392, 0, 0.09, 2.5)],                                      // scendi / tieni / sali: tre altezze
  hold: [beep(523, 0, 0.06, 2.2)],
  up: [beep(659, 0, 0.09, 2.5)],
  setEnd: [bell(988, 0, 0.18), bell(1319, 0.09, 0.8), bell(1976, 0.09, 0.35, 0.4)],   // "moneta": serie portata a casa
  restEnd: [kick(0, 3), bell(659, 0, 0.2), bell(880, 0.08, 0.2), bell(1109, 0.16, 0.2), bell(1319, 0.24, 0.6)],   // scaletta che porta al "via"
  fanfare: [bell(523, 0, 0.4), bell(659, 0.1, 0.4), bell(784, 0.2, 0.4), bell(523, 0.35, 1.2), bell(659, 0.35, 1.2), bell(784, 0.35, 1.2), bell(1047, 0.35, 1.2)],
};

/** Vibrazione (ms) per i suoni che ne hanno una. */
export const VIBRATION = {
  start: [50, 50, 50, 50, 50, 110, 140], go: [60, 40, 110], count3: [40], count2: [40], count1: [40],
  setEnd: [200, 100, 200], restEnd: [150], fanfare: [100, 50, 100, 50, 300],
};
