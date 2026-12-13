// Catalogo degli esercizi (modello in js/data/schema.js). Gruppi in js/data/ex/.
import { WARMUP } from './ex/warmup.js';
import { CORE } from './ex/core.js';
import { COOLDOWN } from './ex/cooldown.js';

export const EXERCISES = [...WARMUP, ...CORE, ...COOLDOWN];
