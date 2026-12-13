// Scorciatoie per costruire esercizi e pose.
import { makePose } from '../../figure/skeleton.js';

/** Esercizio con i valori predefiniti. */
export const ex = o => ({ perSide: false, tags: [], easier: null, harder: null, tempo: [3, 1, 1], variants: [], ...o });

export const MAT = { type: 'mat', at: [100, 100], w: 160 };

/** In piedi, piedi a terra, guarda verso +x. */
export const stand = (o = {}) => makePose({ root: [100, 61], ground: 'feet', ...o });

/** Sdraiato sulla schiena, testa a sinistra, corpo appoggiato al tappetino. */
export const lie = (o = {}) => makePose({ root: [120, 95], torso: -90, ground: 'body', ...o });
/** Gambe piegate con i piedi a terra (da sdraiati). */
export const FEET_DOWN = { hip: 50, knee: 125, ankle: 0 };

/** A quattro zampe, mani sotto le spalle, ginocchia sotto le anche. t = inclinazione del busto. */
export const quad = (t, o = {}) => makePose({ root: [80, 77], torso: t, arm: { shoulder: t }, leg: { hip: t, knee: 90, ankle: 90 }, ground: 'hands', ...o });
