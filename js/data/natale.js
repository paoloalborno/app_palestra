// Adesivi di Natale in palestra: disegni a colori (riquadro 120×120) e l'albero che li raccoglie. Solo stringhe SVG, senza id.
const R = '#d8414a', RD = '#a92c38', G = '#35a066', GD = '#22704a', Y = '#f5bd4f', YD = '#d19327', W = '#fffaf0', B = '#c57c43', BD = '#99592b', I = '#8ecbea', ID = '#5b9fc6', K = '#33211c', S = '#8b95a8', SD = '#4a5568';

const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const c = (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`;
const ln = (d, col, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rr = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const at = (x, y, s, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${body}</g>`;
/** Manubrio centrato in (x, y). */
const bell = (x, y, s = 1, col = SD, turn = 0) => at(x, y, s, rr(-16, -3, 32, 6, 3, S) + rr(-24, -12, 10, 24, 4, col) + rr(14, -12, 10, 24, 4, col) + rr(-30, -8, 7, 16, 3, col) + rr(23, -8, 7, 16, 3, col), turn);
/** Kettlebell centrato in (x, y). */
const kettle = (x, y, s = 1, col = SD, shine = W) => at(x, y, s, ln('M-13 -10C-20 -38 20 -38 13 -10', col, 8) + p('M-14 -16C-34 -2 -30 26 -15 27H15C30 26 34 -2 14 -16C6 -21 -6 -21 -14 -16Z', col) + ln('M-19 -2q-4 9 0 17', shine, 3.5));
const face = (x, y, d = 8) => c(x - d, y, 2.6, K) + c(x + d, y, 2.6, K) + ln(`M${x - 6} ${y + 7}q6 6 12 0`, K, 2.4) + c(x - d - 5, y + 7, 3.2, '#f08a8a') + c(x + d + 5, y + 7, 3.2, '#f08a8a');
const points = (x, y, r, inner = .48) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const a = (i * 36 - 90) * Math.PI / 180, k = i % 2 ? r * inner : r;
  return (x + k * Math.cos(a)).toFixed(1) + ' ' + (y + k * Math.sin(a)).toFixed(1);
}).join('L') + 'Z';
const star = (x, y, r, f) => p(points(x, y, r), f, `stroke="${f}" stroke-width="2" stroke-linejoin="round"`);
const holly = (x, y, s = 1) => at(x, y, s, p('M0 0q-8-14-22-10q4 4 1 8q6 0 6 8q5-4 8 1q3-6 7-7z', G) + p('M0 0q8-14 22-10q-4 4-1 8q-6 0-6 8q-5-4-8 1q-3-6-7-7z', GD) + c(-4, 1, 4.5, R) + c(5, 0, 4.5, R) + c(0, -6, 4.5, RD));
const bow = (x, y, s = 1, col = R, dark = RD) => at(x, y, s, p('M0 0C-6-16-26-14-22-2S-8 8 0 0Z', col) + p('M0 0C6-16 26-14 22-2S8 8 0 0Z', col) + p('M-3 2L-14 20L-6 18L-2 24L2 4Z', dark) + p('M3 2L14 20L6 18L2 24L-2 4Z', dark) + c(0, 0, 6, dark));
const santa = (x, y, s = 1) => at(x, y, s, p('M-22 0C-20-24 4-34 24-22L30-6Q22-16 14-14L20 0Z', R) + p('M14-14Q22-16 30-6L24-22Q18-27 10-28C20-20 20-8 20 0Z', RD) + rr(-27, -4, 52, 11, 5.5, W) + c(30, -4, 7, W));

