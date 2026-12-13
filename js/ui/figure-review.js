// Pagina di revisione: tutte le figure, pose A e B affiancate, errori in rosso.
import { EXERCISES } from '../data/exercises.js';
import { createFigure } from '../figure/render.js';
import { checkPose } from '../figure/skeleton.js';

export function mountFigureReview(root, items = EXERCISES) {
  root.innerHTML = '';
  const style = document.createElement('style');
  style.textContent = '.rv{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,640px),1fr));gap:12px;padding:12px}' +
    '.rv .c{background:#1f2937;border-radius:12px;padding:10px;color:#e5e7eb;font:14px system-ui}' +
    '.rv h3{margin:0 0 6px;font-size:15px}.rv .row{display:flex;flex-wrap:wrap;gap:6px}.rv .row>div{flex:1 1 190px;background:#111827;border-radius:8px}' +
    '.rv svg{width:100%;height:auto;display:block}.rv .err{color:#f87171;font-size:12px;margin-top:4px}.rv small{color:#9ca3af}';
  root.appendChild(style);
  const grid = document.createElement('div'); grid.className = 'rv'; root.appendChild(grid);
  if (!items.length) grid.textContent = 'Nessun esercizio nel catalogo.';
  for (const ex of items) {
    const figs = [{ label: ex.name, spec: ex.figure }, ...(ex.variants || []).map(v => ({ label: ex.name + ' — ' + v.name, spec: v.figure }))];
    for (const { label, spec } of figs) {
      const card = document.createElement('div'); card.className = 'c';
      card.innerHTML = '<h3></h3><small></small>';
      card.querySelector('h3').textContent = label;
      card.querySelector('small').textContent = ex.id + ' · ' + spec.view + ' · ' + spec.poses.length + ' pose';
      const row = document.createElement('div'); row.className = 'row'; card.appendChild(row);
      const last = spec.poses.length;
      [0, 1].forEach(k => {
        const cell = document.createElement('div'); row.appendChild(cell);
        createFigure(cell, spec, { accent: '#f59e0b' }).setProgress(k);
      });
      const live = document.createElement('div'); row.appendChild(live);
      createFigure(live, spec, { accent: '#f59e0b' }).play();
      const errs = spec.poses.flatMap((p, i) => checkPose(p, spec.view).map(e => 'posa ' + (i + 1) + ': ' + e));
      if (errs.length) { const d = document.createElement('div'); d.className = 'err'; d.textContent = errs.join(' · '); card.appendChild(d); }
      grid.appendChild(card);
    }
  }
}
