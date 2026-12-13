// Stato dell'app salvato in localStorage, con versione e migrazioni.
// Gli aggiornamenti dell'app (service worker / CACHE) non toccano mai questi dati.

import { cleanMeasures } from './measures.js';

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
 * @typedef {{version:1, settings:{lastProfile:string|null, sound:boolean, disclaimerSeen:boolean, volume:number},
 *   profiles:{TOPINO:Profile, ROSPOLA:Profile}}} State
 */

/** @returns {Profile} */
export function defaultProfile(planId = 'ciclo-1') {
  return {
    planId, xp: 0, awarded: [], sessions: [], sets: [], medals: {},
    weekly: { streak: 0, shields: 0, lastCountedWeek: null },
    cycles: [], variants: {}, loads: {}, steps: {}, feedback: {}, tried: [], inProgress: null, theme: null, measures: [],
  };
}

/** @returns {State} */
export function defaultState() {
  return {
    version: CURRENT_VERSION,
    settings: { lastProfile: null, sound: true, disclaimerSeen: false, volume: 80 },
    profiles: { TOPINO: defaultProfile(), ROSPOLA: defaultProfile() },
  };
}

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = v => typeof v === 'string';
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const validDate = s => isStr(s) && !Number.isNaN(Date.parse(s));
const strArray = v => (Array.isArray(v) ? v.filter(isStr) : []);
/** Oggetto con solo i valori che passano ok(); qualunque altra cosa → {}. */
const objOf = (v, ok) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => ok(x))) : {});
const TROPHIES = ['bronze', 'silver', 'gold'];

function fillInProgress(ip) {
  if (!isObj(ip) || !isStr(ip.sessionId) || !(ip.sessionType === 'A' || ip.sessionType === 'B') || !validDate(ip.startedAt)) return null;
  const out = { ...ip, doneIds: strArray(ip.doneIds), skippedIds: strArray(ip.skippedIds), swapDone: ip.swapDone === true };
  if (!isObj(ip.snapshot)) delete out.snapshot;
  return out;
}

/** Campi che una sessione in corso può cambiare (XP, serie fatte, feedback, carichi…): si annullano se la sessione si azzera. */
const SESSION_FIELDS = ['xp', 'awarded', 'sets', 'tried', 'feedback', 'loads', 'medals', 'variants', 'steps'];

/** Foto dello stato di un profilo prima di iniziare una sessione (serve a poterla azzerare). */
export function sessionSnapshot(p) {
  const s = {};
  for (const k of SESSION_FIELDS) s[k] = structuredClone(p[k]);
  return s;
}

/**
 * Azzera la sessione in corso: chiude inProgress e riporta XP, serie, feedback e carichi a com'erano prima di iniziarla.
 * Sessioni già completate, serie settimanale, mese e tema restano. Senza foto (sessione di una versione vecchia) si chiude e basta.
 */
export function discardSession(p) {
  if (!p.inProgress) return p;
  const snap = p.inProgress.snapshot;
  const out = { ...p, inProgress: null };
  if (isObj(snap)) {
    const clean = fillProfile({ ...defaultProfile(), ...snap });
    for (const k of SESSION_FIELDS) if (k in snap) out[k] = clean[k];
  }
  return out;
}

/**
 * Rende sano un profilo letto da fuori (localStorage, backup): ogni campo col tipo giusto, elementi rotti scartati.
 * I campi che questa versione non conosce restano (un backup di una versione più nuova non perde nulla).
 */
