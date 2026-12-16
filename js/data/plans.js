// Schede del ciclo 1 (4 settimane). Una sola coppia di manubri: in ogni parte ce l'ha un solo profilo.
// startKg non nullo = l'esercizio si fa con i manubri (solo nella parte "dumbbellPart").
// Modello e regole in js/data/schema.js; le durate sono controllate da tests/data.test.js.

const R = (exerciseId, sets, reps, restSec, startKg = null) => ({ exerciseId, sets, reps, restSec, startKg });
const T = (exerciseId, sets, seconds, restSec) => ({ exerciseId, sets, seconds, restSec, startKg: null });

const TOPINO_WARMUP = [R('gatto-cammello', 2, [6, 8], 15), T('cerchi-spalle', 2, 30, 10), R('libro-aperto', 2, [6, 6], 15), R('angeli-pavimento', 2, [6, 8], 15)];

export const PLANS = {
  TOPINO: {
    id: 'ciclo-1', profile: 'TOPINO',
    sessions: [
      { id: 'A', title: 'Petto, spalle e tricipiti', dumbbellPart: 'first',
        blocks: {
          warmup: TOPINO_WARMUP,
          first: [R('floor-press', 3, [8, 12], 75, 3), R('alzate-laterali', 3, [10, 12], 60, 2), R('shoulder-press-seduto', 3, [8, 10], 75, 3), R('tricipiti-sopra-testa', 3, [10, 12], 60, 2)],
          second: [R('piegamenti', 3, [6, 10], 75), R('dip-sedia', 3, [6, 10], 75), R('chin-tuck', 2, [8, 10], 20), T('plank', 3, 30, 30), R('dead-bug', 3, [8, 8], 30)],
          cooldown: [T('stretch-petto', 2, 30, 10), T('stretch-collo', 2, 20, 10), T('posizione-bambino', 1, 45, 0)],
        } },
      { id: 'B', title: 'Schiena, braccia e gambe', dumbbellPart: 'second',
        blocks: {
          warmup: TOPINO_WARMUP,
          first: [R('ponte-glutei', 3, [10, 12], 45), R('squat-corpo-libero', 3, [10, 12], 60), R('crunch-lento', 3, [10, 12], 45), T('plank-laterale', 2, 25, 20), R('alzate-gambe', 2, [8, 10], 45)],
          second: [R('rematore-un-braccio', 2, [10, 12], 60, 3), R('ytw-prono', 2, [8, 10], 45), R('alzate-posteriori', 2, [10, 12], 60, 2), R('curl-bicipiti', 3, [8, 12], 60, 3), R('curl-martello', 2, [10, 12], 45, 3)],
          cooldown: [T('stretch-quadricipiti', 2, 30, 10), T('stretch-glutei', 2, 30, 10), T('stretch-schiena', 1, 40, 0)],
        } },
    ],
  },
  // Richiesta del 16/12/2026: la A (prima della settimana) è solo core, braccia, spalle e schiena,
  // con addominali in preparazione alla danza classica; la B è glutei, fianchi e un po' di gambe.
  ROSPOLA: {
    id: 'ciclo-1', profile: 'ROSPOLA', byWeek: true,
    sessions: [
      { id: 'A', title: 'Core, braccia, spalle e schiena', dumbbellPart: 'second',
        blocks: {
          warmup: TOPINO_WARMUP,
          first: [R('dead-bug', 2, [6, 8], 30), T('plank', 3, 30, 30), T('hollow-hold', 3, 20, 20), T('plank-laterale', 2, 25, 20), T('cento', 2, 40, 30),
                  R('alzate-gambe', 2, [8, 10], 30), R('bird-dog', 2, [6, 8], 20), R('superman', 2, [8, 10], 30)],
          second: [R('rematore-due-manubri', 2, [10, 12], 45, 3), R('piegamenti', 2, [8, 10], 45), R('shoulder-press-seduto', 2, [10, 12], 45, 2), R('alzate-laterali', 2, [10, 12], 45, 2),
                   R('alzate-posteriori', 2, [10, 12], 45, 2), R('ytw-prono', 2, [6, 8], 30), R('curl-bicipiti', 2, [10, 12], 30, 2), R('kickback-tricipiti', 2, [8, 10], 30, 2)],
          cooldown: [T('stretch-petto', 2, 30, 10), T('stretch-schiena', 1, 40, 0), T('posizione-bambino', 1, 45, 0)],
        } },
      { id: 'B', title: 'Glutei, fianchi e gambe', dumbbellPart: 'first',
        blocks: {
          warmup: [T('marcia-sul-posto', 2, 60, 15), T('cerchi-anca', 2, 40, 15), R('attivazione-glutei', 2, [10, 12], 20)],
          first: [R('squat-sumo', 3, [12, 15], 45, 4), R('stacco-rumeno', 3, [12, 15], 45, 4), R('ponte-glutei', 3, [12, 15], 45, 4), R('affondo-indietro', 2, [10, 12], 45, 3)],
          second: [R('ponte-una-gamba', 2, [10, 12], 30), R('abduzione-fianco', 2, [12, 15], 20), R('donkey-kick', 2, [12, 15], 20), R('fire-hydrant', 2, [12, 15], 20), R('abduzione-in-piedi', 2, [8, 10], 20)],
          cooldown: [T('stretch-quadricipiti', 2, 30, 10), T('stretch-glutei', 2, 30, 10), T('posizione-bambino', 1, 45, 0)],
        } },
    ],
  },
};
