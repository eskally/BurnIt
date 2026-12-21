// Analiza GPS poti: razdalje, kilometrski odseki (splits), hitrost in višina skozi čas
const R = 6371;
const rad = (x) => (x * Math.PI) / 180;

export function haversine(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function analyzeRoute(route = [], totalDuration = 0) {
  const pts = route.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (pts.length < 2) return { series: [], splits: [] };

  const hasTime = pts.every((p) => p.timestamp && !Number.isNaN(Date.parse(p.timestamp)));
  const t0 = hasTime ? Date.parse(pts[0].timestamp) : 0;
  const timeAt = (i) => (hasTime ? (Date.parse(pts[i].timestamp) - t0) / 1000 : (totalDuration * i) / (pts.length - 1));

  let dist = 0;
  const series = [{ km: 0, t: 0, speed: 0, alt: pts[0].alt }];
  const splits = [];
  let splitStartT = 0;
  let nextKm = 1;

  for (let i = 1; i < pts.length; i += 1) {
    const d = haversine(pts[i - 1], pts[i]);
    dist += d;
    const t = timeAt(i);
    if (dist >= nextKm) {
      splits.push({ km: nextKm, seconds: t - splitStartT });
      splitStartT = t;
      nextKm += 1;
    }
    series.push({ km: dist, t, alt: pts[i].alt });
  }

  // Glajena hitrost (km/h) prek drsnega okna
  const win = Math.max(2, Math.round(series.length / 60));
  series.forEach((p, i) => {
    const a = series[Math.max(0, i - win)];
    const b = series[Math.min(series.length - 1, i + win)];
    const dt = b.t - a.t;
    p.speed = dt > 0 ? ((b.km - a.km) / dt) * 3600 : 0;
  });

  const rest = dist - (nextKm - 1);
  if (rest > 0.15) splits.push({ km: +(nextKm - 1 + rest).toFixed(2), seconds: timeAt(pts.length - 1) - splitStartT, partial: rest });

  const step = Math.max(1, Math.floor(series.length / 160));
  return {
    series: series.filter((_, i) => i % step === 0).map((p) => ({ ...p, km: +p.km.toFixed(2), speed: +p.speed.toFixed(1) })),
    splits: splits.map((s) => ({ ...s, pace: s.seconds / 60 / (s.partial || 1) })),
    hasAlt: pts.some((p) => Number.isFinite(p.alt)),
  };
}