function fillProfile(p) {
  const d = defaultProfile();
  if (!isObj(p)) return d;
  const w = isObj(p.weekly) ? p.weekly : {};
  return {
    ...p,
    planId: isStr(p.planId) && p.planId ? p.planId : d.planId,
    xp: isNum(p.xp) && p.xp >= 0 ? p.xp : 0,
    awarded: strArray(p.awarded),
    sessions: Array.isArray(p.sessions) ? p.sessions.filter(s => isObj(s) && isStr(s.id) && (s.sessionType === 'A' || s.sessionType === 'B') && validDate(s.at)) : [],
    sets: Array.isArray(p.sets) ? p.sets.filter(s => isObj(s) && isStr(s.exerciseId)) : [],
    measures: cleanMeasures(p.measures),
    medals: objOf(p.medals, m => isObj(m) && (m.tier === null || isStr(m.tier)) && isStr(m.at)),
    weekly: { ...w, streak: isNum(w.streak) && w.streak >= 0 ? w.streak : 0, shields: isNum(w.shields) && w.shields >= 0 ? w.shields : 0,
      lastCountedWeek: isStr(w.lastCountedWeek) && ISO_DAY.test(w.lastCountedWeek) ? w.lastCountedWeek : null },
    cycles: Array.isArray(p.cycles) ? p.cycles.filter(c => isObj(c) && isStr(c.id) && isStr(c.startWeek) && ISO_DAY.test(c.startWeek)).map(c => ({
      ...c, goalSessions: isNum(c.goalSessions) && c.goalSessions > 0 ? c.goalSessions : 8, personalGoal: isStr(c.personalGoal) ? c.personalGoal : '', reward: isStr(c.reward) ? c.reward : '',
      closedAt: validDate(c.closedAt) ? c.closedAt : null, trophy: TROPHIES.includes(c.trophy) ? c.trophy : null })) : [],
    variants: objOf(p.variants, isNum),
    loads: objOf(p.loads, isNum),
    steps: objOf(p.steps, s => isObj(s) && isNum(s.reps) && isNum(s.tempo)),
    feedback: Object.fromEntries(Object.entries(objOf(p.feedback, Array.isArray)).map(([k, a]) => [k, a.filter(x => x === 'easy' || x === 'ok' || x === 'hard')])),
    tried: strArray(p.tried),
    inProgress: fillInProgress(p.inProgress),
    theme: isStr(p.theme) ? p.theme : null,
  };
}

function fillSettings(s) {
  const d = defaultState().settings;
  const x = isObj(s) ? s : {};
  return { ...d, ...x,
    lastProfile: PROFILES.includes(x.lastProfile) ? x.lastProfile : null,
    sound: typeof x.sound === 'boolean' ? x.sound : d.sound,
    volume: isNum(x.volume) ? Math.min(100, Math.max(0, Math.round(x.volume))) : d.volume,
    disclaimerSeen: typeof x.disclaimerSeen === 'boolean' ? x.disclaimerSeen : d.disclaimerSeen };
}

/** Vero se migrate() sa leggere questo valore (oggetto con versione intera da 0 a quella corrente). */
export function canMigrate(raw) {
  return isObj(raw) && Number.isInteger(raw.version) && raw.version >= 0 && raw.version <= CURRENT_VERSION;
}

/**
 * Porta qualunque dato letto alla versione corrente.
 * Forma sbagliata o versione futura → stato di default (il chiamante conserva l'originale: vedi load).
 * @returns {State}
 */
export function migrate(raw) {
  if (!canMigrate(raw)) return defaultState();
  let data = raw;
  // Migrazioni: una per salto di versione.
  if (raw.version < 1) {
    // v0 → v1: lo stato non aveva profili; si riparte da quelli di default.
    data = { version: 1, settings: {}, profiles: {} };
  }
  const profiles = isObj(data.profiles) ? data.profiles : {};
  const out = defaultState();
  out.settings = fillSettings(data.settings);
  for (const name of PROFILES) out.profiles[name] = fillProfile(profiles[name]);
  return out;
}

/** Tiene da parte un testo che non si riesce a leggere; se ce n'era già un altro lo sposta in palestra.corrupt2. */
function keepCorrupt(storage, text) {
  try {
    const old = storage.getItem('palestra.corrupt');
    if (old === text) return;
    if (old != null) storage.setItem('palestra.corrupt2', old);
    storage.setItem('palestra.corrupt', text);
  } catch { /* spazio finito: pazienza */ }
}

