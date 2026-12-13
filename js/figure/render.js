// Disegno SVG delle figure: manichino a segmenti arrotondati, animato tra le pose.
import { forward, lerpPose, GROUND_Y, VIEW_W, VIEW_H, BONES } from './skeleton.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function el(name, attrs = {}, parent) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const setLine = (line, a, b) => {
  line.setAttribute('x1', a[0].toFixed(2)); line.setAttribute('y1', a[1].toFixed(2));
  line.setAttribute('x2', b[0].toFixed(2)); line.setAttribute('y2', b[1].toFixed(2));
};
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Quali segmenti illuminare per ogni muscolo. Un segmento è [id, frazione di inizio, di fine] lungo l'osso.
const MUSCLES = {
  chest: [['torso', 0.45, 1]],
  back: [['torso', 0.45, 1]],
  core: [['torso', 0, 0.5]],
  neck: [['neck', 0, 1]],
  shoulders: [['shoulder', 0, 1]],
  biceps: [['upperArmL', 0, 1], ['upperArmR', 0, 1]],
  triceps: [['upperArmL', 0, 1], ['upperArmR', 0, 1]],
  forearms: [['forearmL', 0, 1], ['forearmR', 0, 1]],
  glutes: [['glute', 0, 1]],
  quads: [['thighL', 0, 1], ['thighR', 0, 1]],
  hamstrings: [['thighL', 0, 1], ['thighR', 0, 1]],
  calves: [['shinL', 0, 1], ['shinR', 0, 1]],
};

/** Geometria dei segmenti per un set di giunti. */
function segments(j) {
  const s = {
    torso: [j.hip, j.chest], neck: [j.chest, j.neckTop],
    shoulder: [j.L.shoulder, j.R.shoulder], glute: [j.hip, j.hip],
  };
  for (const side of ['L', 'R']) {
    const q = j[side];
    s['upperArm' + side] = [q.shoulder, q.elbow];
    s['forearm' + side] = [q.elbow, q.wrist];
    s['thigh' + side] = [q.hip, q.knee];
    s['shin' + side] = [q.knee, q.ankle];
    s['foot' + side] = [q.ankle, q.toe];
  }
  return s;
}
const WIDTH = { torso: 11, neck: 4, upperArmL: 5.5, upperArmR: 5.5, forearmL: 4.4, forearmR: 4.4,
  thighL: 8, thighR: 8, shinL: 6.4, shinR: 6.4, footL: 4, footR: 4 };

/** Inquadratura che contiene tutte le pose, i segni e il suolo, in proporzione 5:3. */
function fitViewBox(spec, view) {
  const poses = spec.poses;
  const samples = [];
  for (let i = 0; i < poses.length - 1; i++) for (const k of [0, 0.5, 1]) samples.push(lerpPose(poses[i], poses[i + 1], k));
  if (poses.length === 1) samples.push(poses[0]);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const take = (p, r = 0) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y0 = Math.min(y0, p[1] - r); y1 = Math.max(y1, p[1] + r); };
  for (const pose of samples) {
    const j = forward(pose, view);
    take(j.hip); take(j.chest); take(j.head, BONES.head);
    for (const s of ['L', 'R']) for (const pt of Object.values(j[s])) take(pt, 2);
  }
  for (const a of [...(spec.arrows || []), ...(spec.guides || [])]) { take(a.from); take(a.to); }
  for (const p of spec.props || []) {
    if (p.type === 'chair') { take([p.at[0] - 14, p.at[1] - 26]); take([p.at[0] + 14, GROUND_Y]); }
    if (p.type === 'wall') take([p.at[0], 0]);
  }
  take([0, GROUND_Y + 2]);
  const pad = 12;
  let w = Math.max(x1 - x0 + 2 * pad, 110), h = y1 - y0 + 2 * pad;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (w / h < 5 / 3) w = (h * 5) / 3; else h = (w * 3) / 5;
  // il suolo resta in basso: se l'inquadratura lo taglia, la si sposta in su
  let top = cy - h / 2;
  if (top + h < GROUND_Y + 6) top = GROUND_Y + 6 - h;
  return [(cx - w / 2).toFixed(1), top.toFixed(1), w.toFixed(1), h.toFixed(1)];
}

const HOLD = 350, MOVE = 1100;

/**
 * Posizione dell'animazione ping-pong (0 = prima posa, n-1 = ultima) dopo elapsedMs:
 * pausa a ogni estremo, poi movimento. Un tempo negativo vale 0 (il primo frame di
 * requestAnimationFrame può avere un orario precedente a quello di avvio).
 */
