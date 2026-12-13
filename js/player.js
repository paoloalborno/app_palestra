// Motore del timer di un esercizio: serie, ripetizioni guidate, recuperi.
// Calcola SEMPRE dall'orologio (now), mai dal numero di tick: se il telefono rallenta i timer
// (schermo spento, scheda in background) basta un tick() al ritorno per recuperare tutti gli eventi, una volta sola.
import { TEMPOS } from './progression.js';

const SWITCH_MS = 3000;   // tempo per cambiare lato negli esercizi unilaterali

/**
 * @param {import('./data/schema.js').Exercise} ex
 * @param {import('./data/schema.js').Prescription} p
 * @param {{now:()=>number, guided:boolean, step?:{tempo:0|1|2}}} o
 */
export function createPlayer(ex, p, o) {
  const now = o.now;
  const timedMode = ex.mode === 'time';
  const guided = timedMode || o.guided;
  const tempo = (o.step && TEMPOS[o.step.tempo]) || ex.tempo;
  const repMs = tempo.reduce((a, b) => a + b, 0) * 1000;
  const targetReps = timedMode ? 0 : (o.step && o.step.reps > 0 ? o.step.reps : p.reps[1]);
  const sides = ex.perSide ? ['L', 'R'] : [null];
  const restMs = p.restSec * 1000;

  const S = { extra: 0, phase: 'ready', set: 1, sideIdx: 0, phaseStart: 0, duration: 0, sched: [], idx: 0, paused: false, pausedAt: 0, force: false, pending: [] };

  function workDuration() {
    if (timedMode) return p.seconds * 1000;
    return guided ? targetReps * repMs : Infinity;
  }
  function workSchedule(set) {
    const sched = [];
    if (timedMode) {
      const d = p.seconds * 1000;
      if (d >= 30000) sched.push({ at: d / 2, ev: { type: 'half', set } });      // metà serie, solo se abbastanza lunga
      for (const left of [3000, 2000, 1000]) if (d - left >= 0) sched.push({ at: d - left, ev: { type: 'last3', set, phase: 'work', n: left / 1000 } });
    } else if (guided) {
      const [down, hold] = tempo;
      for (let i = 0; i < targetReps; i++) {
        const base = i * repMs;
        sched.push({ at: base, ev: { type: 'repPhase', phase: 'down', set, rep: i + 1 } });
        if (hold > 0) sched.push({ at: base + down * 1000, ev: { type: 'repPhase', phase: 'hold', set, rep: i + 1 } });
        sched.push({ at: base + (down + hold) * 1000, ev: { type: 'repPhase', phase: 'up', set, rep: i + 1 } });
        sched.push({ at: base + repMs, ev: { type: 'rep', set, rep: i + 1 } });
      }
      // a parità di istante, il fine ripetizione viene prima dell'inizio della successiva (ordine di inserimento già giusto)
    }
    return sched.sort((a, b) => a.at - b.at);
  }
  /** Conto alla rovescia dell'ultimo tratto del recupero (nessuno se dura meno di 3 s). */
  function restSchedule(dur, set) {
    if (dur < 3000) return [];
    return [3000, 2000, 1000].map(left => ({ at: dur - left, ev: { type: 'last3', set, phase: 'rest', n: left / 1000 } }));
  }
  function begin(phase, at, duration, sched = []) {
    S.phase = phase; S.phaseStart = at; S.duration = duration; S.sched = sched; S.idx = 0;
  }
  const beginWork = at => begin('work', at, workDuration(), workSchedule(S.set));

  function endPhase(at, out) {
    if (S.phase === 'work') {
      if (sides.length > 1 && S.sideIdx === 0) {
        out.push({ type: 'switchSide', set: S.set });
        S.sideIdx = 1;
        begin('switchSide', at, SWITCH_MS);
      } else if (S.set < p.sets) {
        out.push({ type: 'setEnd', set: S.set });
        out.push({ type: 'restStart', set: S.set });
        begin('rest', at, restMs, restSchedule(restMs, S.set));
      } else {
        out.push({ type: 'setEnd', set: S.set });
        out.push({ type: 'done' });
        S.phase = 'done';
      }
    } else if (S.phase === 'switchSide') {
      out.push({ type: 'workStart', set: S.set });
      beginWork(at);
    } else if (S.phase === 'rest') {
      out.push({ type: 'restEnd', set: S.set });
      S.set += 1; S.sideIdx = 0;
      beginWork(at);
    }
  }

  return {
    start() { if (S.phase === 'ready') { beginWork(now()); S.pending.push({ type: 'workStart', set: S.set }); } },
    pause() { if (!S.paused && (S.phase !== 'ready' && S.phase !== 'done')) { S.paused = true; S.pausedAt = now(); } },
    resume() { if (S.paused) { S.phaseStart += now() - S.pausedAt; S.paused = false; } },
    skip() { if (S.phase === 'work' || S.phase === 'rest' || S.phase === 'switchSide') S.force = true; },
    /** Allunga il recupero in corso (il pulsante "+15 s"). */
    addRest(ms) {
      if (S.phase !== 'rest') return;
      S.duration += ms; S.extra += ms;
      // il conto alla rovescia si sposta alla nuova fine del recupero
      S.sched = restSchedule(S.duration, S.set);
      const el = Math.max(0, (S.paused ? S.pausedAt : now()) - S.phaseStart);
      S.idx = S.sched.filter(e => e.at <= el).length;
    },
    markSetDone() { if (S.phase === 'work') S.force = true; },
    /**
     * Tempo totale dell'esercizio e tempo che resta (serie + cambi lato + recuperi), per la barra che scende a 0.
     * null se non si può sapere (ripetizioni in modo manuale: dipende da quanto ci metti).
     */
    progress() {
      const w = workDuration();
      if (!Number.isFinite(w)) return null;
      const W = w * sides.length + (sides.length - 1) * SWITCH_MS;           // una serie intera
      const totalMs = p.sets * W + (p.sets - 1) * restMs + S.extra;
      if (S.phase === 'ready') return { totalMs, remainingMs: totalMs };
      if (S.phase === 'done') return { totalMs, remainingMs: 0 };
      const t = S.paused ? S.pausedAt : now();
      const cur = Math.max(0, S.duration - Math.max(0, t - S.phaseStart));
      const later = p.sets - S.set;                                            // serie ancora da fare dopo questa
      let rest;
      if (S.phase === 'work') rest = cur + (sides.length > 1 && S.sideIdx === 0 ? SWITCH_MS + w : 0) + later * (restMs + W);
      else if (S.phase === 'switchSide') rest = cur + w + later * (restMs + W);
      else rest = cur + later * W + (later - 1) * restMs;                      // recupero
      return { totalMs, remainingMs: Math.min(totalMs, Math.max(0, rest)) };
    },
    tick() {
      if (S.paused || S.phase === 'ready' || S.phase === 'done') return [];
      const out = S.pending.splice(0);
      const t = now();
      while (S.phase !== 'done') {
        const end = S.force ? Math.min(S.phaseStart + S.duration, t) : S.phaseStart + S.duration;
        const upto = Math.min(t, end) - S.phaseStart;
        while (S.idx < S.sched.length && S.sched[S.idx].at <= upto) out.push(S.sched[S.idx++].ev);
        if (t >= end) { S.force = false; endPhase(end, out); } else break;
      }
      return out;
    },
    state() {
      const t = S.paused ? S.pausedAt : now();
      const elapsed = Math.max(0, t - S.phaseStart);
      let rep = 0, repPhase = null;
      if (S.phase === 'work' && guided && !timedMode) {
        rep = Math.min(targetReps, Math.floor(elapsed / repMs) + 1);
        const within = elapsed - (rep - 1) * repMs;
        repPhase = within < tempo[0] * 1000 ? 'down' : within < (tempo[0] + tempo[1]) * 1000 ? 'hold' : 'up';
      }
      return {
        phase: S.phase, set: S.set, sets: p.sets, side: sides[S.sideIdx] ?? null, rep, repPhase,
        remainingMs: Number.isFinite(S.duration) && S.phase !== 'ready' && S.phase !== 'done' ? Math.max(0, S.duration - elapsed) : 0,
      };
    },
  };
}
