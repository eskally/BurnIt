// Ustvari demo vadbe za obstoječega uporabnika (za predstavitev nadzorne plošče).
// Uporaba: node scripts/seed-demo.js email@primer.si [steviloDni]
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Workout = require('../models/Workout');

const email = process.argv[2];
const days = Number(process.argv[3]) || 60;
if (!email) {
  console.error('Uporaba: node scripts/seed-demo.js email@primer.si [dni]');
  process.exit(1);
}

// Izhodišče: Maribor (Lent / Mestni park)
const ORIGINS = [[46.5575, 15.6456], [46.5640, 15.6480], [46.5505, 15.6400]];
const TYPES = { run: { speed: [9.5, 12.5], cadence: 165 }, walk: { speed: [4.5, 6], cadence: 110 }, hike: { speed: [3.5, 5], cadence: 100 }, cycle: { speed: [17, 25], cadence: 0 } };

const R = 6371;
const rad = (x) => (x * Math.PI) / 180;
const hav = (a, b) => {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

// Gladka zanka, prilagojena tako, da je njena dolžina enaka razdalji vadbe
function makeRoute(origin, km, startedAt, durationS) {
  const n = Math.max(40, Math.round(km * 60));
  const a2 = 0.15 + Math.random() * 0.25;
  const a3 = Math.random() * 0.2;
  const ph = Math.random() * Math.PI * 2;
  const rot = Math.random() * Math.PI * 2;
  const shape = (scale) => {
    const pts = [];
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n) * 2 * Math.PI;
      const r = scale * (1 + a2 * Math.sin(2 * t + ph) + a3 * Math.cos(3 * t));
      const x = r * Math.cos(t) - scale; // začne in konča v izhodišču
      const y = r * Math.sin(t);
      const xr = x * Math.cos(rot) - y * Math.sin(rot);
      const yr = x * Math.sin(rot) + y * Math.cos(rot);
      pts.push({ lat: origin[0] + yr, lon: origin[1] + xr / Math.cos(rad(origin[0])) });
    }
    return pts;
  };
  const probe = shape(0.01);
  let len = 0;
  for (let i = 1; i < probe.length; i += 1) len += hav(probe[i - 1], probe[i]);
  const pts = shape((0.01 * km) / len);
  // tempo rahlo niha skozi vadbo
  const weights = pts.map((_, i) => 1 + 0.12 * Math.sin(i / 9) + 0.05 * Math.random());
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return pts.map((p, i) => {
    acc += weights[i];
    return { ...p, alt: Math.round(270 + 18 * Math.sin((i / n) * Math.PI * 2 + ph) + 6 * Math.sin((i / n) * 13)), timestamp: new Date(startedAt.getTime() + (durationS * 1000 * acc) / total).toISOString() };
  });
}

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new Error(`Uporabnik ${email} ne obstaja`);
  await Workout.deleteMany({ userId: user._id, clientId: /^demo-/ });

  const docs = [];
  for (let d = days; d >= 0; d -= 1) {
    if (Math.random() < 0.38) continue; // počitek
    const type = Math.random() < 0.55 ? 'run' : Math.random() < 0.6 ? 'walk' : Math.random() < 0.5 ? 'hike' : 'cycle';
    const cfg = TYPES[type];
    const speed = cfg.speed[0] + Math.random() * (cfg.speed[1] - cfg.speed[0]);
    const km = type === 'run' ? 3 + Math.random() * 9 : type === 'cycle' ? 10 + Math.random() * 25 : 2 + Math.random() * 6;
    const duration = Math.round((km / speed) * 3600);
    const startedAt = new Date();
    startedAt.setDate(startedAt.getDate() - d);
    startedAt.setHours(6 + Math.floor(Math.random() * 13), Math.floor(Math.random() * 60), 0, 0);
    const met = type === 'run' ? 9.8 : type === 'cycle' ? 7.5 : type === 'hike' ? 6 : 3.8;
    docs.push({
      userId: user._id,
      clientId: `demo-${d}`,
      type,
      duration,
      distance: +km.toFixed(2),
      steps: cfg.cadence ? Math.round((duration / 60) * cfg.cadence) : 0,
      calories: Math.round((met * user.weightKg * duration) / 3600),
      elevationGain: Math.round(km * (type === 'hike' ? 45 : 8) * Math.random()),
      startedAt,
      timestamp: new Date(startedAt.getTime() + duration * 1000),
      route: makeRoute(ORIGINS[d % ORIGINS.length], km, startedAt, duration),
    });
  }
  await Workout.insertMany(docs);
  console.log(`✓ Ustvarjenih ${docs.length} demo vadb za ${user.email}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
