const nf = (d = 0) => new Intl.NumberFormat('sl-SI', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtNum = (v, d = 0) => nf(d).format(Number(v) || 0);
export const fmtKm = (v) => fmtNum(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);

export function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function fmtDurationLong(sec) {
  const s = Math.round(sec || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function fmtPace(minPerKm) {
  if (!minPerKm || !Number.isFinite(minPerKm) || minPerKm > 60) return '–';
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, '0')}`;
}
export const paceOf = (w) => (w?.distance > 0.05 ? w.duration / 60 / w.distance : null);
export const speedOf = (w) => (w?.duration > 0 ? w.distance / (w.duration / 3600) : 0);

const dtf = (o) => new Intl.DateTimeFormat('sl-SI', o);
export const fmtTime = (d) => dtf({ hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const fmtDate = (d) => dtf({ day: 'numeric', month: 'short' }).format(new Date(d));
export const fmtDateLong = (d) => dtf({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d));
export const fmtWeekdayLetter = (d) => dtf({ weekday: 'narrow' }).format(new Date(`${d}T12:00:00`));
export const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export function relativeDay(d) {
  const date = new Date(d);
  const diff = Math.round((new Date(new Date().toDateString()) - new Date(date.toDateString())) / 86400000);
  if (diff === 0) return `Danes · ${fmtTime(date)}`;
  if (diff === 1) return `Včeraj · ${fmtTime(date)}`;
  if (diff < 7) return `${capitalize(dtf({ weekday: 'long' }).format(date))} · ${fmtTime(date)}`;
  return `${fmtDate(date)} · ${fmtTime(date)}`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 10) return 'Dobro jutro';
  if (h < 18) return 'Dober dan';
  return 'Dober večer';
}

export function plural(n, [one, two, few, many]) {
  const m = Math.abs(n) % 100;
  if (m === 1) return one;
  if (m === 2) return two;
  if (m === 3 || m === 4) return few;
  return many;
}
export const vadb = (n) => `${n} ${plural(n, ['vadba', 'vadbi', 'vadbe', 'vadb'])}`;
export const dni = (n) => `${n} ${plural(n, ['dan', 'dneva', 'dnevi', 'dni'])}`;
