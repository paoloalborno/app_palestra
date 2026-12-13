// Icone SVG disegnate a mano (stile linea, 24×24). icon('home') → elemento <span class="ico"> che eredita il colore del testo.
import { h } from './dom.js';

const P = {
  home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8 3h3l1 4.5M16 3h-3l-1 4.5"/><path d="m12 12.6.8 1.6 1.8.2-1.3 1.2.4 1.8-1.7-.9-1.7.9.4-1.8-1.3-1.2 1.8-.2z" stroke-width="1.2"/>',
  toolbox: '<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8M3 13.5h18M11 13.5v2h2v-2"/>',
  sliders: '<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="17" r="2.3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14" stroke-width="3.2"/>',
  skip: '<path d="M5 5.5v13l9-6.5zM18.5 5v14" stroke-width="2.2"/>',
  flame: '<path d="M12 2.8c.9 3.4 5.2 5.3 5.2 10.2a5.2 5.2 0 0 1-10.4 0c0-2 1-3.4 2.2-4.4.1 1.8.9 2.8 2 3 .3-3-1-5.4 1-8.8z"/>',
  check: '<path d="m5 12.5 4.6 4.6L19 7.5" stroke-width="2.6"/>',
  trophy: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 6H4.5v1a3.2 3.2 0 0 0 3.2 3.2M16.5 6h3v1a3.2 3.2 0 0 1-3.2 3.2M12 14v4M8.5 20.5h7M10 18h4"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.8h5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.4 5.6M20 4.5V11h-6.5"/>',
  swap: '<path d="M7 8h12l-3.5-3.5M17 16H5l3.5 3.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
  gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M3.5 13h17M12 9v11.5M12 9c-1-4-5.500-4-5 -1 .3 1.500 3 1 5 1zM12 9c1-4 5.500-4 5-1-.3 1.500-3 1-5 1z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  rocket: '<path d="M12 3c3.500 2 5.500 6 5 11l-2.500 2.500h-5L7 14c-.5-5 1.500-9 5-11zM9.500 16.500 7 21l4-1.500M14.500 16.500 17 21l-4-1.500"/><circle cx="12" cy="9.500" r="1.600"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.500 14c1 1.500 2.200 2.200 3.500 2.200s2.500-.7 3.500-2.200M9 9.500v.5M15 9.500v.5"/>',
  thumb: '<path d="M7 11v9H4v-9zM7 11l4-7c1.500 0 2.500 1 2.200 2.800L12.800 9H19a2 2 0 0 1 2 2.300l-1.200 6.500A2.500 2.500 0 0 1 17.300 20H7"/>',
  fire: '<path d="M12 3c1 3 5 5.200 5 9.500a5 5 0 0 1-10 0c0-1.800.8-3 2-4 0 1.800.8 2.800 2 3 0-3-1-5 1-8.500z"/>',
  download: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>',
  upload: '<path d="M12 15V4M7.500 8 12 3.500 16.500 8M5 20h14"/>',
  shield: '<path d="M12 3 4.500 6v5.500c0 4.500 3 7.800 7.500 9.500 4.500-1.700 7.500-5 7.500-9.500V6z"/>',
  heart: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.500a4.300 4.300 0 0 1 7.500 2.300C19.500 15.400 12 20 12 20z"/>',
};

/** Stesse icone, un po' più grandi e piene (usate come "sticker" per medaglie e premi). */
export function iconSvg(name, { size = 24, stroke = 2 } = {}) {
  return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="' + stroke
    + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || P.star) + '</svg>';
}

export function icon(name, opts = {}) {
  return h('span', { class: 'ico' + (opts.cls ? ' ' + opts.cls : ''), html: iconSvg(name, opts) });
}

export const ICON_NAMES = Object.keys(P);
