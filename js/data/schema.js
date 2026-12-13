// Modello dei dati di esercizi e schede + validatori + stima delle durate.
import { checkPose } from '../figure/skeleton.js';

/**
 * @typedef {import('../figure/render.js').FigureSpec} FigureSpec  // vedi js/figure/render.js
 * @typedef {{id:string, name:string, group:'warmup'|'main'|'core'|'cooldown', mode:'reps'|'time', perSide:boolean,
 *   tags:string[], muscles:string[], cues:[string,string,string], mistakes:string[], easier:string|null, harder:string|null,
 *   tempo:[number,number,number], variants?:{id:string,name:string,figure:FigureSpec}[], figure:FigureSpec}} Exercise
 * @typedef {{exerciseId:string, sets:number, reps?:[number,number], seconds?:number, restSec:number, startKg:number|null}} Prescription
 * @typedef {{id:'A'|'B', title:string, dumbbellPart:'first'|'second',
 *   blocks:{warmup:Prescription[], first:Prescription[], second:Prescription[], cooldown:Prescription[]}}} Session
 * @typedef {{id:string, profile:'TOPINO'|'ROSPOLA', sessions:Session[]}} Plan
 */

export const SWAP_MIN = 2;           // minuti di cambio manubri tra le due parti
const TRANSITION_SEC = 15;           // passaggio tra un esercizio e il successivo
export const GROUPS = ['warmup', 'main', 'core', 'cooldown'];
export const BLOCKS = ['warmup', 'first', 'second', 'cooldown'];

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const nonEmpty = s => typeof s === 'string' && s.trim().length > 0;

function validateFigure(fig, label) {
  const errs = [];
  if (!fig || typeof fig !== 'object') return [label + ': figura mancante'];
  if (fig.view !== 'side' && fig.view !== 'front') errs.push(label + ': vista non valida');
  if (!Array.isArray(fig.poses) || fig.poses.length < 2 || fig.poses.length > 3) errs.push(label + ': servono 2 o 3 pose');
  else fig.poses.forEach((p, i) => checkPose(p, fig.view).forEach(e => errs.push(label + ' posa ' + (i + 1) + ' ' + e)));
  return errs;
}

/** @param {Exercise} e @returns {string[]} */
export function validateExercise(e) {
  const id = (e && e.id) || '?';
  const errs = [];
  const bad = m => errs.push(id + ': ' + m);
  if (!e || !KEBAB.test(e.id || '')) bad('id non valido (kebab-case)');
  if (!nonEmpty(e.name)) bad('nome mancante');
  if (!GROUPS.includes(e.group)) bad('gruppo non valido');
  if (e.mode !== 'reps' && e.mode !== 'time') bad('modo non valido');
  if (typeof e.perSide !== 'boolean') bad('perSide deve essere booleano');
  if (!Array.isArray(e.tags)) bad('tags mancanti');
  if (!Array.isArray(e.muscles) || e.muscles.length === 0) bad('muscoli mancanti');
  if (!Array.isArray(e.cues) || e.cues.length !== 3 || !e.cues.every(nonEmpty)) bad('servono esattamente 3 indicazioni');
  if (!Array.isArray(e.mistakes) || e.mistakes.length < 1 || e.mistakes.length > 2 || !e.mistakes.every(nonEmpty)) bad('servono 1 o 2 errori comuni');
  if (!Array.isArray(e.tempo) || e.tempo.length !== 3 || !e.tempo.every(n => typeof n === 'number' && n >= 0)) bad('tempo non valido');
  for (const k of ['easier', 'harder']) if (e[k] !== null && !nonEmpty(e[k])) bad(k + ' deve essere testo o null');
  validateFigure(e.figure, id).forEach(m => errs.push(m));
  (e.variants || []).forEach((v, i) => {
    if (!v.id || !nonEmpty(v.name)) bad('variante ' + (i + 1) + ' senza id o nome');
    validateFigure(v.figure, id + '/' + (v.id || i)).forEach(m => errs.push(m));
  });
  return errs;
}

