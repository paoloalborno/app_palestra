import { ex, MAT, stand, lie, FEET_DOWN } from './helpers.js';
import { makePose } from '../../figure/skeleton.js';

const BELL = { type: 'dumbbell', at: [0, 0], hand: 'both' };
const sit = (o = {}) => makePose({ root: [96, 78], leg: { hip: 90, knee: 90, ankle: 0 }, ...o });
const SEAT = { type: 'chair', at: [96, 82], flip: true };
/** Busto inclinato in avanti con la schiena piatta, gambe quasi tese (rematori, alzate, kickback). */
const hinge = (o = {}) => stand({ torso: 70, leg: { hip: 70, knee: 15, ankle: 0 }, ...o });

// --- piegamenti: tre livelli, dal più facile ---
const CHAIR_PUSH = { type: 'chair', at: [150, 82] };
const pushIncline = (t, arm) => makePose({ torso: t, arm, leg: { hip: 0, knee: 0, ankle: 30 }, anchor: { joint: 'wrist', side: 'R', at: [142, 80] } });
const pushKnees = (t, hip, arm) => makePose({ torso: t, arm, leg: { hip, knee: 80, ankle: 90 }, anchor: { joint: 'wrist', side: 'R', at: [112, 98] } });
const pushFloor = (t, arm) => makePose({ torso: t, arm, leg: { hip: 0, knee: 0, ankle: 30 }, anchor: { joint: 'wrist', side: 'R', at: [120, 98] } });
const PUSH_HL = ['chest', 'triceps', 'shoulders'];
const pushFig = (label, props, poses) => ({ view: 'side', label, highlight: PUSH_HL, props, arrows: [{ from: [96, 38], to: [96, 52] }], poses });
const FIG_INCL = pushFig('Piegamenti sulla sedia', [CHAIR_PUSH, MAT], [pushIncline(55, { shoulder: 55, elbow: 0 }), pushIncline(62, { shoulder: 17, elbow: 90 })]);
const FIG_KNEES = pushFig('Piegamenti sulle ginocchia', [MAT], [pushKnees(75, 65, { shoulder: 75, elbow: 0 }), pushKnees(88, 78, { shoulder: 43, elbow: 90 })]);
const FIG_FLOOR = pushFig('Piegamenti', [MAT], [pushFloor(73, { shoulder: 73, elbow: 0 }), pushFloor(80, { shoulder: 35, elbow: 90 })]);

