// Schermata sessione: elenco dei blocchi, cambio manubri, ripresa. Gli helper puri in cima sono testati in tests/session.test.js.
import { h } from './dom.js';
import { PLANS } from '../data/plans.js';
import { EXERCISES } from '../data/exercises.js';
import { estimateMinutes, partMinutes } from '../data/schema.js';
import { createFigure } from '../figure/render.js';
import { stepFor } from '../progression.js';
import { awardSession, evaluateMedals, levelForXp } from '../gamification.js';
import { mount as mountCelebration } from './celebration.js';
import { discardSession, sessionSnapshot } from '../storage.js';
import { ask } from './dialog.js';
import { icon } from './icons.js';
import { mascot } from './mascot.js';

export const BLOCK_ORDER = ['warmup', 'first', 'second', 'cooldown'];
export const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
const PART_LABEL = { warmup: 'Riscaldamento', first: 'Parte 1', second: 'Parte 2', cooldown: 'Defaticamento' };
const MAX_SESSION_SEC = 3 * 3600;     // se l'app resta aperta per ore, non registriamo durate assurde

/** Esercizi della sessione nell'ordine in cui si fanno: [{block, p}]. */
export function sessionItems(session) {
  return BLOCK_ORDER.flatMap(block => session.blocks[block].map(p => ({ block, p })));
}
const closed = (ip, id) => ip.doneIds.includes(id) || ip.skippedIds.includes(id);

/** Primo esercizio né fatto né saltato, oppure null se la sessione è finita. */
export function nextPending(session, ip) {
  const it = sessionItems(session).find(x => !closed(ip, x.p.exerciseId));
  return it ? it.p.exerciseId : null;
}

/** A quale data attribuire la sessione: quella di inizio (così una sessione cominciata domenica sera e finita dopo mezzanotte conta per la domenica), salvo date strane o sessioni "dimenticate" da oltre 12 ore. */
export function attributionDate(ip, now) {
  const t = Date.parse(ip.startedAt);
  if (Number.isNaN(t) || t > now.getTime() || now.getTime() - t > 12 * 3600 * 1000) return now;
  return new Date(t);
}

/** Una sessione vale come completata se si è fatta almeno metà degli esercizi delle due parti principali. */
export function isCompleteEnough(session, ip) {
  const main = [...session.blocks.first, ...session.blocks.second];
  if (main.length === 0) return true;
  return main.filter(x => ip.doneIds.includes(x.exerciseId)).length >= Math.ceil(main.length / 2);
}

/** Vero quando la parte 1 è chiusa, il cambio manubri non è stato fatto e nella parte 2 resta qualcosa da fare. */
export function needsSwap(session, ip) {
  if (ip.swapDone) return false;
  const first = session.blocks.first, second = session.blocks.second;
  return first.every(x => closed(ip, x.exerciseId)) && second.some(x => !closed(ip, x.exerciseId));
}

// ---------------------------------------------------------------- utilità condivise con exercise.js e feedback.js

/** Azzera la sessione in corso (con conferma): XP e serie fatti dentro tornano com'erano. Vero se l'ha fatto. */
export async function restartSession(ctx, name) {
  const ip = ctx.store.getState().profiles[name].inProgress;
  if (!ip) return false;
  const ok = await ask({ title: 'Ricominciare da zero?', text: 'La sessione ' + ip.sessionType + ' in corso viene azzerata: gli esercizi fatti finora non contano e perdi gli XP presi in questa sessione. I progressi delle sessioni già finite restano.', ok: 'Azzera sessione', danger: true });
  if (!ok) return false;
  ctx.store.updateProfile(name, discardSession);
  return true;
}

export const otherProfile = name => (name === 'TOPINO' ? 'ROSPOLA' : 'TOPINO');

/** Testo "3 × 8–12" o "3 × 30 s", con "per lato" se serve. */
export function prescriptionText(ex, p) {
  const amount = ex.mode === 'time' ? p.seconds + ' s' : p.reps[0] === p.reps[1] ? '' + p.reps[0] : p.reps[0] + '–' + p.reps[1];
  return p.sets + ' × ' + amount + (ex.perSide ? ' per lato' : '');
}

