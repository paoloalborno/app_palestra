// Coriandoli su canvas: leggeri, al massimo 3 secondi, e niente se l'utente ha chiesto meno animazioni.
const COLORS = ['#f59e0b', '#ec4899', '#34d399', '#60a5fa', '#fbbf24', '#f9fafb'];

/** Lancia i coriandoli; restituisce una funzione per fermarli subito. */
export function launchConfetti(duration = 2500) {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const ms = Math.min(3000, duration);
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.width = innerWidth * dpr, H = canvas.height = innerHeight * dpr;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const parts = Array.from({ length: 90 }, () => ({
    x: Math.random() * W, y: -Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 4 * dpr, vy: (2 + Math.random() * 4) * dpr,
    s: (5 + Math.random() * 6) * dpr, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, c: COLORS[(Math.random() * COLORS.length) | 0],
  }));
  let raf = 0; const t0 = performance.now();
  const stop = () => { cancelAnimationFrame(raf); canvas.remove(); };
  const frame = now => {
    const t = now - t0;
    if (t > ms) return stop();
    g.clearRect(0, 0, W, H);
    g.globalAlpha = Math.min(1, (ms - t) / 600);     // dissolvenza finale
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.05 * dpr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); g.restore();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return stop;
}
