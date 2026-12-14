// Tab Obiettivo: cosa aspettarsi in 4 settimane (tabella), le tue misure e come verificarle. Solo stime prudenti, mai rimproveri.
import { h } from './dom.js';
import { icon } from './icons.js';
import { rangeBar, fold, tile } from './fx.js';
import { GOALS } from '../data/goals.js';
import { sessionCalories, cycleCalories, countSessions, strengthChange, judge, parseMeasure } from '../goals.js';
import { addMeasure, measuresInCycle, measureSpan } from '../measures.js';
import { toISODate } from '../time.js';

const DAY_MS = 86400000;
const fmt = n => String(Math.round(Math.abs(n) * 10) / 10).replace('.', ',');
const signed = n => (n > 0 ? '+' + fmt(n) : n < 0 ? '−' + fmt(n) : '0');
const VERDICT = {
  inLinea: 'In linea',
  presto: 'Ancora presto per dirlo',
  sotto: "Un po' sotto: contano anche alimentazione e sonno",
  sopra: "Un po' sopra l'atteso",
  oltre: "Più dell'atteso: ottimo ritmo, ascolta il tuo corpo",
};
const STEPS = [
  ['scale', 'Peso · ogni settimana', 'Una volta a settimana, al mattino a digiuno, dopo il bagno e con gli stessi vestiti.'],
  ['tape', 'Vita · ogni 4 settimane', "All'altezza dell'ombelico, a fine espirazione, senza stringere il metro."],
  ['camera', 'Foto · inizio e fine', 'Di profilo, a inizio e a fine mese, con la stessa luce e la stessa posa.'],
  ['dumbbell', 'Forza · automatica', "Ci pensa l'app, confrontando i kg che registri a fine esercizio."],
  ['trend', 'Guarda la tendenza', 'Conta la tendenza di 3–4 settimane, non il singolo giorno: il peso oscilla anche di 1 kg.'],
];
const ROW_ICON = { calorie: 'flame', peso: 'scale', vita: 'tape', massa: 'body', forza: 'dumbbell' };

