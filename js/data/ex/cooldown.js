import { ex, MAT, stand, lie, FEET_DOWN } from './helpers.js';
import { makePose } from '../../figure/skeleton.js';

const kneel = (o = {}) => makePose({ root: [100, 77], torso: 0, leg: { hip: 0, knee: 90, ankle: 90 }, ground: 'feet', ...o });

export const COOLDOWN = [
  ex({
    id: 'stretch-petto', name: 'Allungamento del petto', group: 'cooldown', mode: 'time', tags: [], muscles: ['chest', 'shoulders'],
    cues: ['In piedi, porta le mani dietro la schiena intrecciandole se riesci.', 'Allontana le braccia dalla schiena e apri il petto, scapole indietro e in basso.', 'Respira lentamente, senza inarcare la zona lombare.'],
    mistakes: ['Alzare le spalle verso le orecchie.'],
    figure: { view: 'side', label: 'Allungamento del petto', highlight: ['chest'], props: [],
      arrows: [{ from: [84, 56], to: [68, 64] }],
      poses: [stand({ arm: { shoulder: 0 } }), stand({ torso: -4, arm: { shoulder: -62 } })] },
  }),
  ex({
    id: 'stretch-collo', name: 'Allungamento laterale del collo', group: 'cooldown', mode: 'time', perSide: true, tags: ['neck-safe'], muscles: ['neck'],
    cues: ['In piedi o seduto, schiena dritta, spalle rilassate.', 'Inclina lentamente l\'orecchio verso la spalla, senza spingere con la mano.', 'Fermati appena senti una tensione lieve: nessun dolore, 20 secondi per lato.'],
    mistakes: ['Tirare la testa con la mano o alzare la spalla opposta.'],
    easier: null, harder: null,
    figure: { view: 'front', label: 'Collo laterale', highlight: ['neck'], props: [],
      poses: [stand({ arm: { shoulder: 6 }, leg: { hip: 4 } }), stand({ neck: 22, arm: { shoulder: 6 }, leg: { hip: 4 } })] },
  }),
  ex({
    id: 'posizione-bambino', name: 'Posizione del bambino', group: 'cooldown', mode: 'time', tags: [], muscles: ['back', 'glutes'],
    cues: ['Siediti sui talloni e porta il busto in avanti sulle cosce.', 'Braccia tese in avanti sul pavimento, fronte appoggiata o vicina a terra.', 'Respira nella schiena, rilassa le spalle.'],
    mistakes: ['Sollevare i glutei dai talloni per forzare: resta comodo.'],
    easier: 'Metti un cuscino tra glutei e talloni.', harder: null,
    figure: { view: 'side', label: 'Posizione del bambino', highlight: ['back'], props: [MAT],
      arrows: [{ from: [110, 70], to: [130, 80] }],
      poses: [kneel({ arm: { shoulder: 0 } }), makePose({ root: [84, 87], torso: 100, arm: { shoulder: 180 }, leg: { hip: 160, knee: 150, ankle: 90 } })] },
  }),
  ex({
    id: 'stretch-quadricipiti', name: 'Allungamento dei quadricipiti', group: 'cooldown', mode: 'time', perSide: true, tags: ['wall'], muscles: ['quads'],
    cues: ['In piedi, una mano al muro o a una sedia per l\'equilibrio.', 'Piega il ginocchio e porta il tallone verso il gluteo, tenendolo con la mano.', 'Ginocchia vicine e bacino in avanti: senti l\'allungamento davanti alla coscia.'],
    mistakes: ['Inarcare la schiena invece di spingere il bacino in avanti.'],
    easier: 'Usa un asciugamano attorno alla caviglia.', harder: null,
    figure: { view: 'side', label: 'Quadricipiti', highlight: ['quads'], props: [{ type: 'wall', at: [132, 0] }],
      poses: [stand({ L: { shoulder: 85 }, R: { shoulder: 0 } }),
              stand({ L: { shoulder: 85 }, R: { shoulder: -20, hip: -3, knee: 150 } })] },
  }),
  ex({
    id: 'stretch-glutei', name: 'Ginocchio al petto (glutei)', group: 'cooldown', mode: 'time', perSide: true, tags: [], muscles: ['glutes'],
    cues: ['Sdraiato sulla schiena, porta un ginocchio verso il petto.', 'Abbraccia lo stinco con le mani e avvicina piano il ginocchio al petto.', 'L\'altra gamba resta rilassata, 30 secondi per lato.'],
    mistakes: ['Sollevare la testa e le spalle: restano appoggiate.'],
    figure: { view: 'side', label: 'Glutei', highlight: ['glutes'], props: [MAT],
      poses: [lie({ leg: FEET_DOWN, arm: { shoulder: 0 } }),
              lie({ L: FEET_DOWN, R: { hip: 120, knee: 130 }, arm: { shoulder: 60, elbow: 20 } })] },
  }),
  ex({
    id: 'stretch-schiena', name: 'Piegamento in avanti', group: 'cooldown', mode: 'time', tags: [], muscles: ['back', 'hamstrings'],
    cues: ['In piedi, ginocchia morbide, lascia scendere il busto in avanti.', 'Testa e braccia pesanti, mani verso gli stinchi.', 'Risali lentamente, una vertebra alla volta.'],
    mistakes: ['Bloccare le ginocchia o rimbalzare: la posizione è rilassata.'],
    figure: { view: 'side', label: 'Piegamento in avanti', highlight: ['back', 'hamstrings'], props: [],
      arrows: [{ from: [118, 46], to: [126, 66] }],
      poses: [stand({ arm: { shoulder: 0 } }), stand({ torso: 115, arm: { shoulder: 115 }, leg: { hip: 115, knee: 12 } })] },
  }),
];
