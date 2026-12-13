// Segnali: suoni sintetizzati (Web Audio, nessun file), vibrazione e schermo acceso.
// Su Android l'audio parte solo dopo un tocco: unlock() va chiamato dentro un gestore di tocco.

/** Quale segnale corrisponde a un evento del player (o null). */
export function cueForEvent(ev) {
  switch (ev.type) {
    case 'last3': return 'beep3';
    case 'setEnd': return 'setEnd';
    case 'restEnd': return 'restEnd';
    case 'rep': return 'tick';
    case 'repPhase': return 'phase';
    case 'done': return 'fanfare';
    default: return null;
  }
}

const PRIORITY = ['fanfare', 'setEnd', 'restEnd', 'beep3', 'tick', 'phase'];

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

// [frequenza Hz, durata s, pausa prima s]
const SOUNDS = {
  tick: [[880, 0.05, 0]],
  phase: [[520, 0.04, 0]],
  beep3: [[660, 0.14, 0]],
  setEnd: [[880, 0.16, 0], [1175, 0.3, 0.1]],
  restEnd: [[740, 0.14, 0], [988, 0.14, 0.08], [1319, 0.26, 0.08]],
  fanfare: [[523, 0.16, 0], [659, 0.16, 0.04], [784, 0.16, 0.04], [1047, 0.5, 0.04]],
};
const VIBRATION = { setEnd: [200, 100, 200], restEnd: [150], fanfare: [100, 50, 100, 50, 300], beep3: [40] };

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
      let t = ctx.currentTime;
      for (const [freq, dur, gap] of SOUNDS[name]) {
        t += gap;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.35, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.02);
        t += dur;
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