/** Prescrizione dell'esercizio: quella della sessione indicata, altrimenti la prima trovata, altrimenti una di riserva. */
export function findPrescription(name, exerciseId, sessionId) {
  const sessions = PLANS[name].sessions;
  const ordered = [...sessions.filter(s => s.id === sessionId), ...sessions.filter(s => s.id !== sessionId)];
  for (const s of ordered) for (const { p } of sessionItems(s)) if (p.exerciseId === exerciseId) return p;
  const ex = BY_ID[exerciseId];
  const bells = ex.tags.includes('dumbbell');
  return ex.mode === 'time'
    ? { exerciseId, sets: 2, seconds: 30, restSec: 20, startKg: null }
    : { exerciseId, sets: 3, reps: [8, 12], restSec: 60, startKg: bells ? 2 : null };
}

/** Esercizi "principali" del profilo (per la medaglia Esploratore). */
export function mainIds(name) {
  const ids = new Set();
  for (const s of PLANS[name].sessions) for (const x of [...s.blocks.first, ...s.blocks.second]) if (BY_ID[x.exerciseId].group === 'main') ids.add(x.exerciseId);
  return [...ids];
}

/** Dove andare adesso nella sessione in corso: cambio manubri, prossimo esercizio o fine. */
export function continueSession(ctx, name, sid, replace = true) {
  const prof = ctx.store.getState().profiles[name];
  const ip = prof.inProgress;
  const session = PLANS[name].sessions.find(s => s.id === sid);
  const base = '#/p/' + name;
  if (!ip || ip.sessionType !== sid) return ctx.nav(base + '/s/' + sid, { replace });
  if (needsSwap(session, ip)) return ctx.nav(base + '/s/' + sid + '?swap=1', { replace });
  const next = nextPending(session, ip);
  if (next) return ctx.nav(base + '/e/' + next + '?from=' + sid + '&run=1', { replace });
  return finishSession(ctx, name, sid);
}

let lastResult = null;     // esito dell'ultima sessione, mostrato subito dopo la fine

function finishSession(ctx, name, sid) {
  const now = new Date();
  const ip = ctx.store.getState().profiles[name].inProgress;
  const session = PLANS[name].sessions.find(s => s.id === sid);
  if (!isCompleteEnough(session, ip)) {
    // quasi tutto saltato: niente premio di sessione (gli XP dei singoli esercizi fatti restano)
    ctx.store.updateProfile(name, prof => ({ ...prof, inProgress: null }));
    lastResult = { name, sid, partial: true, done: ip.doneIds.length, total: sessionItems(session).length };
    ctx.cues.release();
    ctx.nav('#/p/' + name + '/s/' + sid + '?done=1', { replace: true });
    return;
  }
  const at = attributionDate(ip, now);
  const durationSec = Math.min(MAX_SESSION_SEC, Math.max(0, Math.round((now - new Date(ip.startedAt)) / 1000)));
  let gained = 0, medals = [], levelBefore = 0, levelAfter = 0;
  ctx.store.updateProfile(name, prof => {
    levelBefore = levelForXp(prof.xp).level;
    const a = awardSession(prof, { sessionId: ip.sessionId, sessionType: sid, at, durationSec });
    const m = evaluateMedals(a.profile, mainIds(name), now);
    gained = a.gained; medals = m.newMedals; levelAfter = levelForXp(m.profile.xp).level;
    return m.profile;
  });
  lastResult = { name, sid, gained, medals, levelBefore, levelAfter, durationSec };
  ctx.cues.play('fanfare');
  ctx.cues.release();
  ctx.nav('#/p/' + name + '/s/' + sid + '?done=1', { replace: true });
}

// ---------------------------------------------------------------- schermate

function partialScreen(root, ctx, r) {
  root.replaceChildren(h('div', { class: 'screen center' },
    h('div', { class: 'party' }, mascot(r.name, { size: 72 })),
    h('h1', {}, 'Sessione chiusa'),
    h('p', { class: 'big' }, r.done + ' esercizi su ' + r.total),
    h('p', { class: 'sub' }, 'Questa volta non conta come sessione completata, ma gli XP degli esercizi che hai fatto restano tuoi. Quando vuoi, ricominciamo.'),
    h('button', { class: 'btn primary', onclick: () => ctx.nav('#/p/' + r.name, { replace: true }) }, 'Torna alla home')));
}

