import { ex, MAT, stand, lie, quad, FEET_DOWN } from './helpers.js';
import { makePose } from '../../figure/skeleton.js';

const plank = (t, o = {}) => makePose({ torso: t, arm: { shoulder: t, elbow: 90 }, ground: 'hands', ...o });
const TABLETOP = { hip: 90, knee: 90, ankle: 0 };

export const CORE = [
  ex({
    id: 'chin-tuck', name: 'Chin tuck (mento rientrato)', group: 'core', mode: 'reps', tags: ['neck-safe'], muscles: ['neck'], tempo: [2, 3, 2],
    cues: ['Sdraiato sulla schiena, ginocchia piegate, testa appoggiata.', 'Porta il mento leggermente verso la gola, come a fare il doppio mento, senza alzare la testa.', 'Mantieni 3 secondi e rilascia: non forzare il collo, il movimento è piccolo e senza fatica.'],
    mistakes: ['Non forzare il collo e non sollevare la testa dal pavimento: deve essere un movimento lieve.'],
    easier: 'Fallo con un asciugamano arrotolato sotto la nuca.', harder: null,
    figure: { view: 'side', label: 'Chin tuck', highlight: ['neck'], props: [MAT],
      guides: [{ from: [60, 96], to: [86, 96] }],
      arrows: [{ from: [64, 84], to: [72, 90] }],
      poses: [lie({ leg: FEET_DOWN, neck: -12 }), lie({ leg: FEET_DOWN, neck: 10 })] },
  }),
  ex({
    id: 'plank', name: 'Plank sugli avambracci', group: 'core', mode: 'time', tags: [], muscles: ['core', 'shoulders'],
    cues: ['Gomiti sotto le spalle, avambracci a terra, punte dei piedi appoggiate.', 'Corpo in linea retta da testa a talloni: contrai addome e glutei.', 'Sguardo a terra, respira senza trattenere il fiato.'],
    mistakes: ['Bacino che cede o sale: il corpo resta una linea retta.'],
    easier: 'Appoggia le ginocchia a terra.', harder: 'Solleva un piede per volta.',
    figure: { view: 'side', label: 'Plank', highlight: ['core', 'shoulders'], props: [MAT],
      guides: [{ from: [50, 96], to: [150, 85] }],
      poses: [plank(84), plank(84, { neck: 8 })] },
  }),
  ex({
    id: 'dead-bug', name: 'Dead bug', group: 'core', mode: 'reps', perSide: true, tags: [], muscles: ['core'], tempo: [2, 1, 2],
    cues: ['Sdraiato, braccia verso il soffitto e cosce verticali con ginocchia a 90°.', 'Allunga insieme un braccio dietro la testa e la gamba opposta, lentamente.', 'La zona lombare resta schiacciata a terra per tutto il movimento.'],
    mistakes: ['Inarcare la schiena quando allunghi: accorcia il movimento.'],
    easier: 'Muovi solo le gambe, braccia al soffitto.', harder: 'Aggiungi un manubrio leggero per mano.',
    figure: { view: 'side', label: 'Dead bug', highlight: ['core'], props: [MAT],
      arrows: [{ from: [92, 60], to: [70, 80] }],
      poses: [lie({ arm: { shoulder: 90 }, leg: TABLETOP }),
              lie({ arm: { shoulder: 90 }, leg: TABLETOP, R: { shoulder: 175 }, L: { hip: 15, knee: 0 } })] },
  }),
  ex({
    id: 'crunch-lento', name: 'Crunch lento', group: 'core', mode: 'reps', tags: [], muscles: ['core'], tempo: [3, 1, 2],
    cues: ['Sdraiato, ginocchia piegate e piedi a terra, mani incrociate sul petto.', 'Solleva solo le spalle di pochi centimetri espirando.', 'Scendi lentamente in 3 secondi senza appoggiare di colpo la testa.'],
    mistakes: ['Tirare il collo con le mani: il movimento viene dall\'addome.'],
    easier: 'Mani lungo i fianchi e salita più corta.', harder: 'Mani dietro la testa, pausa di 2 secondi in alto.',
    figure: { view: 'side', label: 'Crunch lento', highlight: ['core'], props: [MAT],
      arrows: [{ from: [84, 78], to: [90, 64] }],
      poses: [lie({ leg: FEET_DOWN, arm: { shoulder: 40, elbow: 130 } }),
              // l'angolo dell'anca è relativo al busto: +22° di busto = +22° di anca per tenere ferme le gambe
              lie({ torso: -68, neck: 16, leg: { ...FEET_DOWN, hip: 72 }, arm: { shoulder: 40, elbow: 130 } })] },
  }),
  ex({
    id: 'plank-laterale', name: 'Plank laterale', group: 'core', mode: 'time', perSide: true, tags: [], muscles: ['core'],
    cues: ['Di lato, appoggiato a una mano sotto la spalla e ai piedi sovrapposti.', 'Solleva il bacino in modo che il corpo sia una linea retta.', 'Braccio libero verso il soffitto, respira regolare.'],
    mistakes: ['Bacino che cade verso il pavimento o spalla che affonda.'],
    easier: 'Appoggia il ginocchio inferiore a terra.', harder: 'Solleva la gamba superiore.',
    figure: { view: 'front', label: 'Plank laterale', highlight: ['core'], props: [MAT],
      guides: [{ from: [60, 90], to: [150, 98] }],
      poses: [makePose({ torso: -84, arm: { shoulder: -84 }, L: { shoulder: 96 }, ground: 'hands', view: 'front' }),
              makePose({ torso: -78, arm: { shoulder: -78 }, L: { shoulder: 102 }, ground: 'hands', view: 'front' })] },
  }),
  ex({
    id: 'alzate-gambe', name: 'Alzate di gambe da sdraiato', group: 'core', mode: 'reps', tags: [], muscles: ['core'], tempo: [3, 1, 3],
    cues: ['Sdraiato, mani sotto i glutei, gambe tese vicino al pavimento.', 'Solleva le gambe fino alla verticale, controllando la salita.', 'Scendi lentamente: la schiena non si stacca dal pavimento.'],
    mistakes: ['Far cadere le gambe e inarcare la schiena: fermati prima di perdere il controllo.'],
    easier: 'Ginocchia piegate a 90°.', harder: 'Scendi fino a 5 cm dal pavimento senza toccarlo.',
    figure: { view: 'side', label: 'Alzate di gambe', highlight: ['core'], props: [MAT],
      arrows: [{ from: [150, 80], to: [125, 46] }],
      poses: [lie({ arm: { shoulder: 0 }, leg: { hip: 8, knee: 0 } }), lie({ arm: { shoulder: 0 }, leg: { hip: 88, knee: 0 } })] },
  }),
  ex({
    id: 'bicycle-crunch', name: 'Bicycle crunch', group: 'core', mode: 'reps', tags: [], muscles: ['core'], tempo: [1, 0, 1],
    cues: ['Sdraiato, mani leggere dietro la testa, spalle sollevate.', 'Porta un ginocchio verso il petto mentre l\'altra gamba si allunga, ruotando il busto.', 'Movimento lento e controllato, il gomito cerca il ginocchio opposto.'],
    mistakes: ['Tirare la testa con le mani: i gomiti restano aperti.'],
    easier: 'Tieni le spalle appoggiate e muovi solo le gambe.', harder: null,
    figure: { view: 'side', label: 'Bicycle crunch', highlight: ['core'], props: [MAT],
      arrows: [{ from: [130, 78], to: [112, 70] }],
      poses: [lie({ torso: -66, neck: 14, arm: { shoulder: 120, elbow: 130 }, R: { hip: 95, knee: 95 }, L: { hip: 20, knee: 0 } }),
              lie({ torso: -66, neck: 14, arm: { shoulder: 120, elbow: 130 }, L: { hip: 95, knee: 95 }, R: { hip: 20, knee: 0 } })] },
  }),
  ex({
    id: 'russian-twist', name: 'Russian twist', group: 'core', mode: 'reps', tags: [], muscles: ['core'], tempo: [1, 0, 1],
    cues: ['Seduto con il busto un po\' inclinato indietro e i piedi leggermente sollevati.', 'Ruota il busto da un lato all\'altro portando le mani vicino al fianco.', 'Schiena dritta, petto aperto, movimento lento.'],
    mistakes: ['Muovere solo le braccia: ruota il busto.', 'Curvare la schiena indietro: mantienila lunga.'],
    easier: 'Tieni i piedi a terra.', harder: 'Aggiungi un manubrio leggero tra le mani.',
    figure: { view: 'side', label: 'Russian twist', highlight: ['core'], props: [MAT],
      arrows: [{ from: [110, 54], to: [124, 64] }],
      poses: [makePose({ root: [90, 92], torso: -32, arm: { shoulder: 92, elbow: 10 }, leg: { hip: 93, knee: 40, ankle: 0 }, ground: 'body' }),
              makePose({ root: [90, 92], torso: -32, arm: { shoulder: 40, elbow: 40 }, leg: { hip: 93, knee: 40, ankle: 0 }, ground: 'body' })] },
  }),
];
