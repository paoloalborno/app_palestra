import { ex, MAT, stand, lie, quad, FEET_DOWN } from './helpers.js';
import { makePose } from '../../figure/skeleton.js';

export const WARMUP = [
  ex({
    id: 'gatto-cammello', name: 'Gatto-cammello', group: 'warmup', mode: 'reps', tags: [], muscles: ['back', 'core'], tempo: [3, 1, 3],
    cues: ['Mani sotto le spalle e ginocchia sotto le anche.', 'Inspira: petto in avanti e in alto, sguardo avanti (cammello).', 'Espira: arrotonda la schiena e guarda verso l\'ombelico (gatto).'],
    mistakes: ['Muovere solo il collo: il movimento deve partire dalla schiena.'],
    figure: { view: 'side', label: 'Gatto-cammello', highlight: ['back', 'core'], props: [MAT],
      arrows: [{ from: [130, 58], to: [130, 70] }],
      poses: [quad(80, { neck: 60 }), quad(72, { neck: -35 })] },
  }),
  ex({
    id: 'cerchi-spalle', name: 'Cerchi con le braccia', group: 'warmup', mode: 'time', tags: [], muscles: ['shoulders'],
    cues: ['In piedi, braccia tese lungo i fianchi.', 'Disegna cerchi lenti e ampi: 15 secondi avanti e 15 indietro.', 'Collo lungo: le spalle non salgono verso le orecchie.'],
    mistakes: ['Fare cerchi piccoli e veloci: devono essere ampi e controllati.'],
    figure: { view: 'side', label: 'Cerchi con le braccia', highlight: ['shoulders'], props: [],
      arrows: [{ from: [128, 40], to: [128, 18] }],
      poses: [stand({ arm: { shoulder: 0 } }), stand({ arm: { shoulder: 90 } }), stand({ arm: { shoulder: 175 } })] },
  }),
  ex({
    id: 'libro-aperto', name: 'Apertura toracica a quattro zampe', group: 'warmup', mode: 'reps', perSide: true, tags: [], muscles: ['back', 'shoulders'], tempo: [2, 1, 2],
    cues: ['A quattro zampe, una mano dietro la testa, l\'altra ben appoggiata.', 'Apri il gomito verso il soffitto ruotando il busto, lo sguardo segue il gomito.', 'Torna lentamente e porta il gomito verso l\'altro braccio.'],
    mistakes: ['Spingere con il collo o le spalle: ruota il busto, i fianchi restano fermi.'],
    figure: { view: 'side', label: 'Apertura toracica', highlight: ['back', 'shoulders'], props: [MAT],
      arrows: [{ from: [118, 50], to: [118, 30] }],
      poses: [quad(80, { R: { shoulder: 80, elbow: 146 } }), quad(80, { R: { shoulder: 260, elbow: -135 } })] },
  }),
  ex({
    id: 'angeli-pavimento', name: 'Angeli sul pavimento', group: 'warmup', mode: 'reps', tags: [], muscles: ['shoulders', 'back'], tempo: [3, 1, 3],
    cues: ['Sdraiato sulla schiena, ginocchia piegate e piedi a terra.', 'Porta le braccia sopra la testa facendole scivolare sul pavimento.', 'La schiena resta appoggiata: non inarcare la zona lombare.'],
    mistakes: ['Inarcare la schiena per arrivare più in alto: ferma il movimento prima.'],
    figure: { view: 'side', label: 'Angeli sul pavimento', highlight: ['shoulders', 'back'], props: [MAT],
      arrows: [{ from: [85, 80], to: [55, 80] }],
      poses: [lie({ leg: FEET_DOWN, arm: { shoulder: 0 } }), lie({ leg: FEET_DOWN, arm: { shoulder: 90 } }), lie({ leg: FEET_DOWN, arm: { shoulder: 175 } })] },
  }),
  ex({
    id: 'marcia-sul-posto', name: 'Marcia sul posto', group: 'warmup', mode: 'time', tags: [], muscles: ['quads', 'glutes'],
    cues: ['Solleva le ginocchia alternando, senza saltare: un piede è sempre a terra.', 'Braccia opposte alle gambe, come quando cammini.', 'Schiena dritta e respiro regolare.'],
    mistakes: ['Saltellare: il riscaldamento deve restare silenzioso e a basso impatto.'],
    figure: { view: 'side', label: 'Marcia sul posto', highlight: ['quads'], props: [],
      poses: [stand({ R: { hip: 85, knee: 90, shoulder: -25, elbow: 80 }, L: { shoulder: 35, elbow: 80 } }),
              stand({ L: { hip: 85, knee: 90, shoulder: -25, elbow: 80 }, R: { shoulder: 35, elbow: 80 } })] },
  }),
  ex({
    id: 'cerchi-anca', name: 'Cerchi con il bacino', group: 'warmup', mode: 'time', tags: [], muscles: ['core', 'glutes'],
    cues: ['Piedi un po\' più larghi delle spalle, mani sui fianchi.', 'Disegna cerchi ampi con il bacino: 15 secondi per verso.', 'Le spalle restano ferme, si muove solo il bacino.'],
    mistakes: ['Muovere tutto il busto invece del bacino.'],
    figure: { view: 'front', label: 'Cerchi con il bacino', highlight: ['core', 'glutes'], props: [],
      poses: [stand({ root: [96, 61], torso: -8, arm: { shoulder: 35, elbow: -55 }, leg: { hip: 9 } }),
              stand({ root: [104, 61], torso: 8, arm: { shoulder: 35, elbow: -55 }, leg: { hip: 9 } })], },
  }),
  ex({
    id: 'attivazione-glutei', name: 'Attivazione dei glutei (ponte corto)', group: 'warmup', mode: 'reps', tags: [], muscles: ['glutes'], tempo: [2, 1, 2],
    cues: ['Sdraiato, piedi a terra vicini ai glutei, braccia lungo i fianchi.', 'Spingi sui talloni e solleva il bacino di pochi centimetri.', 'Stringi i glutei in alto, poi scendi lentamente.'],
    mistakes: ['Inarcare la schiena: la spinta viene dai glutei, non dalla zona lombare.'],
    figure: { view: 'side', label: 'Ponte corto', highlight: ['glutes'], props: [MAT],
      arrows: [{ from: [122, 84], to: [122, 72] }],
      poses: [lie({ leg: FEET_DOWN, arm: { shoulder: 0 } }),
              makePose({ root: [122, 90], torso: -100, arm: { shoulder: 0 }, leg: { hip: 20, knee: 100, ankle: 0 } })] },
  }),
];