function swapScreen(root, ctx, name, session, ip) {
  const other = otherProfile(name);
  const mine = session.dumbbellPart === 'second';
  const bellsOwner = mine ? name : other;
  const ownerSession = PLANS[bellsOwner].sessions.find(s => s.id === session.id);
  const first = ownerSession.blocks.second.find(x => x.startKg != null);
  const ownerProf = ctx.store.getState().profiles[bellsOwner];
  const kg = first ? (ownerProf.loads[first.exerciseId] ?? first.startKg) : null;
  root.replaceChildren(h('div', { class: 'screen center' },
    h('div', { class: 'party' }, h('span', { class: 'swap-badge' }, icon('swap', { size: 40, stroke: 2.6 }))),
    h('h1', {}, 'Cambio manubri'),
    h('p', { class: 'big' }, mine ? 'Tocca a te: prendi i manubri.' : 'Passa i manubri a ' + other + '.'),
    first && h('div', { class: 'card' },
      h('div', { class: 'small' }, mine ? 'Primo esercizio con i manubri' : 'Il primo esercizio di ' + other + ' con i manubri'),
      h('div', { class: 'session-title' }, BY_ID[first.exerciseId].name),
      h('div', { class: 'big' }, kg + ' kg per mano'),
      h('div', { class: 'small' }, 'Regola i pesi prima di iniziare. Intanto bevi un sorso d\'acqua.')),
    h('button', { class: 'btn primary', onclick: () => {
      ctx.store.updateProfile(name, p => ({ ...p, inProgress: { ...p.inProgress, swapDone: true } }));
      continueSession(ctx, name, session.id);
    } }, 'Pronto')));
}

const PART_ICON = { warmup: 'flame', first: 'bolt', second: 'bolt', cooldown: 'heart' };

/** Figurina ferma dell'esercizio (nella variante in uso), senza frecce né guide. */
function thumb(profile, ex, p, accent) {
  const variant = ex.variants.length ? ex.variants[Math.min(stepFor(profile, ex, p).variant, ex.variants.length - 1)] : null;
  const box = h('span', { class: 'thumb', 'aria-hidden': 'true' });
  createFigure(box, { ...((variant && variant.figure) || ex.figure), arrows: [], guides: [] }, { accent });
  return box;
}

/** Stringe l'inquadratura delle figurine attorno al corpo (senza suolo né ombra): si può solo quando sono in pagina. */
function cropThumbs(root) {
  for (const svg of root.querySelectorAll('.thumb svg')) {
    svg.querySelectorAll(':scope > line, :scope > rect, :scope > g[opacity="0.2"]').forEach(e => e.remove());
    const b = svg.getBBox();
    if (!b.width || !b.height) continue;
    const pad = 9;
    svg.setAttribute('viewBox', [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad].map(n => n.toFixed(1)).join(' '));
  }
}

/** L'ora divisa nelle sue parti, in proporzione alla durata. */
function timeline(session) {
  return h('div', { class: 'timeline' }, ...BLOCK_ORDER.map(b => {
    const min = partMinutes(session.blocks[b], BY_ID);
    const bells = b === session.dumbbellPart;
    return h('div', { class: 'tl' + (bells ? ' bells' : ''), style: 'flex-grow:' + Math.max(8, min), 'aria-label': PART_LABEL[b] + ', ' + min + ' minuti' + (bells ? ', con manubri' : '') },
      h('span', { class: 'tl-bar' }),
      h('span', { class: 'tl-t' }, icon(bells ? 'dumbbell' : PART_ICON[b], { size: 14, stroke: 2.2 }), min + "'"));
  }));
}

