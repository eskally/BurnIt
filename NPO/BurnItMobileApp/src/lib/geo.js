import { typeOf } from '../theme';

const R = 6371;
const rad = (x) => (x * Math.PI) / 180;

// razdalja med točkama v km
export function haversine(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Največja smiselna hitrost (km/h) za filtriranje GPS skokov
export const MAX_SPEED = { run: 30, walk: 12, hike: 12, cycle: 70 };

// Poraba kalorij po MET formuli: kcal = MET × kg × ure.
// MET prilagodimo dejanski hitrosti (hitrejši tek = višji MET).
export function estimateCalories({ type, weightKg = 70, durationSec, distanceKm }) {
  const hours = durationSec / 3600;
  if (hours <= 0) return 0;
  const speed = distanceKm / hours;
  let met = typeOf(type).met;
  if (type === 'run') met = Math.min(16, Math.max(7, 1.0 * speed));
  if (type === 'walk') met = speed < 3.5 ? 2.8 : speed < 5 ? 3.5 : speed < 6 ? 4.3 : 5.0;
  if (type === 'cycle') met = speed < 16 ? 6 : speed < 20 ? 8 : 10;
  return Math.round(met * weightKg * hours);
}
