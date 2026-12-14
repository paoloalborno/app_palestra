// Impostazioni: audio, backup (esporta / importa), cambio profilo, versione.
import { h } from './dom.js';
import { exportJson, importJson, restorePrev, restorePreUpdate } from '../storage.js';
import { toISODate } from '../time.js';
import { icon } from './icons.js';
import { fold } from './fx.js';

/** Scarica un file di testo (un backup). */
function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mount(root, ctx) {
  const st = ctx.store.getState();
  const last = st.settings.lastProfile;
  const message = h('p', { class: 'note', hidden: true, role: 'status' });
  const say = (text, bad = false) => { message.hidden = false; message.textContent = text; message.classList.toggle('bad', bad); };

  const sound = h('input', { type: 'checkbox', id: 'sound' });
  sound.checked = st.settings.sound;
  sound.addEventListener('change', () => {
    ctx.store.update(s => ({ ...s, settings: { ...s.settings, sound: sound.checked } }));
    ctx.cues.setMuted(!sound.checked);
    if (sound.checked) { ctx.cues.unlock().then(() => ctx.cues.play('setEnd')); }
  });

  const vol = h('input', { type: 'range', min: 0, max: 100, step: 5, id: 'volume', 'aria-label': 'Volume dei suoni' });
  vol.value = st.settings.volume;
  vol.addEventListener('input', () => ctx.cues.setVolume(Number(vol.value) / 100));
  vol.addEventListener('change', () => {
    ctx.store.update(s => ({ ...s, settings: { ...s.settings, volume: Number(vol.value) } }));
    ctx.cues.unlock().then(() => ctx.cues.play('setEnd'));         // suono di prova al rilascio
  });

  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, id: 'import-file' });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    if (!confirm('Importare «' + f.name + '»? Sostituirà i dati attuali di questo telefono (ne resta una copia di sicurezza).')) return;
    let text;
    try { text = await f.text(); } catch { say('Non riesco a leggere il file.', true); return; }
    const r = importJson(text);
    if (!r.ok) { say(r.error, true); return; }
    ctx.store.reload();
    say('Backup importato: progressi, medaglie e storico sono tornati.');
  });

  let hasPrev = false;
  try { hasPrev = localStorage.getItem('palestra.prev') != null; } catch { /* storage non disponibile */ }
  const restore = hasPrev && h('button', { class: 'btn', id: 'restore', onclick: () => {
    if (!confirm('Ripristinare la copia precedente? I dati attuali diventano a loro volta la copia di sicurezza.')) return;
    const r = restorePrev();
    if (!r.ok) { say(r.error, true); return; }
    ctx.store.reload();
    say('Copia precedente ripristinata.');
  } }, 'Ripristina la copia precedente');

  let hasPre = false;
  try { hasPre = localStorage.getItem('palestra.preupdate') != null; } catch { /* storage non disponibile */ }
  const restorePre = hasPre && h('button', { class: 'btn', id: 'restore-pre', onclick: () => {
    if (!confirm('Tornare ai dati com\'erano prima dell\'ultimo aggiornamento dell\'app? I dati attuali restano come copia precedente.')) return;
    const r = restorePreUpdate();
    if (!r.ok) { say(r.error, true); return; }
    ctx.store.reload();
    say('Dati di prima dell\'aggiornamento ripristinati.');
  } }, 'Ripristina i dati pre-aggiornamento');

  const version = h('span', {}, '…');
  if (typeof caches !== 'undefined') caches.keys().then(keys => { version.textContent = keys.filter(k => k.startsWith('palestra-')).sort().pop() || '—'; }).catch(() => { version.textContent = '—'; });

  root.replaceChildren(h('div', { class: 'screen' },
    h('div', { class: 'page-title' }, h('h1', {}, 'Impostazioni')),
    h('section', { class: 'panel rows' },
      h('label', { class: 'row-item switch' }, h('span', { class: 'field-t' }, icon('volume', { size: 20 }), 'Suoni e vibrazione'), sound),
      h('label', { class: 'row-item' }, h('span', { class: 'field-t' }, icon('sliders', { size: 20 }), 'Volume'), vol)),
    h('div', { class: 'card' },
      h('h2', {}, 'Backup dei dati'),
      h('p', { class: 'small with-ico' }, icon('lock', { size: 16 }), 'I progressi stanno solo su questo telefono.'),
      fold('info', 'Quando esportare', h('p', {}, 'Esporta un file prima di cambiare telefono o cancellare i dati del browser.')),
      h('button', { class: 'btn', id: 'export', onclick: () => { download('palestra-backup-' + toISODate(new Date()) + '.json', exportJson(ctx.store.getState())); say('Backup scaricato.'); } }, icon('download', { size: 18 }), ' Esporta backup'),
      h('button', { class: 'btn', id: 'import', onclick: () => file.click() }, icon('upload', { size: 18 }), ' Importa backup'), file,
      restore, restorePre,
      message),
    h('button', { class: 'btn', onclick: () => ctx.nav('#/?change=1') }, 'Cambia profilo'),
    h('a', { class: 'link', href: 'figure.html' }, 'Galleria delle figure'),
    h('p', { class: 'small' }, 'Versione dell\'app: ', version)));
}
