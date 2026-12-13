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
          second: [R('rematore-un-braccio', 2, [10, 12], 60, 3), R('ytw-prono', 2, [8, 10], 45, 1), R('alzate-posteriori', 2, [10, 12], 60, 2), R('curl-bicipiti', 3, [8, 12], 60, 3), R('curl-martello', 2, [10, 12], 45, 3)],
          cooldown: [T('stretch-quadricipiti', 2, 30, 10), T('stretch-glutei', 2, 30, 10), T('stretch-schiena', 1, 40, 0)],
        } },
    ],
  },
  ROSPOLA: {
    id: 'ciclo-1', profile: 'ROSPOLA',
    sessions: [
      { id: 'A', title: 'Glutei, gambe e core', dumbbellPart: 'second',
        blocks: {
          warmup: [T('marcia-sul-posto', 2, 60, 15), T('cerchi-anca', 2, 40, 15), R('attivazione-glutei', 2, [10, 12], 20)],
          first: [R('donkey-kick', 2, [12, 15], 20), R('fire-hydrant', 2, [12, 15], 20), T('marcia-veloce', 2, 40, 15), T('mountain-climber', 2, 40, 15), T('squat-raggiungimento', 2, 40, 15),
                  T('plank', 2, 30, 30), R('bicycle-crunch', 2, [12, 16], 30), R('alzate-gambe', 2, [10, 12], 30)],
          second: [R('squat-goblet', 3, [12, 15], 45, 4), R('ponte-glutei', 3, [12, 15], 45, 4), R('affondo-indietro', 2, [10, 12], 45, 3), R('stacco-rumeno', 3, [12, 15], 45, 4)],
          cooldown: [T('stretch-quadricipiti', 2, 30, 10), T('stretch-glutei', 2, 30, 10), T('posizione-bambino', 1, 45, 0)],
        } },
      { id: 'B', title: 'Braccia, spalle, schiena e gambe', dumbbellPart: 'first',
        blocks: {
          warmup: [T('marcia-sul-posto', 2, 60, 15), T('cerchi-spalle', 2, 40, 15), T('cerchi-anca', 2, 40, 15)],
          first: [R('squat-sumo', 3, [12, 15], 45, 4), R('rematore-due-manubri', 3, [12, 15], 45, 3), R('shoulder-press-seduto', 3, [12, 15], 45, 2), R('curl-bicipiti', 2, [12, 15], 45, 2), R('kickback-tricipiti', 2, [12, 15], 45, 2)],
          second: [R('piegamenti', 3, [8, 12], 45), R('affondo-bulgaro', 2, [10, 12], 45), T('marcia-veloce', 2, 40, 15), T('mountain-climber', 2, 40, 15), T('squat-raggiungimento', 2, 40, 15),
                   R('dead-bug', 2, [8, 10], 30), T('plank-laterale', 2, 25, 20), R('russian-twist', 2, [16, 20], 30)],
          cooldown: [T('stretch-petto', 2, 30, 10), T('stretch-schiena', 1, 40, 0), T('posizione-bambino', 1, 45, 0)],
        } },
    ],
  },
};
