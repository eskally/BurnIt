import { haversine } from './geo';

// Kilometrski odseki (splits) iz GPS točk s časovnimi žigi
export function computeSplits(route = [], totalDuration = 0) {
  const pts = route.filter((p) => Number.isFinite(p.lat));
  if (pts.length < 2) return [];
  const hasTime = pts.every((p) => p.timestamp && !Number.isNaN(Date.parse(p.timestamp)));
  const t0 = hasTime ? Date.parse(pts[0].timestamp) : 0;
  const at = (i) => (hasTime ? (Date.parse(pts[i].timestamp) - t0) / 1000 : (totalDuration * i) / (pts.length - 1));
  const splits = [];
  let dist = 0;
  let next = 1;
  let lastT = 0;
  for (let i = 1; i < pts.length; i += 1) {
    dist += haversine(pts[i - 1], pts[i]);
    if (dist >= next) {
      const t = at(i);
      splits.push({ km: next, seconds: t - lastT, pace: (t - lastT) / 60 });
      lastT = t;
      next += 1;
    }
  }
  return splits;
}
