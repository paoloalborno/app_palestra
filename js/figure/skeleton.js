// Scheletro 2D a cinematica diretta per le figure degli esercizi.
// Quadro 200 x 120, y verso il basso, suolo a y = 100.
// Angoli in gradi. Le lunghezze delle ossa sono fisse: il corpo non si deforma mai.
//
// Convenzione (vista laterale, la figura guarda verso +x):
//  - torso: angolo assoluto dalla verticale verso l'alto; 0 = busto dritto, + = inclinato in avanti (+x).
//  - neck: relativo al busto (+ = testa in avanti).
//  - shoulder: braccio relativo al busto; 0 = lungo il corpo, + = alzato in avanti, 180 = su.
//  - elbow: flessione (0 = braccio teso, + = avambraccio verso l'alto/avanti).
//  - hip: coscia relativa al busto; 0 = in linea con il busto, + = flessione (coscia in avanti).
//  - knee: flessione (0 = gamba tesa, + = stinco indietro).
//  - ankle: 0 = piede a 90° dallo stinco, + = punta estesa.
//  In vista frontale il lato L è specchiato: shoulder/hip positivi aprono le braccia/gambe di lato.

export const GROUND_Y = 100;
export const VIEW_W = 200;
export const VIEW_H = 120;

export const BONES = { torso: 28, neck: 5, head: 6, upperArm: 14, forearm: 13, thigh: 20, shin: 19, foot: 7 };

const SHOULDER_HALF = 6; // mezza larghezza delle spalle in vista frontale
const HIP_HALF = 3;

const rad = d => (d * Math.PI) / 180;
const dir = deg => [Math.sin(rad(deg)), -Math.cos(rad(deg))]; // 0° = su, 90° = +x
const add = (p, d, len) => [p[0] + d[0] * len, p[1] + d[1] * len];

function limb(shoulder, hip, q, torso, view, side) {
  const up = torso + 180 - q.shoulder;      // direzione del braccio
  const fa = up - q.elbow;                  // direzione dell'avambraccio
  const th = torso + 180 - q.hip;           // direzione della coscia
  const sh = th + q.knee;                   // direzione dello stinco
  const ft = sh - 90 + q.ankle;             // direzione del piede
  const mirror = view === 'front' && side === 'L';
  const chain = (origin, deg, len) => {
    const d = dir(deg);
    return add(origin, mirror ? [-d[0], d[1]] : d, len);
  };
  const elbow = chain(shoulder, up, BONES.upperArm);
  const wrist = chain(elbow, fa, BONES.forearm);
  const knee = chain(hip, th, BONES.thigh);
  const ankle = chain(knee, sh, BONES.shin);
  const toe = chain(ankle, ft, BONES.foot);
  return { shoulder, hip, elbow, wrist, knee, ankle, toe };
}

/** Posizione di tutte le articolazioni di una posa. */
export function forward(pose, view = 'side') {
  const hip = pose.root;
  const chest = add(hip, dir(pose.torso), BONES.torso);
  const neckTop = add(chest, dir(pose.torso + pose.neck), BONES.neck);
  const head = add(chest, dir(pose.torso + pose.neck), BONES.neck + BONES.head);
  const front = view === 'front';
  const sx = front ? SHOULDER_HALF : 0;
  const hx = front ? HIP_HALF : 0;
  return {
    hip, chest, neckTop, head,
    L: limb([chest[0] - sx, chest[1]], [hip[0] - hx, hip[1]], pose.L, pose.torso, view, 'L'),
    R: limb([chest[0] + sx, chest[1]], [hip[0] + hx, hip[1]], pose.R, pose.torso, view, 'R'),
  };
}

const lerp = (a, b, t) => a + (b - a) * t;
const LIMB_KEYS = ['shoulder', 'elbow', 'hip', 'knee', 'ankle'];

export function lerpPose(a, b, t) {
  const side = s => Object.fromEntries(LIMB_KEYS.map(k => [k, lerp(a[s][k], b[s][k], t)]));
  return {
    root: [lerp(a.root[0], b.root[0], t), lerp(a.root[1], b.root[1], t)],
    torso: lerp(a.torso, b.torso, t),
    neck: lerp(a.neck, b.neck, t),
    L: side('L'), R: side('R'),
  };
}

/** Elenco di errori della posa (vuoto se ok): giunti fuori dal quadro o sotto il suolo. */
export function checkPose(pose, view = 'side') {
  const j = forward(pose, view);
  const pts = { anca: j.hip, petto: j.chest, testa: j.head };
  for (const s of ['L', 'R']) for (const [k, v] of Object.entries(j[s])) pts[k + s] = v;
  const errs = [];
  for (const [name, [x, y]] of Object.entries(pts)) {
    if (x < 0 || x > VIEW_W || y < 0 || y > VIEW_H) errs.push('fuori dal quadro: ' + name);
    else if (y > GROUND_Y + 2) errs.push('sotto il suolo: ' + name);
  }
  return errs;
}

/**
 * Costruisce una posa completa. L e R sono uguali salvo gli override.
 * ground: 'feet' (piedi a terra), 'hands' (mani a terra), 'body' (corpo sdraiato: anca e petto a 5 dal suolo)
 * sistema root[1] in automatico.
 * anchor: {joint:'wrist'|'elbow'|'knee'|'ankle'|'toe', side:'L'|'R', at:[x,y]} sposta la posa (root) perché quel giunto cada sul punto.
 */
export function makePose({ root = [100, 60], torso = 0, neck = 0, arm = {}, leg = {}, L = {}, R = {}, ground = null, anchor = null, view = 'side' } = {}) {
  const base = { shoulder: 0, elbow: 0, hip: 0, knee: 0, ankle: 0, ...arm, ...leg };
  const pose = { root: [root[0], root[1]], torso, neck, L: { ...base, ...L }, R: { ...base, ...R } };
  if (ground) {
    const j = forward(pose, view);
    let lowest;
    if (ground === 'feet') lowest = Math.max(j.L.ankle[1], j.L.toe[1], j.R.ankle[1], j.R.toe[1]);
    else if (ground === 'hands') lowest = Math.max(j.L.wrist[1], j.R.wrist[1]);
    else lowest = Math.max(j.hip[1], j.chest[1]) + 5;
    pose.root[1] += GROUND_Y - lowest;
  }
  if (anchor) {
    const p = forward({ ...pose, root: [0, 0] }, view)[anchor.side || 'R'][anchor.joint];
    pose.root = [anchor.at[0] - p[0], anchor.at[1] - p[1]];
  }
  return pose;
}
