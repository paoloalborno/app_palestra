// Scala di progressione: più ripetizioni → più tempo sotto tensione → variante più difficile → più kg.
// Funzioni pure: lavorano su un Step {reps, tempo, variant, kg} e non toccano lo storage.
//
// tempo: 0 = normale, 1 = discesa lenta [4,1,1], 2 = discesa lenta + pausa [4,2,1].

export const TEMPOS = [null, [4, 1, 1], [4, 2, 1]];
const MAX_KG = 8;

const usesBells = (ex, cur) => (ex.tags.includes('dumbbell') || ex.tags.includes('dumbbell-optional')) && cur.kg != null;

/** Prossimo livello, oppure null se si è in cima alla scala. */
export function nextStep(ex, p, cur) {
  const variants = (ex.variants || []).length;
  if (ex.mode === 'reps') {
    if (cur.reps < p.reps[1]) return { ...cur, reps: cur.reps + 1 };
    if (cur.tempo < 2) return { ...cur, reps: p.reps[0], tempo: cur.tempo + 1 };
  }
  if (cur.variant < variants - 1) return { ...cur, reps: ex.mode === 'reps' ? p.reps[0] : cur.reps, tempo: 0, variant: cur.variant + 1 };
  if (ex.mode === 'reps' && usesBells(ex, cur) && cur.kg < MAX_KG) return { ...cur, reps: p.reps[0], tempo: 0, kg: cur.kg + 1 };
  return null;
}

/** Livello precedente (l'inverso di nextStep), oppure null se si è alla base. */
export function prevStep(ex, p, cur) {
  if (ex.mode === 'reps') {
    if (cur.reps > p.reps[0]) return { ...cur, reps: cur.reps - 1 };
    if (cur.tempo > 0) return { ...cur, reps: p.reps[1], tempo: cur.tempo - 1 };
  }
  const top = ex.mode === 'reps' ? { reps: p.reps[1], tempo: 2 } : { tempo: 0 };
  if (ex.mode === 'reps' && usesBells(ex, cur) && p.startKg != null && cur.kg > p.startKg) return { ...cur, ...top, kg: cur.kg - 1 };
  if (cur.variant > 0) return { ...cur, ...top, variant: cur.variant - 1 };
  return null;
}

/** Cosa proporre dopo la serie: due "facile" di fila → sali; "troppo duro" → scendi. */
export function suggestion(history, ex, p, cur) {
  const n = history.length;
  if (n >= 2 && history[n - 1] === 'easy' && history[n - 2] === 'easy') {
    const to = nextStep(ex, p, cur);
    if (to) return { kind: 'up', to };
  }
  if (n >= 1 && history[n - 1] === 'hard') {
    const to = prevStep(ex, p, cur);
    if (to) return { kind: 'down', to };
  }
  return { kind: 'stay', to: null };
}

/** Livello attuale di un esercizio: ripetizioni/tempo/variante/kg salvati nel profilo, altrimenti la partenza della scheda. */
export function stepFor(profile, ex, p) {
  const id = ex.id;
  const saved = (profile.steps || {})[id];
  const bells = ex.tags.includes('dumbbell') || ex.tags.includes('dumbbell-optional');
  const kg = (profile.loads || {})[id] ?? p.startKg ?? null;
  return {
    reps: ex.mode === 'reps' ? (saved ? saved.reps : p.reps[0]) : 0,
    tempo: saved ? saved.tempo : 0,
    variant: (profile.variants || {})[id] ?? 0,
    kg: bells ? kg : null,
  };
}

/** Salva un livello nel profilo (copia, non modifica l'originale). */
export function applyStep(profile, id, step) {
  const out = { ...profile, steps: { ...profile.steps }, variants: { ...profile.variants }, loads: { ...profile.loads } };
  out.steps[id] = { reps: step.reps, tempo: step.tempo };
  out.variants[id] = step.variant;
  if (step.kg != null) out.loads[id] = step.kg;
  return out;
}
