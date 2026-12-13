// Segnali: suoni sintetizzati (Web Audio, nessun file), vibrazione e schermo acceso.
// Su Android l'audio parte solo dopo un tocco: unlock() va chiamato dentro un gestore di tocco.
import { SOUNDS, VIBRATION } from './sounds.js';

/** Quale segnale corrisponde a un evento del player (o null). */
export function cueForEvent(ev) {
  switch (ev.type) {
    case 'workStart': return 'go';
    case 'last3': return (ev.phase === 'rest' ? 'restCount' : 'count') + (ev.n || 3);
    case 'half': return 'half';
    case 'setEnd': return 'setEnd';
    case 'restEnd': return 'restEnd';
    case 'rep': return 'tick';
    case 'repPhase': return ev.phase === 'down' || ev.phase === 'hold' || ev.phase === 'up' ? ev.phase : null;
    case 'done': return 'fanfare';
    default: return null;
  }
}

const PRIORITY = ['fanfare', 'setEnd', 'restEnd', 'go', 'count1', 'restCount1', 'count2', 'restCount2', 'count3', 'restCount3', 'half', 'tick', 'down', 'hold', 'up'];

/**
 * Un solo segnale per un gruppo di eventi: il più importante. Serve quando l'app torna dallo sfondo e il player
 * restituisce tutti gli eventi accumulati: meglio un suono solo che una raffica.
 */
export function bestCue(events) {
  let best = null, rank = Infinity;
  for (const e of events) {
    const c = cueForEvent(e);
    const r = c ? PRIORITY.indexOf(c) : -1;
    if (r >= 0 && r < rank) { best = c; rank = r; }
  }
  return best;
}

export function createCues(env = {}) {
  const Ctx = env.AudioContext || globalThis.AudioContext || globalThis.webkitAudioContext;
  const nav = env.navigator || globalThis.navigator || {};
  let ctx = null, muted = false, lock = null, wantLock = false;

  const requestLock = async () => {
    if (!nav.wakeLock || !wantLock || lock) return;
    try {
      lock = await nav.wakeLock.request('screen');
    } catch { lock = null; }
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    // il sistema rilascia il lock quando la pagina va in background: lo richiediamo al ritorno
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lock = null; requestLock(); } });
  }

  return {
    async unlock() {
      if (!Ctx) return;
      if (!ctx) ctx = new Ctx();
      if (ctx.state === 'suspended') await ctx.resume();
    },
    play(name) {
      const vib = VIBRATION[name];
      if (vib && nav.vibrate) { try { nav.vibrate(vib); } catch { /* non supportata */ } }
      if (muted || !ctx || !SOUNDS[name]) return;
      const t0 = ctx.currentTime;
      for (const { freq, dur, at } of SOUNDS[name]) {
        const t = t0 + at;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.35, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.02);
      }
    },
    setMuted(m) { muted = !!m; },
    async wake() { wantLock = true; await requestLock(); },
    async release() {
      wantLock = false;
      if (lock) { try { await lock.release(); } catch { /* già rilasciato */ } lock = null; }
    },
  };
}
