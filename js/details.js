// Dettagli di un esercizio per le schermate: celle (serie, ripetizioni o durata, carico, recupero) e stato dei segmenti delle serie.

const fmtKg = kg => String(kg).replace('.', ',') + ' kg';

/** @returns {{value:string, label:string}[]} */
export function detailCells(ex, p, step) {
  const side = ex.perSide ? ' per lato' : '';
  const cells = [{ value: String(p.sets), label: 'serie' }];
  if (ex.mode === 'time') cells.push({ value: p.seconds + ' s', label: 'durata' + side });
  else cells.push({ value: p.reps[0] === p.reps[1] ? String(p.reps[0]) : p.reps[0] + '–' + p.reps[1], label: 'ripetizioni' + side });
  if (step && step.kg != null) cells.push({ value: fmtKg(step.kg), label: 'per mano' });
  cells.push({ value: p.restSec + ' s', label: 'recupero' });
  return cells;
}

/** Stato di ogni serie: fatta, in corso (solo se l'esercizio è avviato) o da fare. */
export function setSegments(total, done, running) {
  const n = Math.max(0, Math.floor(total));
  const d = Math.min(n, Math.max(0, Math.floor(done)));
  return Array.from({ length: n }, (_, i) => (i < d ? 'done' : i === d && running ? 'current' : 'todo'));
}

const MUSCLES = { back: 'Schiena', core: 'Core', shoulders: 'Spalle', quads: 'Quadricipiti', glutes: 'Glutei', chest: 'Petto',
  triceps: 'Tricipiti', biceps: 'Bicipiti', forearms: 'Avambracci', hamstrings: 'Femorali', neck: 'Collo' };

/** Nome italiano di un muscolo dei dati, o null se non lo conosciamo. */
export function muscleLabel(id) { return MUSCLES[id] ?? null; }
