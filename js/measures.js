// Misure personali (peso e vita): restano solo sul telefono, dentro il profilo.
// Una misura per giorno (la stessa data sostituisce), sempre in ordine di data.

const DAY_MS = 86400000;
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + 'T00:00:00').getTime());
const inRange = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** @returns {boolean} la misura è valida (data AAAA-MM-GG, peso 20–300 kg, vita assente o 30–250 cm) */
function valid(m) {
  return !!m && typeof m === 'object' && isDate(m.at) && inRange(m.weightKg, 20, 300) && (m.waistCm === null || inRange(m.waistCm, 30, 250));
}

/** Rende sana una lista letta da fuori: voci rotte scartate, un solo valore per giorno (l'ultimo), ordine per data. */
export function cleanMeasures(list) {
  if (!Array.isArray(list)) return [];
  const byDay = new Map();
  for (const m of list) if (valid(m)) byDay.set(m.at, { at: m.at, weightKg: m.weightKg, waistCm: m.waistCm });
  return [...byDay.values()].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

/** Aggiunge (o sostituisce, se c'è già quel giorno) una misura. Se non è valida restituisce lo stesso profilo. */
export function addMeasure(profile, m) {
  if (!valid(m)) return profile;
  return { ...profile, measures: cleanMeasures([...profile.measures, m]) };
}

/** Le misure dentro il ciclo (28 giorni da startWeek); senza ciclo, tutte. */
export function measuresInCycle(measures, cycle) {
  const from = cycle ? new Date(cycle.startWeek + 'T00:00:00').getTime() : -Infinity;
  const to = cycle ? from + 28 * DAY_MS : Infinity;
  return measures.filter(m => { const t = new Date(m.at + 'T00:00:00').getTime(); return t >= from && t < to; });
}

/** Prima e ultima misura dentro il ciclo. null se non ce n'è nessuna. */
export function measureSpan(measures, cycle) {
  const inside = measuresInCycle(measures, cycle);
  return inside.length ? { first: inside[0], last: inside[inside.length - 1] } : null;
}
