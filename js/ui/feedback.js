// "Com'è andata?": feedback, kg usati, XP e suggerimento di progressione.
import { h } from './dom.js';
import { icon } from './icons.js';
import { mascot } from './mascot.js';
import { awardExercise, evaluateMedals, MEDALS } from '../gamification.js';
import { suggestion, applyStep } from '../progression.js';
import { mainIds } from './session.js';

const TEMPO_TEXT = ['', 'discesa lenta (4 secondi)', 'discesa lenta con pausa'];

/** Descrive in parole il passo che si propone, rispetto a quello attuale. */
export function describeStep(ex, cur, to) {
  if (to.variant !== cur.variant) return 'la variante «' + (ex.variants[to.variant] || {}).name + '»';
  if (to.kg !== cur.kg) return to.kg + ' kg';
  if (to.tempo !== cur.tempo) return TEMPO_TEXT[to.tempo] || 'ritmo normale';
  return to.reps + ' ripetizioni';
}

/**
 * o = {name, ex, p, step, setsDone, sessionId, onAwarded(), onNext()}
 * step = livello usato in questa esecuzione ({reps, tempo, variant, kg}).
 */
export function mountFeedback(root, ctx, o) {
  const bells = o.step.kg != null;
  let kg = o.step.kg;
  const kgNum = h('span', {}, String(kg));
  const kgLabel = h('strong', { class: 'kg' }, kgNum, h('span', { class: 'kg-unit' }, ' kg'));
  const setKg = v => { kg = Math.min(8, Math.max(1, v)); kgNum.textContent = String(kg); };

  const choose = feedback => {
    const at = new Date();
    let gained = 0, medals = [], after = null;
    ctx.store.updateProfile(o.name, prof => {
      const a = awardExercise(prof, { sessionId: o.sessionId, exerciseId: o.ex.id, setsDone: o.setsDone, feedback, kg: bells ? kg : null, at });
      const m = evaluateMedals(a.profile, mainIds(o.name), at);
      gained = a.gained; medals = m.newMedals; after = m.profile;
      return m.profile;
    });
    o.onAwarded();
    const used = { ...o.step, kg: bells ? kg : null };
    const sug = suggestion(after.feedback[o.ex.id] || [], o.ex, o.p, used);
    showResult(gained, medals, sug, used);
  };

  const showResult = (gained, medals, sug, used) => {
    const names = medals.map(m => (MEDALS.find(x => x.id === m.id) || {}).name).filter(Boolean);
    const sugBox = h('div', { class: 'card suggestion' });
    if (sug.kind !== 'stay') {
      const verb = sug.kind === 'up' ? 'Salire a ' : 'Scendere a ';
      sugBox.append(
        h('div', { class: 'session-title' }, verb + describeStep(o.ex, used, sug.to) + '?'),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', onclick: () => {
            ctx.store.updateProfile(o.name, prof => applyStep(prof, o.ex.id, sug.to));
            sugBox.replaceChildren(h('div', { class: 'small' }, 'Fatto: lo troverai alla prossima volta.'));
          } }, 'Accetta'),
          h('button', { class: 'btn', onclick: () => sugBox.replaceChildren(h('div', { class: 'small' }, 'Va bene, resti così.')) }, 'Ignora')));
    }
    root.replaceChildren(h('div', { class: 'screen center' },
      h('div', { class: 'party' }, mascot(o.name, { size: 72, cls: 'jump' })),
      h('h1', {}, 'Esercizio completato!'),
      h('p', { class: 'xp-gain' }, '+' + gained + ' XP'),
      ...names.map(n => h('p', { class: 'big' }, icon('medal', { size: 28 }), ' ' + n)),
      sug.kind !== 'stay' && sugBox,
      h('button', { class: 'btn primary', onclick: o.onNext }, 'Avanti')));
  };

  root.replaceChildren(h('div', { class: 'screen center' },
    h('div', { class: 'party' }, mascot(o.name, { size: 64 })),
    h('h1', {}, 'Com\'è andata?'),
    bells && h('div', { class: 'card kg-box' },
      h('div', { class: 'small' }, 'Quanti kg per mano hai usato?'),
      h('div', { class: 'row center-row' },
        h('button', { class: 'btn', 'aria-label': 'meno', onclick: () => setKg(kg - 1) }, icon('minus', { size: 22, stroke: 3 })), kgLabel,
        h('button', { class: 'btn', 'aria-label': 'più', onclick: () => setKg(kg + 1) }, icon('plus', { size: 22, stroke: 3 })))),
    h('button', { class: 'btn fb easy', onclick: () => choose('easy') }, icon('smile', { size: 26 }), 'Facile'),
    h('button', { class: 'btn fb ok', onclick: () => choose('ok') }, icon('thumb', { size: 26 }), 'Giusto'),
    h('button', { class: 'btn fb hard', onclick: () => choose('hard') }, icon('fire', { size: 26 }), 'Troppo duro'),
    h('button', { class: 'link', onclick: () => choose(null) }, 'Salta')));
}