export const ART = {
  // --- medaglie
  partenza: rr(50, 18, 20, 14, 3, Y) + ln('M60 18v-7', Y, 4) + c(60, 70, 40, R) + p('M60 30a40 40 0 0 1 0 80c20-8 30-24 30-40s-10-32-30-40z', RD) + p('M21 62q39 14 78 0v18q-39 14-78 0z', W) + bell(60, 78, .72, GD) + ln('M34 52q4-12 15-16', W, 5),
  zenzero: ln('M60 62L30 42M60 62L90 42', B, 17) + ln('M58 84L45 108M62 84L75 108', B, 18) + rr(44, 54, 32, 40, 13, B) + c(60, 46, 21, B) + bell(60, 24, 1.45) + c(30, 38, 8, B) + c(90, 38, 8, B) + face(60, 43, 7) + c(60, 70, 3.6, G) + c(60, 82, 3.6, R) + ln('M38 101l10 6M82 101l-10 6M33 48l7-8M87 48l-7-8', W, 3),
  calza: bell(52, 26, .8, SD, -62) + bell(82, 22, .8, GD, -108) + p('M36 36h42v42q0 14-10 22L52 108q-14 8-24-3t2-22l16-12q6-5 6-13z', R) + p('M28 105q-10-11 2-22l10-7q14 6 15 28l-3 4q-14 8-24-3z', G) + rr(32, 32, 50, 18, 7, W) + star(61, 67, 11, Y) + ln('M42 41h30', ID, 3),
  pupazzo: c(60, 86, 29, W) + p('M82 76a29 29 0 0 1-29 39c27 9 51-17 29-39z', '#cfe4f2') + c(60, 46, 23, W) + rr(38, 62, 44, 11, 5, R) + p('M70 68l14 24-11 4-9-24z', RD) + santa(58, 29, .9) + face(60, 45, 8) + p('M60 49l15 4-15 4z', '#f08b34') + ln('M36 82L18 92', BD, 5) + bell(20, 94, .62, SD, 62) + c(62, 88, 3.5, K) + c(62, 101, 3.5, K),
  globo: c(60, 56, 44, I) + p('M22 78q20-14 40-6t36 0a44 44 0 0 1-76 0z', W) + p('M60 26l18 24H69l16 22H35l16-22h-9z', G) + p('M60 26l18 24H69l16 22H60z', GD) + rr(55, 71, 10, 10, 2, BD) + star(60, 24, 9, Y) + c(48, 58, 3.6, R) + c(70, 62, 3.6, Y) + c(62, 45, 3.2, R) + [[30, 40], [40, 24], [86, 38], [94, 58], [28, 62], [80, 22]].map(([x, y]) => c(x, y, 2.4, W)).join('') + ln('M28 46q4-18 20-25', W, 4) + p('M28 92h64l10 22H18z', R) + rr(16, 110, 88, 8, 4, RD) + bell(60, 102, .6, Y),
  abetePesi: rr(55, 12, 10, 100, 4, S) + rr(14, 90, 92, 18, 9, GD) + rr(24, 70, 72, 18, 9, G) + rr(34, 50, 52, 18, 9, GD) + rr(43, 31, 34, 17, 8.5, G) + ln('M22 96h24M32 76h18M42 56h12', W, 3) + c(78, 99, 4, R) + c(68, 79, 4, Y) + c(70, 59, 4, R) + star(60, 17, 13, Y) + rr(42, 108, 36, 8, 4, SD),
  bilanciere: rr(8, 62, 104, 8, 4, S) + rr(20, 36, 14, 60, 6, R) + rr(34, 46, 10, 40, 4, RD) + rr(86, 36, 14, 60, 6, G) + rr(76, 46, 10, 40, 4, GD) + ln('M24 44v18M90 44v18', W, 3.5) + bow(60, 62, 1.15, Y, YD) + [[30, 18], [60, 10], [92, 20]].map(([x, y]) => star(x, y, 7, Y)).join(''),
  shaker: ln('M72 44V16q0-9 9-9t9 9v8', W, 8) + ln('M72 34l8-5M72 20l9-3M88 10l1 9', R, 3.5) + p('M30 44h60l-7 64q-1 8-9 8H46q-8 0-9-8z', G) + p('M70 44h20l-7 64q-1 8-9 8h-8q8-20 4-72z', GD) + rr(26, 34, 68, 14, 6, R) + rr(44, 25, 22, 11, 4, RD) + p('M33 66h54l-2 24H35z', W) + bell(60, 78, .55, R) + ln('M38 52v8M39 97l1 9', W, 3.5),

  // --- album: un addobbo a sessione
  pallina: rr(50, 16, 20, 14, 3, Y) + ln('M60 16v-6', Y, 4) + c(60, 70, 42, G) + p('M60 28a42 42 0 0 1 0 84c22-8 32-25 32-42s-10-34-32-42z', GD) + kettle(60, 78, .8, Y, W) + ln('M31 54q4-13 17-18', W, 5),
  kettlebell: ln('M38 50C22 0 98 0 82 50', SD, 11) + p('M38 40C12 56 14 108 36 112H84C106 108 108 56 82 40C68 32 52 32 38 40Z', R) + p('M82 40c26 16 24 68 2 72H70c22-18 24-54 12-72z', RD) + ln('M27 62q-6 16 2 32', W, 5) + bow(60, 68, 1.05, G, GD) + holly(92, 108, .7),
  borraccia: rr(36, 46, 48, 68, 16, I) + p('M64 46h4q16 0 16 16v36q0 16-16 16h-8q14-14 4-68z', ID) + rr(46, 32, 28, 18, 5, SD) + santa(58, 30, .9) + rr(36, 70, 48, 26, 0, W) + p(points(60, 83, 11), R) + ln('M44 56v8', W, 4),
  zuccherino: at(60, 62, 1, rr(-34, -7, 68, 14, 7, W) + ln('M-24 -6l8 12M-6 -6l8 12M12 -6l8 12', R, 6) + rr(-48, -30, 22, 60, 10, R) + rr(26, -30, 22, 60, 10, R) + ln('M-48 -14l22-10M-48 8l22-10M26 -14l22-10M26 8l22-10', W, 6), -24) + [[26, 26], [94, 96], [96, 28]].map(([x, y]) => star(x, y, 7, Y)).join(''),
  scarpa: p('M14 76V50q10-8 20 0q4 14 18 12l12-8l16 14q28 4 28 20v4H14z', R) + p('M14 76q30 8 58-2q14 14 36 14v4H14z', RD) + rr(12, 90, 98, 14, 7, W) + ln('M52 66l10 10M62 59l10 11', W, 4) + rr(14, 46, 20, 10, 5, W) + holly(34, 72, .75) + star(88, 38, 11, Y),
  pacco: rr(24, 62, 72, 50, 6, G) + rr(70, 62, 26, 50, 4, GD) + rr(18, 52, 84, 18, 6, G) + rr(52, 52, 16, 60, 0, Y) + bell(60, 36, 1.15, R) + bow(60, 54, .8, Y, YD),
  renna: ln('M42 36L32 14M36 24L22 22M78 36L88 14M84 24L98 22', BD, 7) + at(26, 56, 1, p('M0 0q-18-6-18 8q10 10 22 2z', BD)) + at(94, 56, 1, p('M0 0q18-6 18 8q-10 10-22 2z', BD)) + p('M30 56q0-28 30-28t30 28q0 20-10 34q-6 22-20 22t-20-22q-10-14-10-34z', B) + p('M42 88q18-14 36 0q-4 24-18 24t-18-24z', '#efd2ae') + rr(30, 42, 60, 12, 6, G) + ln('M36 48h48', W, 3) + c(47, 68, 3.6, K) + c(73, 68, 3.6, K) + c(60, 90, 9, R) + c(57, 87, 2.6, W) + ln('M52 103q8 6 16 0', K, 2.6) + bell(60, 14, .55),
  campana: ln('M50 22q10-16 20 0', YD, 6) + p('M60 20c-24 0-30 20-31 40c-1 18-6 24-13 30h88c-7-6-12-12-13-30c-1-20-7-40-31-40z', Y) + p('M60 20c24 0 30 20 31 40c1 18 6 24 13 30H74c12-20 8-58-14-70z', YD) + rr(12, 86, 96, 12, 6, Y) + kettle(60, 108, .42, SD) + holly(60, 34, .9) + ln('M38 72q0-20 8-30', W, 5),
  disco: c(60, 60, 34, SD) + c(60, 60, 25, S) + c(60, 60, 8, K) + Array.from({ length: 12 }, (_, i) => {
    const a = i * 30 * Math.PI / 180;
    return at(+(60 + 41 * Math.cos(a)).toFixed(1), +(60 + 41 * Math.sin(a)).toFixed(1), 1, p('M-13 0q13-14 26 0q-13 14-26 0z', i % 2 ? G : GD), i * 30 + 70);
  }).join('') + [20, 100, 160, 220, 320].map(g => c(+(60 + 41 * Math.cos(g * Math.PI / 180)).toFixed(1), +(60 + 41 * Math.sin(g * Math.PI / 180)).toFixed(1), 4.5, R)).join('') + bow(60, 98, .85),
  tappetino: rr(16, 42, 78, 48, 10, G) + p('M16 66h78v14q0 10-10 10H26q-10 0-10-10z', GD) + `<ellipse cx="94" cy="66" rx="14" ry="24" fill="${W}"/>` + ln('M94 52c9 0 10 26 0 27c-8 0-8-17 0-17c4 0 4 7 1 7', GD, 3.5) + rr(36, 40, 10, 52, 3, R) + rr(62, 40, 10, 52, 3, R) + bow(54, 42, .85) + holly(30, 104, .7),
  cappello: bell(60, 88, 1.6, SD) + santa(56, 66, 1.45) + [[20, 30], [100, 26], [104, 60]].map(([x, y]) => star(x, y, 7, Y)).join(''),
  biscotto: p(points(60, 64, 52, .56), B, `stroke="${B}" stroke-width="12" stroke-linejoin="round"`) + p(points(60, 64, 37, .56), 'none', `stroke="${W}" stroke-width="4" stroke-linejoin="round"`) + bell(60, 66, .78, R) + c(60, 34, 3.5, G) + c(34, 56, 3.5, R) + c(86, 56, 3.5, R) + c(44, 90, 3.5, G) + c(76, 90, 3.5, G),
};