function listScreen(root, ctx, name, session) {
  const prof = ctx.store.getState().profiles[name];
  const ip = prof.inProgress && prof.inProgress.sessionType === session.id ? prof.inProgress : null;
  const other = prof.inProgress && !ip ? prof.inProgress : null;
  const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#e9a23b';
  const open = id => ctx.nav('#/p/' + name + '/e/' + id + '?from=' + session.id);
  const start = async () => {
    if (other && !(await ask({ title: 'C\'è già la sessione ' + other.sessionType + ' a metà', text: 'Se inizi la ' + session.id + ' quella a metà viene azzerata.', ok: 'Inizia la ' + session.id }))) return;
    ctx.cues.unlock().then(() => ctx.cues.play('start')); ctx.cues.wake();
    if (other) ctx.store.updateProfile(name, discardSession);
    if (!ip) {
      const startedAt = new Date().toISOString();
      ctx.store.updateProfile(name, p => ({ ...p, inProgress: { sessionId: 'se-' + startedAt, sessionType: session.id, startedAt, doneIds: [], skippedIds: [], swapDone: false, snapshot: sessionSnapshot(p) } }));
    }
    continueSession(ctx, name, session.id, false);
  };
  const block = b => {
    const withBells = b === session.dumbbellPart;
    const bellsChip = b === 'first' || b === 'second' ? h('span', { class: 'chip' + (withBells ? ' bells' : '') }, withBells ? icon('dumbbell', { size: 14, stroke: 2.6 }) : null, withBells ? 'Con manubri' : 'Senza manubri') : null;
    return h('section', { class: 'card block' },
      h('div', { class: 'block-label' }, h('h2', {}, icon(PART_ICON[b], { size: 20 }), PART_LABEL[b]), bellsChip),
      ...session.blocks[b].map(p => {
        const ex = BY_ID[p.exerciseId];
        const state = ip && ip.doneIds.includes(p.exerciseId) ? 'done' : ip && ip.skippedIds.includes(p.exerciseId) ? 'skipped' : '';
        return h('button', { class: 'ex-row ' + state, 'data-ex': p.exerciseId, onclick: () => open(p.exerciseId) },
          h('span', { class: 'thumb-wrap' }, thumb(prof, ex, p, accent),
            state && h('span', { class: 'check' }, state === 'done' ? icon('check', { size: 12, stroke: 3.4 }) : icon('minus', { size: 12, stroke: 3 }))),
          h('span', { class: 'ex-name' }, ex.name),
          h('span', { class: 'ex-meta' },
            h('span', { class: 'ex-rx' }, prescriptionText(ex, p)),
            p.startKg != null && h('span', { class: 'kg-chip' }, String(prof.loads[p.exerciseId] ?? p.startKg).replace('.', ',') + ' kg')));
      }));
  };
  root.replaceChildren(h('div', { class: 'screen' },
    h('div', { class: 'topbar' },
      h('button', { class: 'back', 'aria-label': 'Torna alla home', onclick: () => ctx.nav('#/p/' + name) }, icon('back', { size: 22, stroke: 2.8 })),
      ip ? h('span', { class: 'chip' }, ip.doneIds.length + ' fatti') : h('span')),
    h('div', { class: 'session-head' },
      h('h1', {}, 'Sessione ' + session.id),
      h('p', { class: 'sub' }, session.title),
      h('div', { class: 'row' },
        h('span', { class: 'chip' }, icon('clock', { size: 14, stroke: 2.6 }), '≈ ' + estimateMinutes(session, BY_ID) + ' min'))),
    h('button', { class: 'btn primary start', onclick: start }, icon('play', { size: 22 }), ip ? 'Riprendi sessione' : 'Inizia sessione'),
    timeline(session),
    h('p', { class: 'small with-ico' }, icon('info', { size: 18 }), 'Un esercizio da solo dà XP, ma non vale come sessione.'),
    ip && h('button', { class: 'btn', id: 'restart', onclick: async () => { if (await restartSession(ctx, name)) mount(root, ctx); } }, 'Ricomincia da zero'),
    ...BLOCK_ORDER.map(block)));
  cropThumbs(root);
}

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const sid = ctx.route.params.sessionId;
  const session = PLANS[name].sessions.find(s => s.id === sid);
  const prof = ctx.store.getState().profiles[name];
  const ip = prof.inProgress && prof.inProgress.sessionType === sid ? prof.inProgress : null;
  if (ctx.route.query.done && lastResult && lastResult.name === name) return lastResult.partial ? partialScreen(root, ctx, lastResult) : mountCelebration(root, ctx, lastResult);
  if (ctx.route.query.swap && ip && needsSwap(session, ip)) return swapScreen(root, ctx, name, session, ip);
  listScreen(root, ctx, name, session);
}
