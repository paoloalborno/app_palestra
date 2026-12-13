// Stato dell'app salvato in localStorage, con versione e migrazioni.
// Gli aggiornamenti dell'app (service worker / CACHE) non toccano mai questi dati.

export const STORAGE_KEY = 'palestra';
export const CURRENT_VERSION = 1;
const PROFILES = ['TOPINO', 'ROSPOLA'];

/**
 * @typedef {{id:string, sessionType:'A'|'B', at:string, durationSec:number}} SessionLog
 * @typedef {{exerciseId:string, sessionId:string, at:string, reps:number|null, seconds:number|null, kg:number|null}} SetLog
 * @typedef {{id:string, startWeek:string, goalSessions:number, personalGoal:string, reward:string, closedAt:string|null, trophy:null|'bronze'|'silver'|'gold'}} Cycle
 * @typedef {{sessionId:string, sessionType:'A'|'B', startedAt:string, doneIds:string[], skippedIds:string[], swapDone:boolean}} InProgress
 * @typedef {{planId:string, xp:number, awarded:string[], sessions:SessionLog[], sets:SetLog[],
 *   medals:Record<string,{tier:string|null, at:string}>,
 *   weekly:{streak:number, shields:number, lastCountedWeek:string|null},
 *   cycles:Cycle[], variants:Record<string,number>, loads:Record<string,number>, steps:Record<string,{reps:number, tempo:0|1|2}>,
 *   feedback:Record<string,('easy'|'ok'|'hard')[]>, tried:string[], inProgress:InProgress|null, theme:string|null}} Profile
 * @typedef {{version:1, settings:{lastProfile:string|null, sound:boolean, disclaimerSeen:boolean},
 *   profiles:{TOPINO:Profile, ROSPOLA:Profile}}} State
 */

/** @returns {Profile} */
export function defaultProfile(planId = 'ciclo-1') {
  return {
    planId, xp: 0, awarded: [], sessions: [], sets: [], medals: {},
    weekly: { streak: 0, shields: 0, lastCountedWeek: null },
    cycles: [], variants: {}, loads: {}, steps: {}, feedback: {}, tried: [], inProgress: null, theme: null,
  };
}

/** @returns {State} */
export function defaultState() {
  return {
    version: CURRENT_VERSION,
    settings: { lastProfile: null, sound: true, disclaimerSeen: false },
    profiles: { TOPINO: defaultProfile(), ROSPOLA: defaultProfile() },
  };
}

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Completa i campi mancanti senza perdere quelli presenti. */
function fillProfile(p) {
  return { ...defaultProfile(), ...(isObj(p) ? p : {}) };
}

/**
 * Porta qualunque dato letto alla versione corrente.
 * Forma sbagliata o versione futura → stato di default (il chiamante conserva l'originale).
 * @returns {State}
 */
export function migrate(raw) {
  if (!isObj(raw)) return defaultState();
  const v = raw.version;
  if (typeof v !== 'number' || v > CURRENT_VERSION) return defaultState();
  let data = raw;
  // Migrazioni: una per salto di versione.
  if (v < 1) {
    // v0 → v1: lo stato non aveva profili; si riparte da quelli di default.
    data = { version: 1, settings: {}, profiles: {} };
  }
  const profiles = isObj(data.profiles) ? data.profiles : {};
  const out = defaultState();
  out.settings = { ...out.settings, ...(isObj(data.settings) ? data.settings : {}) };
  for (const name of PROFILES) out.profiles[name] = fillProfile(profiles[name]);
  return out;
}

/** @returns {State} */
export function load(storage = globalThis.localStorage) {
  let text = null;
  try { text = storage.getItem(STORAGE_KEY); } catch { return defaultState(); }
  if (text == null) return defaultState();
  try {
    return migrate(JSON.parse(text));
  } catch {
    try { storage.setItem('palestra.corrupt', text); } catch { /* spazio finito: pazienza */ }
    return defaultState();
  }
}

export function save(state, storage = globalThis.localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function exportJson(state) {
  return JSON.stringify(state, null, 2);
}

/** Valida e importa un backup. Lo stato attuale resta in 'palestra.prev'. */
export function importJson(text, storage = globalThis.localStorage) {
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'Il file non è un backup valido (non è JSON).' }; }
  if (!isObj(data) || typeof data.version !== 'number' || !isObj(data.profiles)) {
    return { ok: false, error: 'Il file non sembra un backup di App Palestra.' };
  }
  if (data.version > CURRENT_VERSION) {
    return { ok: false, error: 'Il backup viene da una versione più nuova dell\'app.' };
  }
  const state = migrate(data);
  const prev = storage.getItem(STORAGE_KEY);
  if (prev != null) storage.setItem('palestra.prev', prev);
  save(state, storage);
  return { ok: true, state };
}