export const MAIN_UPPER = [
  ex({
    id: 'floor-press', name: 'Floor press con manubri', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['chest', 'triceps', 'shoulders'], tempo: [3, 1, 1],
    cues: ['Sdraiato sul tappetino, ginocchia piegate, manubri sopra il petto.', 'Scendi finché i gomiti toccano il pavimento, a circa 45° dal corpo.', 'Spingi in alto espirando, senza sbattere i manubri tra loro.'],
    mistakes: ['Gomiti aperti a 90°: stressano le spalle, tienili a 45°.', 'Inarcare la schiena: resta appoggiata al pavimento.'],
    easier: 'Pesi più leggeri, oppure un braccio alla volta.', harder: 'Discesa di 4 secondi o un braccio solo.',
    figure: { view: 'side', label: 'Floor press', highlight: ['chest', 'triceps'], props: [MAT, BELL],
      arrows: [{ from: [92, 84], to: [92, 66] }],
      poses: [lie({ leg: FEET_DOWN, arm: { shoulder: 20, elbow: 70 } }), lie({ leg: FEET_DOWN, arm: { shoulder: 90, elbow: 0 } })] },
  }),
  ex({
    id: 'piegamenti', name: 'Piegamenti', group: 'main', mode: 'reps', tags: ['chair'], muscles: ['chest', 'triceps', 'core', 'shoulders'], tempo: [3, 1, 1],
    cues: ['Mani sotto le spalle (sulla sedia, sulle ginocchia o a terra: parti dal livello più facile).', 'Corpo in linea retta e addome contratto: scendi fino a un palmo dal supporto.', 'Spingi e torna su espirando, gomiti a circa 45° dal corpo.'],
    mistakes: ['Bacino che cede o sale: il corpo resta una linea retta.', 'Gomiti larghi a 90° rispetto al busto.'],
    easier: 'Alza ancora il supporto: sedia contro il muro, ben ferma.', harder: 'Passa al livello successivo: dalle ginocchia al pavimento.',
    variants: [{ id: 'inclinati-sedia', name: 'Inclinati sulla sedia', figure: FIG_INCL }, { id: 'ginocchia', name: 'Sulle ginocchia', figure: FIG_KNEES }, { id: 'standard', name: 'Standard', figure: FIG_FLOOR }],
    figure: FIG_INCL,
  }),
  ex({
    id: 'alzate-laterali', name: 'Alzate laterali', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['shoulders'], tempo: [3, 1, 1],
    cues: ['In piedi, manubri lungo i fianchi, gomiti appena piegati.', 'Solleva le braccia di lato fino all\'altezza delle spalle, non oltre.', 'Scendi lentamente in 3 secondi, senza dondolare con il busto.'],
    mistakes: ['Usare lo slancio del busto: riduci il peso.', 'Alzare le spalle verso le orecchie.'],
    easier: 'Pesi più leggeri o un braccio alla volta.', harder: 'Pausa di 2 secondi in alto.',
    figure: { view: 'front', label: 'Alzate laterali', highlight: ['shoulders'], props: [BELL],
      arrows: [{ from: [136, 42], to: [150, 30] }, { from: [64, 42], to: [50, 30] }],
      poses: [stand({ view: 'front', arm: { shoulder: 8 }, leg: { hip: 4 } }), stand({ view: 'front', arm: { shoulder: 88 }, leg: { hip: 4 } })] },
  }),
  ex({
    id: 'shoulder-press-seduto', name: 'Shoulder press seduto', group: 'main', mode: 'reps', tags: ['dumbbell', 'chair'], muscles: ['shoulders', 'triceps'], tempo: [3, 1, 1],
    cues: ['Seduto su una sedia stabile, schiena dritta, manubri all\'altezza delle spalle.', 'Spingi in alto fino quasi a tendere le braccia, senza bloccare i gomiti.', 'Scendi lentamente fino all\'altezza delle orecchie.'],
    mistakes: ['Inarcare la schiena spingendo: addome contratto.', 'Gomiti troppo indietro: restano un po\' davanti al corpo.'],
    easier: 'Un braccio alla volta.', harder: 'Discesa di 4 secondi.',
    figure: { view: 'side', label: 'Shoulder press', highlight: ['shoulders', 'triceps'], props: [SEAT, BELL],
      arrows: [{ from: [112, 40], to: [112, 18] }],
      poses: [sit({ arm: { shoulder: 30, elbow: 150 } }), sit({ arm: { shoulder: 170, elbow: 10 } })] },
  }),
  ex({
    id: 'tricipiti-sopra-testa', name: 'Estensioni tricipiti sopra la testa', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['triceps'], tempo: [3, 1, 1],
    cues: ['In piedi. Prima controlla che le ghiere dei pesi siano ben strette, poi tieni un manubrio con due mani, a coppa sotto il disco superiore, braccia tese in alto.', 'Piega i gomiti portando il manubrio dietro la testa, gomiti vicini alle orecchie, senza spingere il mento in avanti.', 'Estendi le braccia espirando, senza muovere le spalle. Se senti il collo tirare, fermati e appoggia il manubrio.'],
    mistakes: ['Gomiti che si aprono: restano stretti vicino alla testa.', 'Inarcare la schiena: addome contratto.'],
    easier: 'Manubrio più leggero o un braccio solo.', harder: 'Discesa di 4 secondi.',
    figure: { view: 'side', label: 'Tricipiti sopra la testa', highlight: ['triceps'], props: [BELL],
      arrows: [{ from: [96, 28], to: [86, 44] }],
      poses: [stand({ arm: { shoulder: 180, elbow: 150 } }), stand({ arm: { shoulder: 180, elbow: 0 } })] },
  }),
  ex({
    id: 'dip-sedia', name: 'Dip su sedia', group: 'main', mode: 'reps', tags: ['chair'], muscles: ['triceps', 'chest', 'shoulders'], tempo: [3, 1, 1],
    cues: ['Sedia contro il muro, mani sul bordo con le dita in avanti, gambe piegate e piedi a terra.', 'Scendi piegando i gomiti all\'indietro fino a circa 90°, schiena vicina alla sedia.', 'Spingi in alto estendendo i gomiti, spalle lontane dalle orecchie.'],
    mistakes: ['Sedia non contro il muro: può scivolare.', 'Scendere troppo: ferma i gomiti a 90°, le spalle vanno in sofferenza.'],
    easier: 'Fai metà della discesa.', harder: 'Gambe tese in avanti.',
    figure: { view: 'side', label: 'Dip su sedia', highlight: ['triceps', 'chest'], props: [{ type: 'chair', at: [66, 82], flip: true }, { type: 'wall', at: [48, 0], flip: true }],
      arrows: [{ from: [96, 52], to: [96, 66] }],
      poses: [makePose({ torso: -10, arm: { shoulder: -10, elbow: 0 }, leg: { hip: 100, knee: 90, ankle: 0 }, anchor: { joint: 'wrist', side: 'R', at: [72, 80] } }),
              makePose({ torso: -10, arm: { shoulder: -35, elbow: 90 }, leg: { hip: 110, knee: 67, ankle: 0 }, anchor: { joint: 'wrist', side: 'R', at: [72, 80] } })] },
  }),
  ex({
    id: 'rematore-un-braccio', name: 'Rematore a un braccio', group: 'main', mode: 'reps', perSide: true, tags: ['dumbbell', 'chair'], muscles: ['back', 'biceps'], tempo: [2, 1, 2],
    cues: ['Una mano sulla sedia (contro il muro), schiena piatta, busto quasi parallelo al pavimento.', 'Tira il manubrio verso il fianco portando il gomito in alto e indietro.', 'Scendi lentamente e lascia stirare la schiena, senza ruotare il busto.'],
    mistakes: ['Ruotare il busto per sollevare il peso.', 'Curvare la schiena: guarda il pavimento.'],
    easier: 'Manubrio più leggero.', harder: 'Pausa di 2 secondi in alto.',
    figure: { view: 'side', label: 'Rematore a un braccio', highlight: ['back', 'biceps'], props: [{ type: 'chair', at: [138, 82] }, { type: 'dumbbell', at: [0, 0], hand: 'R' }],
      arrows: [{ from: [90, 90], to: [90, 70] }],
      poses: [makePose({ torso: 80, L: { shoulder: 80 }, R: { shoulder: 80, elbow: 0 }, leg: { hip: 80, knee: 10, ankle: 0 }, anchor: { joint: 'wrist', side: 'L', at: [134, 80] } }),
              makePose({ torso: 80, L: { shoulder: 80 }, R: { shoulder: -5, elbow: 85 }, leg: { hip: 80, knee: 10, ankle: 0 }, anchor: { joint: 'wrist', side: 'L', at: [134, 80] } })] },
  }),
  ex({
    id: 'ytw-prono', name: 'Y-T-W prono', group: 'main', mode: 'reps', tags: ['dumbbell-optional', 'neck-safe'], muscles: ['back', 'shoulders'], tempo: [2, 2, 2],
    cues: ['Prono sul tappetino, fronte appoggiata, braccia in avanti a Y, a mani libere (senza pesi).', 'Solleva le braccia dal pavimento stringendo le scapole, senza alzare il collo.', 'Ripeti con le braccia a T e a W, lentamente.'],
    mistakes: ['Sollevare la testa: il collo resta lungo e fermo.', 'Aggiungere peso troppo presto: all\'inizio il movimento si fa senza pesi.'],
    easier: 'Movimento più piccolo, braccia più vicine al corpo.', harder: 'Tieni 2 secondi in alto; quando è facile prova con i manubri più leggeri (2 kg).',
    figure: { view: 'side', label: 'Y-T-W', highlight: ['back', 'shoulders'], props: [MAT],
      arrows: [{ from: [150, 90], to: [150, 74] }],
      poses: [makePose({ root: [70, 95], torso: 90, arm: { shoulder: 180 }, leg: { hip: 0, knee: 0, ankle: 90 }, ground: 'body' }),
              makePose({ root: [70, 95], torso: 84, arm: { shoulder: 208 }, leg: { hip: -6, knee: 0, ankle: 90 }, ground: 'body' })] },
  }),
  ex({
    id: 'alzate-posteriori', name: 'Alzate posteriori', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['back', 'shoulders'], tempo: [3, 1, 1],
    cues: ['In piedi, ginocchia morbide, busto inclinato in avanti con la schiena dritta, manubri sotto le spalle.', 'Apri le braccia di lato, come ali, fino all\'altezza delle spalle.', 'Scendi lentamente, collo lungo e sguardo a terra.'],
    mistakes: ['Alzare con lo slancio: riduci il peso.', 'Rialzare il busto durante la serie.'],
    easier: 'Seduto sulla sedia con il busto in avanti.', harder: 'Pausa di 2 secondi in alto.',
    figure: { view: 'side', label: 'Alzate posteriori', highlight: ['back', 'shoulders'], props: [BELL],
      arrows: [{ from: [110, 72], to: [100, 58] }],
      poses: [hinge({ arm: { shoulder: 70, elbow: 0 } }), hinge({ arm: { shoulder: 25, elbow: 0 } })] },
  }),
  ex({
    id: 'curl-bicipiti', name: 'Curl bicipiti', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['biceps'], tempo: [3, 1, 1],
    cues: ['In piedi, gomiti vicini ai fianchi, manubri con i palmi in avanti.', 'Fletti i gomiti portando i manubri verso le spalle.', 'Scendi in 3 secondi senza dondolare con il busto.'],
    mistakes: ['Dondolare per sollevare il peso.', 'Gomiti che vanno in avanti: restano fermi ai fianchi.'],
    easier: 'Un braccio alla volta, da seduto.', harder: 'Discesa di 4 secondi.',
    figure: { view: 'side', label: 'Curl bicipiti', highlight: ['biceps'], props: [BELL],
      arrows: [{ from: [124, 58], to: [124, 38] }],
      poses: [stand({ arm: { shoulder: 0, elbow: 0 } }), stand({ arm: { shoulder: 0, elbow: 140 } })] },
  }),
  ex({
    id: 'curl-martello', name: 'Curl a martello', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['biceps', 'forearms'], tempo: [3, 1, 1],
    cues: ['In piedi, manubri con i palmi rivolti verso il corpo, gomiti ai fianchi.', 'Fletti un gomito alla volta senza ruotare il polso.', 'Scendi lentamente: il busto resta fermo.'],
    mistakes: ['Dondolare con il busto.', 'Ruotare i polsi: i palmi restano verso il corpo.'],
    easier: 'Pesi più leggeri.', harder: 'Discesa di 4 secondi.',
    figure: { view: 'side', label: 'Curl a martello', highlight: ['biceps', 'forearms'], props: [BELL],
      arrows: [{ from: [124, 58], to: [124, 38] }],
      poses: [stand({ R: { shoulder: 0, elbow: 140 }, L: { shoulder: 0, elbow: 0 } }), stand({ R: { shoulder: 0, elbow: 0 }, L: { shoulder: 0, elbow: 140 } })] },
  }),
  ex({
    id: 'rematore-due-manubri', name: 'Rematore con due manubri', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['back', 'biceps'], tempo: [2, 1, 2],
    cues: ['In piedi, ginocchia morbide, busto inclinato in avanti con la schiena piatta.', 'Tira i manubri verso i fianchi, gomiti indietro e scapole che si avvicinano.', 'Scendi lentamente senza arrotondare la schiena.'],
    mistakes: ['Arrotondare la schiena.', 'Tirare con le braccia invece che con la schiena.'],
    easier: 'Un braccio alla volta con appoggio.', harder: 'Pausa di 2 secondi in alto.',
    figure: { view: 'side', label: 'Rematore con due manubri', highlight: ['back', 'biceps'], props: [BELL],
      arrows: [{ from: [118, 86], to: [104, 68] }],
      poses: [hinge({ arm: { shoulder: 70, elbow: 0 } }), hinge({ arm: { shoulder: -15, elbow: 85 } })] },
  }),
  ex({
    id: 'kickback-tricipiti', name: 'Kickback tricipiti', group: 'main', mode: 'reps', tags: ['dumbbell'], muscles: ['triceps'], tempo: [2, 1, 2],
    cues: ['Busto inclinato in avanti con la schiena piatta, gomiti piegati a 90° vicino al corpo.', 'Estendi le braccia all\'indietro fino a tenderle, il braccio superiore resta fermo.', 'Torna lentamente a 90°.'],
    mistakes: ['Muovere tutto il braccio: si muove solo l\'avambraccio.', 'Curvare la schiena.'],
    easier: 'Un braccio alla volta, appoggiata a una sedia.', harder: 'Pausa di 2 secondi in estensione.',
    figure: { view: 'side', label: 'Kickback tricipiti', highlight: ['triceps'], props: [BELL],
      arrows: [{ from: [92, 66], to: [76, 74] }],
      poses: [hinge({ arm: { shoulder: 0, elbow: 65 } }), hinge({ arm: { shoulder: 0, elbow: 0 } })] },
  }),
];
