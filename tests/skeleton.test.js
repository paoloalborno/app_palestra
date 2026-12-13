import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BONES, forward, lerpPose, checkPose, makePose } from '../js/figure/skeleton.js';

// generatore pseudo-casuale con seme fisso (mulberry32)
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const randomPose = r => {
  const a = () => (r() - 0.5) * 360;
  const limbs = () => ({ shoulder: a(), elbow: a(), hip: a(), knee: a(), ankle: a() });
  return { root: [r() * 200, r() * 120], torso: a(), neck: a(), L: limbs(), R: limbs() };
};
const flat = p => JSON.stringify(p, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));

test('le lunghezze delle ossa non cambiano mai, qualunque posa e vista', () => {
  const r = rng(42);
  for (let i = 0; i < 200; i++) {
    const pose = randomPose(r);
    for (const view of ['side', 'front']) {
      const j = forward(pose, view);
      assert.ok(Math.abs(dist(j.hip, j.chest) - BONES.torso) < 1e-6, 'busto');
      assert.ok(Math.abs(dist(j.chest, j.head) - (BONES.neck + BONES.head)) < 1e-6, 'collo+testa');
      for (const s of ['L', 'R']) {
        const q = j[s];
        assert.ok(Math.abs(dist(q.shoulder, q.elbow) - BONES.upperArm) < 1e-6, 'braccio');
        assert.ok(Math.abs(dist(q.elbow, q.wrist) - BONES.forearm) < 1e-6, 'avambraccio');
        assert.ok(Math.abs(dist(q.hip, q.knee) - BONES.thigh) < 1e-6, 'coscia');
        assert.ok(Math.abs(dist(q.knee, q.ankle) - BONES.shin) < 1e-6, 'stinco');
        assert.ok(Math.abs(dist(q.ankle, q.toe) - BONES.foot) < 1e-6, 'piede');
      }
    }
  }
});

test('lerpPose agli estremi coincide con le pose', () => {
  const r = rng(7);
  const a = randomPose(r), b = randomPose(r);
  assert.equal(flat(lerpPose(a, b, 0)), flat(a));
  assert.equal(flat(lerpPose(a, b, 1)), flat(b));
  assert.equal(flat(lerpPose(a, b, 0.5).root), flat([(a.root[0] + b.root[0]) / 2, (a.root[1] + b.root[1]) / 2]));
});

test('checkPose segnala una caviglia sotto il suolo', () => {
  const sotto = makePose({ root: [100, 71] }); // gambe dritte: caviglia a y=110
  assert.ok(checkPose(sotto).length > 0);
});

test('checkPose segnala un giunto fuori dal quadro', () => {
  assert.ok(checkPose(makePose({ root: [250, 61] })).length > 0);
});

test('checkPose non segnala una posa in piedi che tocca il suolo', () => {
  assert.deepEqual(checkPose(makePose({ root: [100, 61] })), []);
});

test('makePose con ground:feet appoggia i piedi a y=100', () => {
  const p = makePose({ root: [100, 0], torso: 35, arm: { shoulder: 20 }, leg: { hip: 80, knee: 100, ankle: 10 }, ground: 'feet' });
  const j = forward(p);
  const lowest = Math.max(j.R.ankle[1], j.R.toe[1], j.L.ankle[1], j.L.toe[1]);
  assert.ok(Math.abs(lowest - 100) < 1e-6);
  assert.deepEqual(checkPose(p), []);
});

test('makePose: L e R sono uguali salvo override', () => {
  const p = makePose({ root: [100, 60], arm: { shoulder: 30 }, L: { shoulder: 80 } });
  assert.equal(p.R.shoulder, 30);
  assert.equal(p.L.shoulder, 80);
  assert.equal(p.L.elbow, 0);
});

test('makePose con anchor porta il giunto scelto sul punto richiesto', () => {
  const p = makePose({ torso: 55, arm: { shoulder: 55 }, anchor: { joint: 'wrist', side: 'R', at: [150, 81] } });
  const w = forward(p).R.wrist;
  assert.ok(Math.abs(w[0] - 150) < 1e-6 && Math.abs(w[1] - 81) < 1e-6);
});

test('in vista frontale il braccio sinistro e il destro si aprono in versi opposti', () => {
  const p = makePose({ root: [100, 61], arm: { shoulder: 90 } });
  const j = forward(p, 'front');
  assert.ok(j.R.wrist[0] > j.chest[0]);
  assert.ok(j.L.wrist[0] < j.chest[0]);
});