/** Un addobbo per ogni sessione di Natale, in quest'ordine. */
export const XMAS_STICKERS = [
  { id: 'pallina', name: 'Pallina kettlebell' },
  { id: 'kettlebell', name: 'Kettlebell regalo' },
  { id: 'zuccherino', name: 'Manubrio di zucchero' },
  { id: 'borraccia', name: 'Borraccia in festa' },
  { id: 'scarpa', name: 'Scarpa sulla neve' },
  { id: 'renna', name: 'Renna in forma' },
  { id: 'pacco', name: 'Pacco pesante' },
  { id: 'biscotto', name: 'Biscotto forzuto' },
  { id: 'tappetino', name: 'Tappetino col fiocco' },
  { id: 'campana', name: 'Campana da palestra' },
  { id: 'cappello', name: 'Cappello sul manubrio' },
  { id: 'disco', name: 'Ghirlanda a disco' },
];

export const MEDAL_ART = {
  'first-session': 'partenza', sessions: 'zenzero', 'perfect-week': 'calza', streak: 'pupazzo',
  'cycle-complete': 'globo', 'variant-up': 'abetePesi', 'new-max-load': 'bilanciere', explorer: 'shaker',
};

/** Bordo chiaro da adesivo: la stessa sagoma, ingrossata, sotto il disegno (senza filtri: leggero sul telefono). */
function rim(body) {
  return '<g fill="' + W + '" stroke="' + W + '" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">' + body
    .replace(/fill="(?!none)[^"]*"/g, 'fill="' + W + '"')
    .replace(/stroke="[^"]*"/g, 'stroke="' + W + '"')
    .replace(/stroke-width="([\d.]+)"/g, (_, n) => 'stroke-width="' + (Number(n) + 10) + '"') + '</g>';
}
const piece = key => rim(ART[key]) + ART[key];
const wrap = (box, body) => '<svg viewBox="' + box + '" aria-hidden="true" focusable="false">' + body + '</svg>';

