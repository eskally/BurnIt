// Izračun statistike vadb za nadzorno ploščo
const DAY = 24 * 3600 * 1000;

const dayKey = (date, tzOffsetMin) => new Date(new Date(date).getTime() - tzOffsetMin * 60000).toISOString().slice(0, 10);

const emptyTotals = () => ({ count: 0, distance: 0, duration: 0, calories: 0, steps: 0, elevationGain: 0 });

const add = (t, w) => {
  t.count += 1;
  t.distance += w.distance || 0;
  t.duration += w.duration || 0;
  t.calories += w.calories || 0;
  t.steps += w.steps || 0;
  t.elevationGain += w.elevationGain || 0;
  return t;
};

const round = (t) => ({ ...t, distance: +t.distance.toFixed(2), calories: Math.round(t.calories), elevationGain: Math.round(t.elevationGain) });

function computeStats(workouts, { days = 30, tz = 0, now = new Date() } = {}) {
  const todayKey = dayKey(now, tz);
  const keyToDate = (k) => new Date(`${k}T00:00:00Z`);
  const periodStart = new Date(keyToDate(todayKey).getTime() - (days - 1) * DAY);
  const prevStart = new Date(periodStart.getTime() - days * DAY);

  const all = emptyTotals();
  const period = emptyTotals();
  const previous = emptyTotals();
  const byType = {};
  const perDay = new Map();
  const activeDays = new Set();

  const records = { longestDistance: null, longestDuration: null, fastestPace: null, mostCalories: null };
  const better = (key, value, w, lowerIsBetter = false) => {
    const cur = records[key];
    if (value == null || !Number.isFinite(value)) return;
    if (!cur || (lowerIsBetter ? value < cur.value : value > cur.value)) {
      records[key] = { value, workoutId: w._id, date: w.timestamp, type: w.type };
    }
  };

  workouts.forEach((w) => {
    const k = dayKey(w.timestamp, tz);
    const kd = keyToDate(k);
    add(all, w);
    activeDays.add(k);
    if (kd >= periodStart) {
      add(period, w);
      const d = perDay.get(k) || emptyTotals();
      perDay.set(k, add(d, w));
    } else if (kd >= prevStart) {
      add(previous, w);
    }
    const type = w.type || 'run';
    byType[type] = add(byType[type] || emptyTotals(), w);

    better('longestDistance', w.distance, w);
    better('longestDuration', w.duration, w);
    better('mostCalories', w.calories, w);
    // tempo ima smisel le pri teku/hoji (ne pri kolesarjenju)
    if (w.type !== 'cycle' && w.distance >= 1 && w.duration > 0) better('fastestPace', w.duration / 60 / w.distance, w, true);
  });

  const daily = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const k = new Date(keyToDate(todayKey).getTime() - i * DAY).toISOString().slice(0, 10);
    daily.push({ date: k, ...round(perDay.get(k) || emptyTotals()) });
  }

  // Zaporedni dnevi z vadbo
  let current = 0;
  let cursor = keyToDate(todayKey);
  if (!activeDays.has(todayKey)) cursor = new Date(cursor.getTime() - DAY); // današnji dan še ni zamujen
  while (activeDays.has(cursor.toISOString().slice(0, 10))) {
    current += 1;
    cursor = new Date(cursor.getTime() - DAY);
  }
  let best = 0;
  let run = 0;
  let prev = null;
  [...activeDays].sort().forEach((k) => {
    const d = keyToDate(k).getTime();
    run = prev !== null && d - prev === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  });

  // Tekoči teden (pon–ned)
  const todayDate = keyToDate(todayKey);
  const weekday = (todayDate.getUTCDay() + 6) % 7;
  const weekStart = new Date(todayDate.getTime() - weekday * DAY);
  const week = emptyTotals();
  workouts.forEach((w) => { if (keyToDate(dayKey(w.timestamp, tz)) >= weekStart) add(week, w); });

  return {
    days,
    totals: round(all),
    period: round(period),
    previous: round(previous),
    today: round(perDay.get(todayKey) || emptyTotals()),
    week: round(week),
    daily,
    byType: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, round(v)])),
    records,
    streak: { current, best },
    activeDays: activeDays.size,
  };
}

module.exports = { computeStats };
