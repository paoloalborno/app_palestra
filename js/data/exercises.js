// Catalogo degli esercizi (modello in js/data/schema.js). Gruppi in js/data/ex/.
import { WARMUP } from './ex/warmup.js';
import { CORE } from './ex/core.js';
import { COOLDOWN } from './ex/cooldown.js';
import { MAIN_UPPER } from './ex/main-upper.js';
import { MAIN_LOWER } from './ex/main-lower.js';

export const EXERCISES = [...WARMUP, ...MAIN_UPPER, ...MAIN_LOWER, ...CORE, ...COOLDOWN];
