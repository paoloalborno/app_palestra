// La collezione: un pezzo di stemma per ogni sessione completata, nell'ordine in cui si sbloccano. Sono dati: solo linee, nel colore del profilo.
// Riquadro comune 200×200, emblema al centro (100,100). "box" è l'inquadratura per la miniatura del singolo pezzo.

const n = v => Math.round(v * 10) / 10;
const at = (r, deg) => [n(100 + r * Math.cos(deg * Math.PI / 180)), n(100 + r * Math.sin(deg * Math.PI / 180))];   // 0° = destra, 90° = basso
const path = d => '<path pathLength="1" d="' + d + '"/>';
const circle = (cx, cy, r) => '<circle pathLength="1" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
const line = (a, b) => path('M' + a + 'L' + b);
const poly = pts => path('M' + pts.map(p => p.join(' ')).join('L') + 'Z');
const star = (cx, cy, r) => poly(Array.from({ length: 10 }, (_, i) => {
  const a = (i * 36 - 90) * Math.PI / 180, k = i % 2 ? r * 0.45 : r;
  return [n(cx + k * Math.cos(a)), n(cy + k * Math.sin(a))];
}));
const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const ticks = (r1, r2, degrees) => degrees.map(d => line(at(r1, d), at(r2, d))).join('');
/** Ramo d'alloro lungo un arco: il gambo e le foglioline. */
const laurel = (r, from, to) => path('M' + at(r, from) + 'A' + r + ' ' + r + ' 0 0 ' + (to > from ? 1 : 0) + ' ' + at(r, to))
  + range(0, 4, 1).map(i => {
    const d = from + (to - from) * (i + 0.5) / 5;
    const [x, y] = at(r, d), [ox, oy] = at(r + 9, d + (to > from ? 7 : -7));
    return path('M' + x + ' ' + y + 'Q' + n((x + ox) / 2 + 4) + ' ' + n((y + oy) / 2 - 4) + ' ' + ox + ' ' + oy + 'Q' + n((x + ox) / 2 - 4) + ' ' + n((y + oy) / 2 + 4) + ' ' + x + ' ' + y);
  }).join('');
const FULL = [0, 0, 200, 200];

export const TROFEI_SESSIONE = [
  { id: 'anello', name: 'Anello', box: [50, 50, 100, 100], svg: circle(100, 100, 44) },
  { id: 'stella', name: 'Stella', box: [86, 138, 28, 28], svg: star(100, 152, 10) },
  { id: 'manubrio', name: 'Manubrio', box: [70, 156, 60, 30], svg: path('M84 171H116M84 163V179M116 163V179M77 166V176M123 166V176') },
  { id: 'alloro-sx', name: 'Alloro sinistro', box: [8, 50, 70, 110], svg: laurel(66, 125, 215) },
  { id: 'alloro-dx', name: 'Alloro destro', box: [122, 50, 70, 110], svg: laurel(66, 55, -35) },
  { id: 'corona', name: 'Corona', box: [74, 10, 52, 40], svg: path('M82 44L80 22L91 32L100 16L109 32L120 22L118 44Z') },
  { id: 'doppio-anello', name: 'Doppio anello', box: [40, 40, 120, 120], svg: circle(100, 100, 54) },
  { id: 'stelline', name: 'Stelline', box: [40, 18, 120, 30], svg: star(62, 34, 7) + star(138, 34, 7) },
  { id: 'gemme', name: 'Gemme', box: [44, 44, 112, 112], svg: [45, 135, 225, 315].map(d => { const [x, y] = at(54, d); return poly([[x, y - 6], [x + 5, y], [x, y + 6], [x - 5, y]]); }).join('') },
  { id: 'fulmine', name: 'Fulmine', box: [0, 80, 30, 40], svg: path('M17 84L6 103H14L11 117L23 97H15Z') },
  { id: 'fiamma', name: 'Fiamma', box: [170, 80, 30, 40], svg: path('M186 84C187 92 195 95 194 105C193 113 188 116 185 116C180 116 176 112 176 106C176 101 179 98 181 96C181 101 183 103 185 103C185 96 182 91 186 84Z') },
  { id: 'nastro', name: 'Nastro', box: [60, 176, 80, 24], svg: path('M68 182H132L124 189L132 196H68L76 189Z') },
  { id: 'tacche', name: 'Tacche', box: [44, 44, 112, 112], svg: ticks(46.5, 51.5, range(0, 330, 30)) },
  { id: 'perle', name: 'Perle', box: [30, 30, 140, 140], svg: [150, 170, 190, 210, -30, -10, 10, 30].map(d => { const [x, y] = at(60, d); return circle(x, y, 2); }).join('') },
  { id: 'stella-polare', name: 'Stella polare', box: [88, 0, 24, 20], svg: star(100, 8, 8) },
  { id: 'raggi', name: 'Raggi', box: FULL, svg: ticks(84, 91, [...range(145, 215, 14), ...range(-35, 35, 14)]) },
  { id: 'scudo', name: 'Scudo', box: FULL, svg: path('M100 2L188 34V104C188 152 150 184 100 199C50 184 12 152 12 104V34Z') },
  { id: 'diadema', name: 'Diadema', box: [60, 30, 80, 26], svg: path('M74 50Q100 36 126 50') + circle(100, 49, 3) },
  { id: 'medagliette', name: 'Medagliette', box: [24, 148, 152, 36], svg: circle(40, 166, 8) + circle(160, 166, 8) + star(40, 166, 4) + star(160, 166, 4) },
  { id: 'ali', name: 'Ali', box: [20, 34, 160, 40], svg: path('M58 62Q34 60 26 40M58 62Q40 66 30 56M142 62Q166 60 174 40M142 62Q160 66 170 56') },
  { id: 'angoli', name: 'Angoli', box: FULL, svg: path('M2 22V2H22M178 2H198V22M198 178V198H178M22 198H2V178') },
  { id: 'orbita', name: 'Orbita', box: FULL, svg: circle(100, 100, 73) },
  { id: 'punti-cardinali', name: 'Punti cardinali', box: FULL, svg: [0, 90, 180, 270].map(d => { const [x, y] = at(73, d); return circle(x, y, 3.5); }).join('') },
  { id: 'scudo-doppio', name: 'Scudo doppio', box: FULL, svg: path('M100 9L182 39V104C182 147 147 177 100 192C53 177 18 147 18 104V39Z') },
];
