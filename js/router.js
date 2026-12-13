// Router a hash (#/…): niente server, funziona su GitHub Pages e offline.
const PROFILES = ['TOPINO', 'ROSPOLA'];

const pick = (query = {}) => ({ name: 'pick', params: {}, query });

/** @returns {{name:string, params:Record<string,string>, query:Record<string,string>}} */
export function parseRoute(hash) {
  try {
    const raw = String(hash ?? '').replace(/^#/, '');
    const [path, qs = ''] = raw.split('?');
    const query = Object.fromEntries(new URLSearchParams(qs));
    const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
    if (seg.length === 0) return pick(query);
    if (seg.length === 1 && seg[0] === 'settings') return { name: 'settings', params: {}, query };
    if (seg.length === 1 && seg[0] === 'figure') return { name: 'figure', params: {}, query };
    if (seg[0] !== 'p' || !PROFILES.includes(seg[1])) return pick();
    const profile = seg[1];
    const rest = seg.slice(2);
    if (rest.length === 0) return { name: 'home', params: { profile }, query };
    if (rest.length === 1 && (rest[0] === 'medals' || rest[0] === 'tools' || rest[0] === 'cycle')) return { name: rest[0], params: { profile }, query };
    if (rest.length === 2 && rest[0] === 's' && (rest[1] === 'A' || rest[1] === 'B')) return { name: 'session', params: { profile, sessionId: rest[1] }, query };
    if (rest.length === 2 && rest[0] === 'e') return { name: 'exercise', params: { profile, exerciseId: rest[1] }, query };
    return pick();
  } catch {
    return pick();     // percorso illeggibile (es. % malformato): si riparte dalla scelta profilo
  }
}

/** Chiama render a ogni cambio di pagina (anche la prima). */
export function startRouter(render) {
  const go = () => render(parseRoute(location.hash));
  addEventListener('hashchange', go);
  go();
}

/** Cambia schermata; replace=true non lascia traccia nella cronologia (tasto Indietro). */
export function navigate(hash, { replace = false } = {}) {
  if (replace) { history.replaceState(null, '', hash); dispatchEvent(new HashChangeEvent('hashchange')); }
  else location.hash = hash;
}
