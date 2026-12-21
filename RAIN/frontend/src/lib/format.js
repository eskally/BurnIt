// Pomožne funkcije za oblikovanje števil in datumov (slovenski zapis)
const nf = (d = 0) => new Intl.NumberFormat('sl-SI', { minimumFractionDigits: d, maximumFractionDigits: d });

export const fmtNum = (v, d = 0) => nf(d).format(Number(v) || 0);
export const fmtKm = (v) => fmtNum(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);

export function fmtDuration(sec, { long = false } = {}) {
  const s = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (long) return h ? `${h} h ${m} min` : `${m} min`;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

export const fmtHours = (sec) => {
  const h = (sec || 0) / 3600;
  return h >= 10 ? fmtNum(h, 0) : fmtNum(h, 1);
};

// tempo v min/km → "5:32"
export function fmtPace(minPerKm) {
  if (!minPerKm || !Number.isFinite(minPerKm) || minPerKm > 60) return '–';
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, '0')}`;
}

export const paceOf = (w) => (w?.distance > 0.05 ? w.duration / 60 / w.distance : null);
export const speedOf = (w) => (w?.duration > 0 ? w.distance / (w.duration / 3600) : 0);

const dtf = (opts) => new Intl.DateTimeFormat('sl-SI', opts);
export const fmtDate = (d) => dtf({ day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));
export const fmtDateLong = (d) => dtf({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d));
export const fmtTime = (d) => dtf({ hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const fmtDayShort = (d) => dtf({ day: 'numeric', month: 'numeric' }).format(new Date(d));
export const fmtWeekday = (d) => dtf({ weekday: 'short' }).format(new Date(d));

export function relativeDay(d) {
  const date = new Date(d);
  const today = new Date();
  const diff = Math.round((new Date(today.toDateString()) - new Date(date.toDateString())) / 86400000);
  if (diff === 0) return `Danes, ${fmtTime(date)}`;
  if (diff === 1) return `Včeraj, ${fmtTime(date)}`;
  if (diff < 7) return `${dtf({ weekday: 'long' }).format(date)}, ${fmtTime(date)}`;
  return `${fmtDate(date)}, ${fmtTime(date)}`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 10) return 'Dobro jutro';
  if (h < 18) return 'Dober dan';
  return 'Dober večer';
}

export const pctChange = (cur, prev) => (prev > 0 ? ((cur - prev) / prev) * 100 : cur > 0 ? 100 : 0);

// Slovenske množinske oblike: plural(n, ['vadba','vadbi','vadbe','vadb'])
export function plural(n, [one, two, few, many]) {
  const m = Math.abs(n) % 100;
  if (m === 1) return one;
  if (m === 2) return two;
  if (m === 3 || m === 4) return few;
  return many;
}
export const vadb = (n) => `${n} ${plural(n, ['vadba', 'vadbi', 'vadbe', 'vadb'])}`;
export const dni = (n) => `${n} ${plural(n, ['dan', 'dneva', 'dnevi', 'dni'])}`;

export const capitalize = (str = '') => str.charAt(0).toUpperCase() + str.slice(1);
