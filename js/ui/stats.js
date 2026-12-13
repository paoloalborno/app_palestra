// Componenti dei dettagli dell'esercizio: pannello a celle e avanzamento delle serie.
import { h } from './dom.js';
import { setSegments } from '../details.js';

/** Un solo pannello con le celle divise da linee sottili. cells: {value,label}[] */
export function statPanel(cells) {
  return h('div', { class: 'stats', style: '--cols:' + cells.length },
    ...cells.map(c => h('div', { class: 'stat' }, h('span', { class: 'stat-v' }, c.value), h('span', { class: 'stat-l' }, c.label))));
}

/** Segmenti uno per serie e testo "Serie 2 di 3". update(done, running) li aggiorna. */
export function setProgress(total) {
  const segs = Array.from({ length: total }, () => h('span', { class: 'seg todo' }));
  const label = h('span', { class: 'seg-label' });
  const el = h('div', { class: 'setprog' }, h('div', { class: 'segs' }, ...segs), label);
  el.update = (done, running) => {
    setSegments(total, done, running).forEach((s, i) => { segs[i].className = 'seg ' + s; });
    label.textContent = done >= total ? 'Serie finite' : 'Serie ' + (done + 1) + ' di ' + total;
  };
  el.update(0, false);
  return el;
}