/** @param {Prescription} p @param {Exercise} ex @returns {string[]} */
export function validatePrescription(p, ex) {
  const errs = [];
  const bad = m => errs.push(p.exerciseId + ': ' + m);
  if (p.exerciseId !== ex.id) bad('esercizio diverso da ' + ex.id);
  if (!Number.isInteger(p.sets) || p.sets < 1) bad('serie non valide');
  if (typeof p.restSec !== 'number' || p.restSec < 0) bad('recupero non valido');
  if (ex.mode === 'reps') {
    if (!Array.isArray(p.reps) || p.reps.length !== 2 || !(p.reps[0] >= 1) || p.reps[0] > p.reps[1]) bad('servono le ripetizioni [min, max]');
    if (p.seconds != null) bad('un esercizio a ripetizioni non ha secondi');
  } else {
    if (!(p.seconds > 0)) bad('servono i secondi');
    if (p.reps != null) bad('un esercizio a tempo non ha ripetizioni');
  }
  const uses = p.startKg !== null && p.startKg !== undefined;
  if (uses && !(p.startKg >= 1 && p.startKg <= 8)) bad('startKg fuori da 1–8 kg');
  if (uses && !ex.tags.includes('dumbbell') && !ex.tags.includes('dumbbell-optional')) bad('startKg su un esercizio senza manubri');
  if (!uses && ex.tags.includes('dumbbell')) bad('esercizio con manubri senza startKg');
  return errs;
}

/** @param {Plan} plan @param {Record<string,Exercise>} byId @returns {string[]} */
export function validatePlan(plan, byId) {
  const errs = [];
  if (!plan.sessions || plan.sessions.map(s => s.id).join() !== 'A,B') errs.push(plan.id + ': servono le sessioni A e B');
  for (const s of plan.sessions || []) {
    const where = plan.id + '/' + s.id;
    if (s.dumbbellPart !== 'first' && s.dumbbellPart !== 'second') errs.push(where + ': dumbbellPart non valido');
    for (const b of BLOCKS) {
      if (!Array.isArray(s.blocks && s.blocks[b])) { errs.push(where + ': blocco ' + b + ' mancante'); continue; }
      for (const p of s.blocks[b]) {
        const ex = byId[p.exerciseId];
        if (!ex) { errs.push(where + ': esercizio inesistente ' + p.exerciseId); continue; }
        errs.push(...validatePrescription(p, ex).map(m => where + '/' + b + ' ' + m));
        const hasKg = p.startKg !== null && p.startKg !== undefined;
        if (hasKg && b !== s.dumbbellPart) errs.push(where + '/' + b + ': manubri fuori dalla parte con manubri (' + p.exerciseId + ')');
      }
    }
  }
  return errs;
}

function partSeconds(items, byId) {
  let total = 0;
  for (const p of items) {
    const ex = byId[p.exerciseId];
    const perRep = (ex.tempo || [3, 1, 1]).reduce((a, b) => a + b, 0);
    const work = ex.mode === 'time' ? p.seconds : ((p.reps[0] + p.reps[1]) / 2) * perRep;
    total += p.sets * (work * (ex.perSide ? 2 : 1) + p.restSec) + TRANSITION_SEC;
  }
  return total;
}

/** Durata di una parte/blocco, in minuti interi. */
export function partMinutes(items, byId) {
  return Math.round(partSeconds(items, byId) / 60);
}

/** Durata della sessione intera, cambio manubri incluso, in minuti interi. */
export function estimateMinutes(session, byId) {
  const sec = BLOCKS.reduce((a, b) => a + partSeconds(session.blocks[b], byId), 0) + SWAP_MIN * 60;
  return Math.round(sec / 60);
}

/** Controlla i dati dell'Obiettivo. Restituisce l'elenco degli errori (vuoto se tutto ok). */
export function validateGoals(goals) {
  const errs = [];
  for (const [name, g] of Object.entries(goals)) {
    if (!g.headline) errs.push(name + ': titolo vuoto');
    if (!g.assumptions) errs.push(name + ': ipotesi vuote');
    const seen = new Set();
    for (const r of g.rows) {
      if (seen.has(r.id)) errs.push(name + ': id doppio ' + r.id);
      seen.add(r.id);
      if (!r.label || !r.how) errs.push(name + '/' + r.id + ': testo vuoto');
      if (!(r.low <= r.high)) errs.push(name + '/' + r.id + ': intervallo rovescio');
    }
  }
  return errs;
}
