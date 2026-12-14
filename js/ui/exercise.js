// Schermata esercizio: figura, timer, serie, recuperi. Il timer legge sempre l'orologio (vedi player.js).
import { h } from './dom.js';
import { icon } from './icons.js';
import { createFigure } from '../figure/render.js';
import { detailCells, muscleLabel } from '../details.js';
import { statPanel, setProgress } from './stats.js';
import { createPlayer } from '../player.js';
import { bestCue } from '../cues.js';
import { stepFor } from '../progression.js';
import { mountFeedback } from './feedback.js';
import { BY_ID, findPrescription, prescriptionText, sessionItems, continueSession } from './session.js';
import { PLANS } from '../data/plans.js';

const PHASE_TEXT = { down: 'Scendi piano', hold: 'Fermo', up: 'Spingi' };
const SIDE_TEXT = { L: 'Lato sinistro', R: 'Lato destro' };
const secs = ms => Math.max(0, Math.ceil(ms / 1000));

export function mount(root, ctx) {
  const name = ctx.route.params.profile;
  const ex = BY_ID[ctx.route.params.exerciseId];
  if (!ex) { ctx.nav('#/p/' + name, { replace: true }); return; }
  const fromId = ctx.route.query.from || null;
  const profile = ctx.store.getState().profiles[name];
  const inSession = ctx.route.query.run === '1' && !!profile.inProgress && profile.inProgress.sessionType === fromId;
  const sessionId = inSession ? profile.inProgress.sessionId : 'solo:' + new Date().toISOString();
  const p = findPrescription(name, ex.id, fromId);
  const step = stepFor(profile, ex, p);
  const spec = ex.variants.length ? (ex.variants[Math.min(step.variant, ex.variants.length - 1)] || {}).figure || ex.figure : ex.figure;
  const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#f59e0b';

  let totalMs = 0;
  let guided = true;            // predefinito: guidato (solo per esercizi a ripetizioni)
  let player = null, paused = false, setsDone = 0, finished = false, timer = null;

  // ---- elementi
  const figBox = h('div', { class: 'fig' });
  const fig = createFigure(figBox, spec, { accent });
  // Anteprima: prima di avviare si può far girare l'animazione per vedere come si fa il movimento
  let previewing = false;
  const previewBtn = h('button', { class: 'chip-btn fig-preview', type: 'button' });
  const paintPreview = () => previewBtn.replaceChildren(icon(previewing ? 'pause' : 'play', { size: 16 }), previewing ? 'Ferma' : 'Anteprima');
  paintPreview();
  previewBtn.addEventListener('click', () => {
    previewing = !previewing;
    if (previewing) fig.play(); else { fig.stop(); fig.setProgress(0); }
    paintPreview();
  });
  if (fig.canPlay) figBox.append(previewBtn);
  const big = h('div', { class: 'big-count', 'aria-live': 'polite' });
  const caption = h('div', { class: 'caption' });
  const sub = h('div', { class: 'small' });
  const mainBtn = h('button', { class: 'btn primary xl' });
  const sideBtn = h('button', { class: 'btn' });
  const plusBtn = h('button', { class: 'btn' }, icon('plus', { size: 18, stroke: 3 }), '15 s');
  const modeBtn = h('button', { class: 'btn small-btn' });
  const controls = h('div', { class: 'controls' });
  const stage = h('section', { class: 'stage' }, big, caption, sub);
  const barFill = h('div', { class: 'timebar-fill' });
  const barLeft = h('span'), barRight = h('span');
  const bar = h('div', { class: 'timeblock' },
    h('div', { class: 'timebar', role: 'progressbar', 'aria-label': 'Tempo rimasto' }, barFill),
    h('div', { class: 'timebar-meta' }, barLeft, barRight));

  const items = fromId && inSession ? sessionItems(PLANS[name].sessions.find(s => s.id === fromId)) : null;
  const idx = items ? items.findIndex(x => x.p.exerciseId === ex.id) + 1 : 0;
  const topBar = h('div', { class: 'topbar' },
    h('button', { class: 'back', 'aria-label': 'Indietro', onclick: () => history.back() }, icon('back', { size: 22, stroke: 2.8 })),
    items && h('span', { class: 'chip' }, 'Esercizio ' + idx + ' di ' + items.length),
    items ? h('button', { class: 'chip-btn', onclick: () => {
      ctx.store.updateProfile(name, pr => ({ ...pr, inProgress: { ...pr.inProgress, skippedIds: [...pr.inProgress.skippedIds, ex.id] } }));
      continueSession(ctx, name, fromId);
    } }, 'Salta', icon('skip', { size: 16, stroke: 2.6 })) : h('span'));

  const setProg = setProgress(p.sets);
  const muscles = ex.muscles.map(muscleLabel).filter(Boolean);
  const info = h('div', { class: 'info' },
    muscles.length > 0 && h('div', { class: 'tags' }, ...muscles.map(m => h('span', { class: 'chip' }, m))),
    h('h2', {}, 'Come si fa'),
    h('ol', { class: 'cues' }, ...ex.cues.map(c => h('li', {}, c))),
    h('h2', {}, 'Errori comuni'),
    h('ul', { class: 'mistakes' }, ...ex.mistakes.map(m => h('li', { class: 'with-ico' }, icon('close', { size: 18, stroke: 2.6 }), h('span', {}, m)))),
    (ex.easier || ex.harder) && h('div', { class: 'card' },
      ex.easier && h('div', { class: 'with-ico' }, icon('minus', { size: 18, stroke: 2.6 }), h('span', {}, h('strong', {}, 'Più facile: '), ex.easier)),
      ex.harder && h('div', { class: 'with-ico' }, icon('plus', { size: 18, stroke: 2.6 }), h('span', {}, h('strong', {}, 'Più difficile: '), ex.harder))));

  const screen = h('div', { class: 'screen exercise', 'data-phase': 'ready' },
    topBar, figBox,
    h('h1', { class: 'ex-title' }, ex.name),
    statPanel(detailCells(ex, p, step)),
    setProg,
    ex.variants.length > 0 && h('div', { class: 'small' }, 'Livello: ' + (ex.variants[step.variant] || ex.variants[0]).name),
    bar, stage, controls, modeBtn, info);
  root.replaceChildren(screen);

  // ---- logica
  const newPlayer = () => { player = createPlayer(ex, p, { now: () => Date.now(), guided: ex.mode === 'time' || guided, step }); totalMs = 0; };
  newPlayer();

  const handle = () => {
    if (!player || finished) return;
    const evs = player.tick();
    const hasDone = evs.some(e => e.type === 'done');
    for (const e of evs) if (e.type === 'setEnd') setsDone += 1;
    const cue = bestCue(evs);          // un solo segnale, anche dopo un lungo periodo in background
    if (cue) ctx.cues.play(cue);
    if (hasDone) { finish(); return; }
    refresh();
  };

  const mmss = ms => { const s = secs(ms); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /** Barra del tempo totale: parte piena e scende a 0. Senza tempo calcolabile (ripetizioni manuali) scende per serie. */
  const paintBar = s => {
    const pr = player.progress();
    if (pr) {
      totalMs = Math.max(totalMs, pr.totalMs);
      barFill.style.transform = 'scaleX(' + (totalMs > 0 ? pr.remainingMs / totalMs : 0).toFixed(4) + ')';
      barLeft.textContent = 'Tempo rimasto ' + mmss(pr.remainingMs);
      barRight.textContent = 'su ' + mmss(totalMs);
    } else {
      const left = Math.max(0, p.sets - setsDone);
      barFill.style.transform = 'scaleX(' + (left / p.sets).toFixed(4) + ')';
      barLeft.textContent = left === 1 ? 'Manca 1 serie' : 'Mancano ' + left + ' serie';
      barRight.textContent = 'su ' + p.sets;
    }
  };

  /** Cambia solo quando cambia la fase (così i pulsanti non si ricostruiscono a ogni tick e il tocco resta stabile). */
  let layoutKey = '';
  const layout = s => {
    const guidedNow = ex.mode === 'time' || guided;
    screen.dataset.phase = paused ? 'pause' : s.phase;
    modeBtn.hidden = ex.mode === 'time' || s.phase !== 'ready';
    modeBtn.replaceChildren(icon('swap', { size: 16 }), guided ? ' Guidato' : ' Manuale');
    modeBtn.setAttribute('aria-label', guided ? 'Modo guidato, tocca per manuale' : 'Modo manuale, tocca per guidato');
    mainBtn.replaceChildren(icon(s.phase === 'ready' || paused ? 'play' : 'pause', { size: 24 }), s.phase === 'ready' ? 'Avvia' : paused ? 'Riprendi' : 'Pausa');
    controls.replaceChildren();
    if (s.phase === 'ready') controls.append(mainBtn);
    else if (s.phase === 'work') { sideBtn.replaceChildren(icon('check', { size: 20, stroke: 3 }), 'Serie fatta'); controls.append(mainBtn, sideBtn); }
    else if (s.phase === 'rest') { sideBtn.replaceChildren(icon('skip', { size: 18, stroke: 2.6 }), 'Salta recupero'); controls.append(mainBtn, plusBtn, sideBtn); }
    else if (s.phase === 'switchSide') { sideBtn.replaceChildren('Subito'); controls.append(sideBtn); }
    return guidedNow;
  };

  const refresh = () => {
    const s = player.state();
    setProg.update(setsDone, s.phase !== 'ready' && s.phase !== 'done');
    const key = s.phase + '|' + paused + '|' + s.set + '|' + s.side;
    const guidedNow = key !== layoutKey ? (layoutKey = key, layout(s)) : ex.mode === 'time' || guided;
    if (s.phase === 'ready') {
      big.textContent = p.sets + (p.sets === 1 ? ' serie' : ' serie');
      caption.textContent = 'Leggi come si fa, poi premi Avvia.';
      sub.textContent = '';
    } else if (s.phase === 'work') {
      const side = s.side ? SIDE_TEXT[s.side] + ' · ' : '';
      if (ex.mode === 'time') big.textContent = secs(s.remainingMs);
      else if (guidedNow) big.textContent = s.rep + '/' + (step.reps || p.reps[1]);
      else big.textContent = 'Serie ' + s.set;
      caption.textContent = paused ? 'In pausa' : ex.mode === 'reps' && guidedNow ? PHASE_TEXT[s.repPhase] || '' : ex.mode === 'reps' ? 'Fai ' + step.reps + ' ripetizioni, poi tocca «Serie fatta»' : 'Tieni';
      sub.textContent = s.side ? SIDE_TEXT[s.side] : '';
    } else if (s.phase === 'rest') {
      big.textContent = secs(s.remainingMs);
      caption.textContent = paused ? 'In pausa' : 'Recupero';
      sub.textContent = 'Poi serie ' + (s.set + 1) + ' di ' + s.sets;
    } else if (s.phase === 'switchSide') {
      big.textContent = secs(s.remainingMs);
      caption.textContent = 'Cambia lato';
      sub.textContent = '';
    }
    paintBar(s);
  };

  mainBtn.addEventListener('click', () => {
    const s = player.state();
    if (s.phase === 'ready') {
      ctx.cues.unlock(); ctx.cues.wake();
      previewing = false; fig.stop(); fig.setProgress(0);
      player.start(); fig.play();
      timer = setInterval(handle, 50);       // un bip può arrivare in ritardo al massimo di ~50 ms
      handle();
    } else if (paused) { player.resume(); paused = false; fig.play(); refresh(); }
    else { player.pause(); paused = true; fig.stop(); refresh(); }
  });
  sideBtn.addEventListener('click', () => {
    const s = player.state();
    if (s.phase === 'work') player.markSetDone(); else player.skip();
    handle();
  });
  plusBtn.addEventListener('click', () => { player.addRest(15000); refresh(); });
  modeBtn.addEventListener('click', () => { guided = !guided; newPlayer(); layoutKey = ''; refresh(); });

  const onVisible = () => { if (document.visibilityState === 'visible') handle(); };
  document.addEventListener('visibilitychange', onVisible);

  const finish = () => {
    finished = true; clearInterval(timer); fig.stop();
    const next = () => { if (inSession) continueSession(ctx, name, fromId); else ctx.nav(fromId ? '#/p/' + name + '/s/' + fromId : '#/p/' + name, { replace: true }); };
    mountFeedback(root, ctx, {
      name, ex, p, step, setsDone, sessionId,
      onAwarded: () => { if (inSession) ctx.store.updateProfile(name, pr => (pr.inProgress.doneIds.includes(ex.id) ? pr : { ...pr, inProgress: { ...pr.inProgress, doneIds: [...pr.inProgress.doneIds, ex.id] } })); },
      onNext: next,
    });
  };

  refresh();
  return () => { clearInterval(timer); fig.destroy(); document.removeEventListener('visibilitychange', onVisible); };
}
