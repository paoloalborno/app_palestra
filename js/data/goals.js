// Obiettivo e effetti attesi, per profilo. Intervalli PRUDENTI per un principiante con 2 sessioni a settimana: 4 settimane = 8 sessioni.
// Sono dati, non codice: si ritoccano qui. low ≤ high; tol = tolleranza nel confronto con le misure (le misure oscillano).

const COMMON_ASSUMPTIONS = 'Stime per chi inizia, con 2 sessioni a settimana, alimentazione adeguata e un buon sonno. Sono intervalli prudenti, non promesse: ognuno risponde in modo diverso. Non sono un consiglio medico.';

const calorie = { id: 'calorie', label: 'Calorie bruciate nelle sessioni', unit: 'kcal', low: 0, high: 0, tol: null,
  how: 'Si calcolano dal tuo peso e dalla durata delle sessioni fatte. È una stima.' };
const forza = { id: 'forza', label: 'Carichi sollevati', unit: '%', low: 5, high: 15, tol: 3,
  how: "L'app confronta i kg dell'inizio del mese con quelli di adesso." };

/** Premi tra cui scegliere all'inizio del mese: il primo è quello già selezionato. */
export const REWARDS = ['Una pizza insieme', 'Una cena fuori', 'Serata cinema', 'Un gelato', 'Un capo sportivo nuovo', 'Un massaggio', 'Una gita insieme'];

export const GOALS = {
  TOPINO: {
    headline: 'Mettere massa e migliorare la postura, con costanza e senza fretta.',
    personalGoal: '10 piegamenti di fila',
    assumptions: COMMON_ASSUMPTIONS + ' Per mettere massa servono anche abbastanza calorie e proteine.',
    rows: [
      calorie,
      { id: 'peso', label: 'Peso corporeo', unit: 'kg', low: 0, high: 1, tol: 1,
        how: 'Pesati al mattino a digiuno, una volta a settimana, alle stesse condizioni.' },
      { id: 'vita', label: 'Circonferenza vita', unit: 'cm', low: -1, high: 1, tol: 1,
        how: "Misurata all'altezza dell'ombelico, a fine espirazione, ogni 4 settimane." },
      { id: 'massa', label: 'Massa magra', unit: 'kg', low: 0.2, high: 0.5, tol: null,
        how: 'Non si misura bene a casa: guarda la forza, lo specchio e le foto di profilo a inizio e fine mese.' },
      forza,
    ],
  },
  ROSPOLA: {
    headline: 'Tonificare e perdere un po\' di grasso, in modo graduale.',
    personalGoal: 'Plank di 45 secondi',
    assumptions: COMMON_ASSUMPTIONS + ' Il grasso dipende soprattutto dall\'alimentazione: l\'allenamento da solo ne toglie poco, circa 0,2–0,3 kg al mese.',
    rows: [
      calorie,
      { id: 'peso', label: 'Peso corporeo', unit: 'kg', low: -2, high: 0, tol: 1,
        how: 'Pesata al mattino a digiuno, una volta a settimana, alle stesse condizioni.' },
      { id: 'vita', label: 'Circonferenza vita', unit: 'cm', low: -2, high: -0.5, tol: 1,
        how: "Misurata all'altezza dell'ombelico, a fine espirazione, ogni 4 settimane." },
      { id: 'massa', label: 'Massa magra', unit: 'kg', low: 0.1, high: 0.3, tol: null,
        how: 'Non si misura bene a casa: guarda la forza, lo specchio e le foto di profilo a inizio e fine mese.' },
      forza,
    ],
  },
};
