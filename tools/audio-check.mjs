// Prova dei suoni: li renderizza senza altoparlanti (OfflineAudioContext, in Chrome) e controlla che nessuno sia
// silenzioso o saturo. Serve il server locale acceso (node tools/serve.mjs). Uso: node tools/audio-check.mjs [volume 0-1]
import { launch } from './cdp.mjs';

const volume = Number(process.argv[2] ?? 0.8);
const B = await launch({ width: 400, height: 300, port: 9355 });
let bad = 0;
try {
  await B.goto('http://localhost:8080/', 600);
  const rows = await B.evaluate(`(async () => {
    const { SOUNDS } = await import('/js/sounds.js');
    const { scheduleVoices, createChain } = await import('/js/cues.js');
    const out = [];
    for (const [name, voices] of Object.entries(SOUNDS)) {
      const ctx = new OfflineAudioContext(1, 44100 * 3, 44100);
      scheduleVoices(ctx, createChain(ctx, ${volume}), voices, 0);
      const data = (await ctx.startRendering()).getChannelData(0);
      let peak = 0, last = 0;
      for (let i = 0; i < data.length; i++) { const a = Math.abs(data[i]); if (a > peak) peak = a; if (a > 0.005) last = i; }
      out.push({ name, peak: Math.round(peak * 1000) / 1000, ms: Math.round(last / 44.1) });
    }
    return out;
  })()`);
  for (const r of rows) {
    const flag = r.peak < 0.01 ? 'SILENZIOSO' : r.peak > 0.95 ? 'SATURO' : 'ok';
    if (flag !== 'ok') bad++;
    console.log(r.name.padEnd(11), 'picco', String(r.peak).padEnd(6), 'durata', String(r.ms).padStart(5), 'ms', flag);
  }
} finally { await B.close(); }
if (bad) { console.error(bad + ' suoni fuori limite'); process.exit(1); }
console.log('tutti i suoni sono nei limiti (volume ' + volume + ')');
