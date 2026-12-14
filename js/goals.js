// Obiettivo: calorie stimate, attesi scalati sulle sessioni fatte, confronto con le misure. Funzioni pure, solo stime prudenti.

const MET_LOW = 3.5, MET_HIGH = 5.0;      // allenamento con pesi o a corpo libero (Compendium of Physical Activities)
const DAY_MS = 86400000;
const num = v => typeof v === 'number' && Number.isFinite(v);
const round2 = x => Math.round(x * 100) / 100 + 0;     // "+ 0" toglie lo zero negativo

/** Calorie di una sessione: intervallo MET × peso × ore. null se manca un dato valido (il peso non si inventa). */
export function sessionCalories(durationSec, weightKg) {
  if (!num(durationSec) || durationSec < 0 || !num(weightKg) || weightKg <= 0) return null;
  const hours = durationSec / 3600;
  return { low: Math.round(MET_LOW * weightKg * hours), high: Math.round(MET_HIGH * weightKg * hours) };
}

/** Sessioni fatte nel ciclo (4 settimane da startWeek; senza ciclo, tutte). */
function sessionsIn(profile, cycle) {
  const from = cycle ? new Date(cycle.startWeek + 'T00:00:00').getTime() : -Infinity;
  const to = cycle ? from + 28 * DAY_MS : Infinity;
  return profile.sessions.filter(s => { const t = new Date(s.at).getTime(); return t >= from && t < to; });
}

export function countSessions(profile, cycle) { return sessionsIn(profile, cycle).length; }

/** Calorie delle sessioni fatte nel ciclo. null se manca il peso. */
export function cycleCalories(profile, cycle, weightKg) {
  if (!num(weightKg) || weightKg <= 0) return null;
  let low = 0, high = 0, sessions = 0;
  for (const s of sessionsIn(profile, cycle)) {
    const c = sessionCalories(s.durationSec, weightKg);
    if (!c) continue;
    low += c.low; high += c.high; sessions += 1;
  }
  return { low, high, sessions };
}

/** Intervallo atteso per una riga, scalato sulle sessioni fatte rispetto all'obiettivo (0–1). */
export function expectedFor(row, sessionsDone, goalSessions) {
  const f = goalSessions > 0 ? Math.min(1, Math.max(0, sessionsDone / goalSessions)) : 0;
  return { low: round2(row.low * f), high: round2(row.high * f) };
}

/** Variazione % media dei carichi (primo → ultimo kg per esercizio, con almeno due serie col carico) da sinceISO in poi. */
export function strengthChange(sets, sinceISO) {
  const by = new Map();
  for (const s of sets) {
    if (!num(s.kg) || s.kg <= 0 || !(s.at >= sinceISO)) continue;
    if (!by.has(s.exerciseId)) by.set(s.exerciseId, []);
    by.get(s.exerciseId).push(s);
  }
  const changes = [];
  for (const list of by.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    changes.push((list[list.length - 1].kg / list[0].kg - 1) * 100);
  }
  if (changes.length === 0) return null;
  return Math.round((changes.reduce((a, b) => a + b, 0) / changes.length) * 10) / 10;
}

/** Giudizio neutro: 'presto' | 'inLinea' | 'sotto' | 'sopra'. Mai un rimprovero: il testo lo sceglie la schermata. */
export function judge(row, value, ready) {
  if (!ready || !num(value)) return 'presto';
  const tol = row.tol ?? 0;
  if (value < row.low - tol) return row.low < 0 ? 'oltre' : 'sotto';   // se l'atteso è una discesa, scendere di più non è "sotto"
  if (value > row.high + tol) return 'sopra';
  return 'inLinea';
}

/** Posizioni (0–100 %) sulla barra di un intervallo atteso: la zona va da from a to; at è il risultato (null se manca), fermo ai bordi se esce dalla scala. */
export function rangeGeometry(low, high, value) {
  const pad = Math.max(high - low, 1);
  const min = low - pad, span = high + pad - min;
  const pct = v => Math.round(Math.min(100, Math.max(0, ((v - min) / span) * 100)) * 10) / 10;
  return { from: pct(low), to: pct(high), at: num(value) ? pct(value) : null };
}

/** Legge un numero digitato (virgola ammessa). null se vuoto, non numerico o fuori scala (peso 20–300 kg, vita 30–250 cm). */
export function parseMeasure(text, kind) {
  const t = String(text ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const v = Math.round(Number(t) * 10) / 10;
  const [min, max] = kind === 'waist' ? [30, 250] : [20, 300];
  return v >= min && v <= max ? v : null;
}