export function animationU(elapsedMs, n) {
  if (n < 2) return 0;
  const seq = [];
  for (let i = 0; i < n; i++) seq.push(i);
  for (let i = n - 2; i >= 1; i--) seq.push(i);
  const slot = HOLD + MOVE;
  const t = Math.max(0, elapsedMs) % (seq.length * slot);
  const step = Math.floor(t / slot);
  const within = t - step * slot;
  const from = seq[step], to = seq[(step + 1) % seq.length];
  const k = within < HOLD ? 0 : (within - HOLD) / MOVE;
  return from + (to - from) * k;
}

export function createFigure(container, spec, opts = {}) {
  const accent = opts.accent || '#f59e0b';
  const view = spec.view || 'side';
  const id = 'fig' + (++uid);
  const poses = spec.poses;
  const n = poses.length;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const svg = el('svg', { viewBox: fitViewBox(spec, view).join(' '), class: 'figure', role: 'img',
    'aria-label': spec.label || 'Figura dell\'esercizio', preserveAspectRatio: 'xMidYMid meet' });
  const defs = el('defs', {}, svg);
  const marker = el('marker', { id: id + 'a', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
  el('path', { d: 'M0 0 L10 5 L0 10 z', fill: accent }, marker);

  // sfondo: suolo e oggetti
  el('line', { x1: -1000, y1: GROUND_Y + 1, x2: 1000, y2: GROUND_Y + 1, stroke: '#374151', 'stroke-width': 1.2 }, svg);
  const dynamic = []; // aggiornatori legati ai giunti
  for (const p of spec.props || []) {
    const [x, y] = p.at;
    if (p.type === 'mat') {
      const w = p.w || 100;
      el('rect', { x: x - w / 2, y: GROUND_Y - 2, width: w, height: 3, rx: 1.5, fill: '#4b5563' }, svg);
    } else if (p.type === 'chair') {
      const g = el('g', { stroke: '#6b7280', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }, svg);
      const flip = p.flip ? -1 : 1;
      el('line', { x1: x - 13, y1: y, x2: x + 13, y2: y, 'stroke-width': 3 }, g);
      el('line', { x1: x - 11, y1: y, x2: x - 11, y2: GROUND_Y }, g);
      el('line', { x1: x + 11, y1: y, x2: x + 11, y2: GROUND_Y }, g);
      el('line', { x1: x + 12 * flip, y1: y, x2: x + 12 * flip, y2: y - 26 }, g);
    } else if (p.type === 'wall') {
      el('line', { x1: x, y1: 0, x2: x, y2: GROUND_Y, stroke: '#6b7280', 'stroke-width': 2 }, svg);
      for (let yy = 8; yy < GROUND_Y; yy += 10) el('line', { x1: x, y1: yy, x2: x + (p.flip ? -5 : 5), y2: yy - 5, stroke: '#4b5563', 'stroke-width': 1 }, svg);
    }
  }

  // fantasma dell'ultima posa (aiuta a capire dove si arriva)
  const ghostG = el('g', { opacity: 0.2 }, svg);
  const mkBody = (parent, colorNear, colorFar, outline = false) => {
    const body = { lines: {}, outl: {}, head: null };
    const order = [
      ['footL', colorFar], ['shinL', colorFar], ['thighL', colorFar], ['forearmL', colorFar], ['upperArmL', colorFar],
      ['torso', colorNear], ['neck', colorNear],
      ['footR', colorNear], ['shinR', colorNear], ['thighR', colorNear], ['forearmR', colorNear], ['upperArmR', colorNear],
    ];
    for (const [k, c] of order) {
      if (outline) body.outl[k] = el('line', { stroke: '#111827', 'stroke-width': WIDTH[k] + 2.4, 'stroke-linecap': 'round' }, parent);
      body.lines[k] = el('line', { stroke: c, 'stroke-width': WIDTH[k], 'stroke-linecap': 'round' }, parent);
      if (k === 'torso') body.head = el('circle', { r: BONES.head, fill: colorNear, stroke: outline ? '#111827' : 'none', 'stroke-width': 1.2 }, parent);
    }
    body.handL = el('circle', { r: 2.6, fill: colorFar }, parent);
    body.handR = el('circle', { r: 2.6, fill: colorNear }, parent);
    return body;
  };
  const updBody = (body, j) => {
    const seg = segments(j);
    for (const k of Object.keys(body.lines)) { setLine(body.lines[k], seg[k][0], seg[k][1]); if (body.outl[k]) setLine(body.outl[k], seg[k][0], seg[k][1]); }
    body.head.setAttribute('cx', j.head[0]); body.head.setAttribute('cy', j.head[1]);
    body.handL.setAttribute('cx', j.L.wrist[0]); body.handL.setAttribute('cy', j.L.wrist[1]);
    body.handR.setAttribute('cx', j.R.wrist[0]); body.handR.setAttribute('cy', j.R.wrist[1]);
  };
  const ghost = mkBody(ghostG, '#e5e7eb', '#e5e7eb');
  updBody(ghost, forward(poses[n - 1], view));

  const main = mkBody(el('g', {}, svg), '#e5e7eb', '#8b94a5', true);

  // muscoli evidenziati
  const hl = el('g', { 'stroke-linecap': 'round', fill: 'none', stroke: accent, opacity: 0.92 }, svg);
  const hlParts = [];
  for (const m of spec.highlight || []) {
    for (const [segId, f0, f1] of MUSCLES[m] || []) {
      const line = el('line', { 'stroke-width': Math.max(3, (WIDTH[segId] || 9) - 2) }, hl);
      hlParts.push({ segId, f0, f1, line });
    }
  }
  const updHl = j => {
    const seg = segments(j);
    for (const { segId, f0, f1, line } of hlParts) {
      if (segId === 'glute') {
        line.setAttribute('stroke-width', 9); setLine(line, j.hip, [j.hip[0] + 0.01, j.hip[1]]);
        continue;
      }
      const [a, b] = seg[segId];
      setLine(line, lerp2(a, b, f0), lerp2(a, b, f1));
    }
  };

  // manubri attaccati ai polsi
  const bells = [];
  for (const p of spec.props || []) {
    if (p.type !== 'dumbbell') continue;
    const hands = p.hand === 'both' || !p.hand ? ['L', 'R'] : [p.hand];
    for (const h of hands) {
      const g = el('g', {}, svg);
      if (view === 'front') {
        el('rect', { x: -7, y: -1.2, width: 14, height: 2.4, fill: '#9ca3af' }, g);
        el('rect', { x: -8.5, y: -4, width: 3.5, height: 8, rx: 1, fill: '#374151', stroke: '#9ca3af', 'stroke-width': 0.8 }, g);
        el('rect', { x: 5, y: -4, width: 3.5, height: 8, rx: 1, fill: '#374151', stroke: '#9ca3af', 'stroke-width': 0.8 }, g);
      } else {
        el('circle', { r: 4.6, fill: '#374151', stroke: '#9ca3af', 'stroke-width': 1.1 }, g);
        el('circle', { r: 1.4, fill: '#9ca3af' }, g);
      }
      bells.push({ g, h });
    }
  }
  const updBells = j => bells.forEach(({ g, h }) => g.setAttribute('transform', 'translate(' + j[h].wrist[0] + ' ' + j[h].wrist[1] + ')'));

  // frecce di movimento e linee guida
  for (const g of spec.guides || []) el('line', { x1: g.from[0], y1: g.from[1], x2: g.to[0], y2: g.to[1], stroke: '#60a5fa', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', opacity: 0.9 }, svg);
  for (const a of spec.arrows || []) el('line', { x1: a.from[0], y1: a.from[1], x2: a.to[0], y2: a.to[1], stroke: accent, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'marker-end': 'url(#' + id + 'a)' }, svg);

  container.appendChild(svg);

  function poseAt(u) {
    const i = Math.min(n - 2, Math.max(0, Math.floor(u)));
    return n === 1 ? poses[0] : lerpPose(poses[i], poses[i + 1], ease(Math.min(1, Math.max(0, u - i))));
  }
  function draw(u) {
    const j = forward(poseAt(u), view);
    updBody(main, j); updHl(j); updBells(j);
  }

  let raf = 0, t0 = 0;
  const frame = now => {
    draw(animationU(now - t0, n));
    raf = requestAnimationFrame(frame);
  };

  draw(0);
  return {
    canPlay: !reduce && n >= 2,
    play() { if (reduce || raf || n < 2) return; t0 = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
    setProgress(t) { draw(Math.min(1, Math.max(0, t)) * (n - 1)); },
    destroy() { if (raf) cancelAnimationFrame(raf); raf = 0; svg.remove(); },
  };
}
