// Calcolo delle settimane (lun–dom, ora locale). Le date sono stringhe 'AAAA-MM-GG'.

const pad = n => String(n).padStart(2, '0');

/** Data locale come 'AAAA-MM-GG'. */
export function toISODate(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function parse(s) {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
}

/** Giorni dall'epoca per una data di calendario (nessuna influenza di fuso/ora legale). */
function dayNumber(s) {
  const { y, m, d } = parse(s);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

function fromDayNumber(n) {
  const dt = new Date(n * 86400000);
  return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate());
}

/** Lunedì della settimana di d (ora locale), 'AAAA-MM-GG'. */
export function weekStart(d) {
  const local = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const sinceMonday = (local.getDay() + 6) % 7; // lun=0 … dom=6
  local.setDate(local.getDate() - sinceMonday);
  return toISODate(local);
}

/** Aggiunge n settimane a un lunedì. */
export function addWeeks(ws, n) {
  return fromDayNumber(dayNumber(ws) + 7 * n);
}

/** Differenza b − a in settimane intere. */
export function weeksBetween(a, b) {
  return Math.round((dayNumber(b) - dayNumber(a)) / 7);
}

/** I 4 lunedì di un ciclo di 4 settimane. */
export function cycleWeeks(startWeek) {
  return [0, 1, 2, 3].map(i => addWeeks(startWeek, i));
}
