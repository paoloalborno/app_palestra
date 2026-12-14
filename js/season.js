// Feste di Natale (1° dicembre – 6 gennaio, ora locale): addobbi dell'albero e temi in premio.
// Si calcola tutto dalle date delle sessioni: non si salva nulla.
export const SEASON_THEMES = [
  { id: 'neve', name: 'Tema Nevicata', need: 2 },
  { id: 'natale', name: 'Tema Natale', need: 5 },
];

/** Addobbi per l'albero completo (8 sessioni, come un mese di allenamento). Quelli dopo si appendono come extra. */
export const TREE_GOAL = 8;
export const treeStatus = count => ({ done: Math.min(count, TREE_GOAL), goal: TREE_GOAL, complete: count >= TREE_GOAL });

/** Cambiando solo questa funzione si cambia il periodo in cui i premi sono natalizi. */
export function inXmas(d) {
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
}

/** L'anno in cui è iniziato il Natale di quella data (gennaio appartiene all'anno prima). */
const seasonYear = d => (d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear());

function perSeason(sessions) {
  const n = new Map();
  for (const s of sessions) {
    const d = new Date(s.at);
    if (inXmas(d)) n.set(seasonYear(d), (n.get(seasonYear(d)) || 0) + 1);
  }
  return n;
}

/** Sessioni del Natale in corso (0 fuori dal periodo). */
export function xmasCount(sessions, now) {
  return inXmas(now) ? perSeason(sessions).get(seasonYear(now)) || 0 : 0;
}

/** Il Natale migliore: i temi presi restano anche a feste finite. */
export function bestXmasCount(sessions) {
  return Math.max(0, ...perSeason(sessions).values());
}

export function themesUnlocked(sessions) {
  const best = bestXmasCount(sessions);
  return SEASON_THEMES.filter(t => best >= t.need);
}

/** I temi sbloccati proprio dall'ultima sessione. */
export function themesJustUnlocked(sessions) {
  const before = themesUnlocked(sessions.slice(0, -1));
  return themesUnlocked(sessions).filter(t => !before.includes(t));
}