/**
 * Al primo avvio di una versione nuova dell'app tiene da parte una copia dei dati ('palestra.preupdate'),
 * così un aggiornamento sbagliato non può far perdere nulla. Dati illeggibili non sovrascrivono mai la copia buona.
 * @returns {boolean} vero se ha fatto la copia
 */
export function protectOnUpdate(storage, version) {
  try {
    if (storage.getItem('palestra.appVersion') === version) return false;
    const cur = storage.getItem(STORAGE_KEY);
    let copied = false;
    if (cur != null) {
      let ok = false;
      try { ok = canMigrate(JSON.parse(cur)); } catch { ok = false; }
      if (ok) { storage.setItem('palestra.preupdate', cur); copied = true; }
    }
    storage.setItem('palestra.appVersion', version);
    return copied;
  } catch { return false; }
}

/** @returns {State} */
export function load(storage = globalThis.localStorage) {
  let text = null;
  try { text = storage.getItem(STORAGE_KEY); } catch { return defaultState(); }
  if (text == null) return defaultState();
  try {
    const raw = JSON.parse(text);
    if (!canMigrate(raw)) keepCorrupt(storage, text);     // JSON valido ma non leggibile (es. versione futura): l'originale non va perso
    return migrate(raw);
  } catch {
    keepCorrupt(storage, text);
    return defaultState();
  }
}

export function save(state, storage = globalThis.localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function exportJson(state) {
  return JSON.stringify(state, null, 2);
}

/** Valida e importa un backup. Lo stato attuale resta in 'palestra.prev' (e il precedente ancora in 'palestra.prev2'). */
export function importJson(text, storage = globalThis.localStorage) {
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'Il file non è un backup valido (non è JSON).' }; }
  if (!isObj(data) || !Number.isInteger(data.version) || data.version < 0 || !isObj(data.profiles)) {
    return { ok: false, error: 'Il file non sembra un backup di App Palestra.' };
  }
  if (data.version > CURRENT_VERSION) {
    return { ok: false, error: 'Il backup viene da una versione più nuova dell\'app.' };
  }
  if (!PROFILES.some(n => isObj(data.profiles[n]))) {
    return { ok: false, error: 'Il file non contiene i profili TOPINO o ROSPOLA: non lo importo per non cancellare i tuoi dati.' };
  }
  const state = migrate(data);
  const cur = storage.getItem(STORAGE_KEY);
  if (cur != null) {
    const older = storage.getItem('palestra.prev');
    if (older != null) storage.setItem('palestra.prev2', older);
    storage.setItem('palestra.prev', cur);
  }
  save(state, storage);
  return { ok: true, state };
}

/** Rimette la copia fatta prima dell'ultimo aggiornamento dell'app ('palestra.preupdate'). */
export function restorePreUpdate(storage = globalThis.localStorage) {
  const copy = storage.getItem('palestra.preupdate');
  if (copy == null) return { ok: false, error: 'Non c\'è nessuna copia pre-aggiornamento.' };
  try { if (!canMigrate(JSON.parse(copy))) throw new Error('versione'); } catch { return { ok: false, error: 'La copia pre-aggiornamento non è leggibile.' }; }
  const cur = storage.getItem(STORAGE_KEY);
  storage.setItem(STORAGE_KEY, copy);
  if (cur != null) storage.setItem('palestra.prev', cur);
  return { ok: true, state: load(storage) };
}

/** Rimette la copia precedente ('palestra.prev') al posto dei dati attuali, che diventano a loro volta la copia. */
export function restorePrev(storage = globalThis.localStorage) {
  const prev = storage.getItem('palestra.prev');
  if (prev == null) return { ok: false, error: 'Non c\'è nessuna copia precedente da ripristinare.' };
  try { if (!canMigrate(JSON.parse(prev))) throw new Error('versione'); } catch { return { ok: false, error: 'La copia precedente non è leggibile.' }; }
  const cur = storage.getItem(STORAGE_KEY);
  storage.setItem(STORAGE_KEY, prev);
  if (cur != null) storage.setItem('palestra.prev', cur); else storage.removeItem('palestra.prev');
  return { ok: true, state: load(storage) };
}
