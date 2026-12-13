// Stato in memoria + salvataggio su localStorage a ogni modifica.
import { load, save } from './storage.js';

let state = null;

export function getState() {
  if (!state) state = load();
  return state;
}

/** fn riceve lo stato e restituisce quello nuovo (anche lo stesso oggetto modificato). */
export function update(fn) {
  state = fn(getState());
  try { save(state); } catch (e) { console.warn('Salvataggio non riuscito', e); }
}