const round1 = n => Math.round(n * 10) / 10;
const rangeText = r => (r.id === 'forza' ? 'Da +' + fmt(r.low) + ' a +' + fmt(r.high) + ' ' + r.unit : 'Da ' + signed(r.low) + ' a ' + signed(r.high) + ' ' + r.unit);

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const render = flash => {
    const profile = ctx.store.getState().profiles[name];
    const G = GOALS[name];
    const cycle = profile.cycles.find(c => !c.closedAt) || null;
    const goalSessions = cycle ? cycle.goalSessions : 8;
    const done = countSessions(profile, cycle);
    const lastM = profile.measures[profile.measures.length - 1] || null;
    const weight = lastM ? lastM.weightKg : null;
    const span = measureSpan(profile.measures, cycle);
    const days = span ? (new Date(span.last.at) - new Date(span.first.at)) / DAY_MS : 0;
    const readyMeasures = days >= 21;
    const inside = measuresInCycle(profile.measures, cycle);
    const waists = inside.filter(m => m.waistCm !== null);

    /** Cosa mostrare in ogni riga: atteso, risultato e giudizio. */
    const rowInfo = r => {
      if (r.id === 'calorie') {
        const exp = sessionCalories(3600 * goalSessions, weight);
        const cal = cycleCalories(profile, cycle, weight);
        return { expected: exp ? exp.low + '–' + exp.high + ' kcal' : '—',
          result: cal ? cal.low + '–' + cal.high + ' kcal' : '—', verdict: cal ? cal.sessions + (cal.sessions === 1 ? ' sessione fatta' : ' sessioni fatte') : 'Inserisci il tuo peso per vedere le calorie', plain: true };
      }
      let value = null, ready = false;
      if (r.id === 'peso' && span && days > 0) { value = round1(span.last.weightKg - span.first.weightKg); ready = readyMeasures; }
      if (r.id === 'vita' && waists.length >= 2) {
        const a = waists[0], b = waists[waists.length - 1];
        value = round1(b.waistCm - a.waistCm); ready = (new Date(b.at) - new Date(a.at)) / DAY_MS >= 21;
      }
      if (r.id === 'forza') { value = strengthChange(profile.sets, cycle ? cycle.startWeek : '0000-00-00'); ready = value !== null && done >= 2; }
      if (r.id === 'massa') return { expected: rangeText(r), result: '—', verdict: 'Non si misura a casa', plain: true };
      const text = value === null ? '—' : (r.id === 'forza' ? signed(value) + ' %' : signed(value) + ' ' + r.unit);
      const verdict = judge(r, value, ready);   // stesso intervallo mostrato in "Atteso"
      return { expected: rangeText(r), result: text, value, bar: true, verdict: VERDICT[verdict], good: verdict === 'inLinea' };
    };

    const rows = G.rows.map(r => {
      const i = rowInfo(r);
      return h('details', { class: 'grow' }, h('summary', {},
        h('div', { class: 'grow-head' },
          h('span', { class: 'ico-disc' }, icon(ROW_ICON[r.id] || 'target', { size: 22 })),
          h('div', { class: 'grow-title' }, h('div', { class: 'grow-label' }, r.label, icon('info', { size: 16, cls: 'grow-info' })), h('div', { class: 'gcol-t' }, 'Atteso ' + i.expected.replace(/^Da /, 'da '))),
          h('span', { class: 'gcol-v' }, i.result)),
        i.bar && rangeBar(r.low, r.high, i.value),
        i.verdict && h('div', { class: 'gcol-s' + (i.good ? ' good' : '') }, i.good && icon('check', { size: 15, stroke: 3 }), i.verdict),
        ), h('div', { class: 'fold-body' }, h('p', {}, r.how)));
    });

    // ---- le tue misure
    const message = h('p', { class: 'note', role: 'status', hidden: !flash }, flash || '');
    const say = text => { message.hidden = false; message.textContent = text; };
    const wIn = h('input', { type: 'text', inputmode: 'decimal', id: 'weight', autocomplete: 'off', placeholder: weight ? fmt(weight) : 'es. 72,5' });
    const hIn = h('input', { type: 'text', inputmode: 'decimal', id: 'waist', autocomplete: 'off', placeholder: 'es. 80' });
    const saveBtn = h('button', { class: 'btn primary', id: 'save-measure', onclick: () => {
      const w = parseMeasure(wIn.value, 'weight');
      if (w === null) return say('Scrivi il peso in kg, per esempio 72,5 (tra 20 e 300).');
      const raw = hIn.value.trim();
      const waist = raw === '' ? null : parseMeasure(raw, 'waist');
      if (raw !== '' && waist === null) return say('Scrivi la vita in cm, per esempio 80 (tra 30 e 250), oppure lasciala vuota.');
      ctx.store.updateProfile(name, p => addMeasure(p, { at: toISODate(new Date()), weightKg: w, waistCm: waist }));
      render('Misura registrata.');
    } }, 'Registra');
    const history = profile.measures.slice(-5).reverse().map(m => h('div', { class: 'hist' },
      h('span', {}, new Date(m.at + 'T00:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })),
      h('span', {}, fmt(m.weightKg) + ' kg'),
      h('span', { class: 'small' }, m.waistCm !== null ? 'vita ' + fmt(m.waistCm) + ' cm' : '')));

    root.replaceChildren(h('div', { class: 'screen goal' },
      h('div', { class: 'page-title' }, h('h1', {}, 'Obiettivo'), h('p', { class: 'sub' }, G.headline)),
      h('h2', {}, 'In 4 settimane'),
      fold('info', 'Come sono fatte le stime', h('p', {}, '8 sessioni. ' + G.assumptions)),
      h('section', { class: 'panel grows' }, ...rows),
      h('h2', { class: 'section' }, 'I tuoi numeri'),
      h('section', { class: 'card' },
        h('p', { class: 'small with-ico' }, icon('lock', { size: 16 }), 'Restano solo su questo telefono.'),
        h('div', { class: 'grid2' },
          h('label', { class: 'field' }, 'Peso (kg)', wIn),
          h('label', { class: 'field' }, 'Vita (cm, facoltativa)', hIn)),
        saveBtn, message,
        history.length > 0 && h('div', { class: 'hists' }, ...history)),
      h('h2', { class: 'section' }, 'Come verificare'),
      h('div', { class: 'gtiles' }, ...STEPS.map(([ic, title, text]) => tile(ic, title, h('p', {}, text)))),
      h('p', { class: 'small' }, 'Sono stime, non un consiglio medico. Se hai dubbi sulla salute o sull\'alimentazione, parlane con il medico.')));
  };
  render();
}