export const stickerSvg = key => wrap('-8 -8 136 136', piece(key));

// ---------------------------------------------------------------- l'albero

/** Dove si appendono gli addobbi (centri), nell'ordine in cui arrivano: sparsi, così è bello anche a metà. */
export const TREE_SPOTS = [
  [186, 190], [160, 232], [212, 144], [212, 272], [160, 144], [186, 96],
  [138, 190], [234, 190], [160, 272], [108, 272], [264, 272], [210, 232],
];

export function treeSvg(count) {
  const n = Math.min(count, TREE_SPOTS.length);
  const tree = p('M186 46l60 80h-28l58 76h-34l60 88H70l60-88H96l58-76h-28z', GD, `stroke="${GD}" stroke-width="16" stroke-linejoin="round"`)
    + p('M186 46l60 80h-28l58 76h-34l60 88H186z', '#1b5c3d') + rr(170, 294, 32, 30, 4, BD)
    + ln('M146 118q42 20 80-6M112 186q68 32 150-12M94 254q92 46 190-4', Y, 4);
  const spots = TREE_SPOTS.map(([x, y], i) => (i < n
    ? '<g transform="translate(' + (x - 25) + ' ' + (y - 25) + ') scale(.42)"><g class="orn' + (i === n - 1 ? ' newest' : '') + '">' + piece(XMAS_STICKERS[i].id) + '</g></g>'
    : c(x, y, 9, '#ffffff', 'opacity=".13"'))).join('');
  const tip = '<g class="tip' + (count >= 8 ? ' on' : '') + '">' + star(186, 34, 24, count >= 8 ? Y : '#4b5a54') + '</g>';
  return wrap('44 0 284 332', tree + tip + spots);
}
