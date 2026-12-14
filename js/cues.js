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

const DEFAULT_VOLUME = 0.8;
const LEVEL = 0.2;                              // livello di una voce, prima del volume generale
const BELL_PARTIALS = [[1, 1], [2.76, 0.5], [5.4, 0.25]];   // rapporti e guadagni dei parziali della campana

/** Un oscillatore con il suo inviluppo (attacco breve, decadimento esponenziale), collegato a dest. Restituisce la fine. */
function tone(ctx, dest, { freq, start, dur, peak, attack = 0.01, drop = 0, glide = 0.04 }) {
  const osc = ctx.createOscillator(), env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  if (drop) { osc.frequency.setValueAtTime(freq, start); osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * drop), start + glide); }
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(peak, start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(env); env.connect(dest);
  osc.start(start); osc.stop(start + dur + 0.02);
  return start + dur;
}

/** Breve rumore filtrato (il "clic" del legno). */
function click(ctx, dest, { freq, start, peak }) {
  const len = Math.ceil(ctx.sampleRate * 0.03), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), env = ctx.createGain();
  src.buffer = buf; band.type = 'bandpass'; band.frequency.value = freq; band.Q.value = 1.5;
  env.gain.setValueAtTime(peak, start);
  env.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);
  src.connect(band); band.connect(env); env.connect(dest);
  src.start(start); src.stop(start + 0.03);
}

/** Catena d'uscita: voci → volume → compressore → uscita (il compressore evita saturazioni quando più suoni si sovrappongono). Restituisce il nodo del volume. */
export function createChain(ctx, volume) {
  const master = ctx.createGain();
  master.gain.value = volume;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
  master.connect(comp); comp.connect(ctx.destination);
  return master;
}

/**
 * Programma le voci sull'orologio audio a partire da startTime e restituisce il tempo di fine.
 * Serve sia a play() sia allo strumento di prova (tools/audio-check.mjs, con un contesto offline).
 */
export function scheduleVoices(ctx, destination, voices, startTime) {
  let end = startTime;
  for (const v of voices) {
    const start = startTime + v.at, g = (v.gain ?? 1) * LEVEL;
    if (v.kind === 'bell') {
      BELL_PARTIALS.forEach(([ratio, pg], i) => {
        end = Math.max(end, tone(ctx, destination, { freq: v.freq * ratio, start, dur: v.dur / (1 + 0.5 * i), peak: g * pg, attack: 0.004 }));
      });
    } else if (v.kind === 'kick') {
      end = Math.max(end, tone(ctx, destination, { freq: v.freq, start, dur: v.dur, peak: g, attack: 0.003, drop: 0.32, glide: 0.11 }));
      click(ctx, destination, { freq: 2500, start, peak: g * 0.8 });   // l'attacco che si sente anche dall'altoparlantino del telefono
    } else if (v.kind === 'wood') {
      end = Math.max(end, tone(ctx, destination, { freq: v.freq, start, dur: v.dur, peak: g, attack: 0.002, drop: 0.5 }));
      click(ctx, destination, { freq: v.freq * 2, start, peak: g * 0.7 });
    } else {
      end = Math.max(end, tone(ctx, destination, { freq: v.freq, start, dur: v.dur, peak: g, attack: 0.01 }));
    }
  }
  return end;
}

export function createCues(env = {}) {
  const Ctx = env.AudioContext || globalThis.AudioContext || globalThis.webkitAudioContext;
  const nav = env.navigator || globalThis.navigator || {};
  let ctx = null, master = null, volume = DEFAULT_VOLUME, muted = false, lock = null, wantLock = false;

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
      if (!ctx) { ctx = new Ctx(); master = createChain(ctx, volume); }
      if (ctx.state === 'suspended') await ctx.resume();
    },
    play(name) {
      const vib = VIBRATION[name];
      if (vib && nav.vibrate) { try { nav.vibrate(vib); } catch { /* non supportata */ } }
      if (muted || volume === 0 || !ctx || !master || !SOUNDS[name]) return;
      scheduleVoices(ctx, master, SOUNDS[name], ctx.currentTime);
    },
    setVolume(v) {
      volume = typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_VOLUME;
      if (master) master.gain.value = volume;
    },
    getVolume() { return volume; },
    setMuted(m) { muted = !!m; },
    async wake() { wantLock = true; await requestLock(); },
    async release() {
      wantLock = false;
      if (lock) { try { await lock.release(); } catch { /* già rilasciato */ } lock = null; }
    },
  };
}
