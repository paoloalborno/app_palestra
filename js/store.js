// Stato in memoria + salvataggio su localStorage a ogni modifica.
import { load, save } from './storage.js';

let state = null;

export function getState() {
  if (!state) state = load();
  return state;
}

/** Rilegge lo stato da localStorage (dopo un'importazione). */
export function reload() {
  state = load();
}

/** Come update, ma su un solo profilo: fn(profilo) → profilo nuovo. */
export function updateProfile(name, fn) {
  update(s => ({ ...s, profiles: { ...s.profiles, [name]: fn(s.profiles[name]) } }));
}

/** fn riceve lo stato e restituisce quello nuovo (anche lo stesso oggetto modificato). */
export function update(fn) {
  state = fn(getState());
  try { save(state); } catch (e) { console.warn('Salvataggio non riuscito', e); }
}
