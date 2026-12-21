// Majhen predogled poti (SVG) – brez nalaganja zemljevida
export default function MiniRoute({ route, color = '#FF7A3D', width = 72, height = 44 }) {
  if (!route || route.length < 2) {
    return <svg width={width} height={height} className="mini-route"><rect width={width} height={height} rx="10" fill="#1a1f29" /></svg>;
  }
  const lats = route.map((p) => p.lat);
  const lons = route.map((p) => p.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const pad = 7;
  const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const w = (maxLon - minLon) * kx || 1e-6;
  const h = maxLat - minLat || 1e-6;
  const s = Math.min((width - pad * 2) / w, (height - pad * 2) / h);
  const ox = (width - w * s) / 2;
  const oy = (height - h * s) / 2;
  const step = Math.max(1, Math.floor(route.length / 80));
  const d = route
    .filter((_, i) => i % step === 0 || i === route.length - 1)
    .map((p, i) => `${i ? 'L' : 'M'}${(ox + (p.lon - minLon) * kx * s).toFixed(1)},${(oy + (maxLat - p.lat) * s).toFixed(1)}`)
    .join(' ');
  return (
    <svg width={width} height={height} className="mini-route" aria-hidden="true">
      <rect width={width} height={height} rx="10" fill="#1a1f29" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
