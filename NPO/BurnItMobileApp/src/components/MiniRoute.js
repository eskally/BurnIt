import React from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { C } from '../theme';

// Predogled poti brez zemljevida (pretvorba GPS → SVG)
export default function MiniRoute({ route, width = 64, height = 44, color = C.brand, strokeWidth = 2, background = C.surface2, radius = 10 }) {
  const pts = (route || []).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (pts.length < 2) return <Svg width={width} height={height}><Rect width={width} height={height} rx={radius} fill={background} /></Svg>;
  const lats = pts.map((p) => p.lat);
  const lons = pts.map((p) => p.lon);
  const minLat = Math.min(...lats); const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons); const maxLon = Math.max(...lons);
  const kx = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const pad = Math.max(6, width * 0.1);
  const w = (maxLon - minLon) * kx || 1e-6;
  const h = maxLat - minLat || 1e-6;
  const s = Math.min((width - pad * 2) / w, (height - pad * 2) / h);
  const ox = (width - w * s) / 2;
  const oy = (height - h * s) / 2;
  const step = Math.max(1, Math.floor(pts.length / 120));
  const xy = (p) => [ox + (p.lon - minLon) * kx * s, oy + (maxLat - p.lat) * s];
  const d = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p, i) => { const [x, y] = xy(p); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ');
  const [sx, sy] = xy(pts[0]);
  const [ex, ey] = xy(pts[pts.length - 1]);
  return (
    <Svg width={width} height={height}>
      <Rect width={width} height={height} rx={radius} fill={background} />
      <Path d={d} stroke={color} strokeOpacity={0.25} strokeWidth={strokeWidth * 3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={d} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {width > 120 && <Circle cx={sx} cy={sy} r={5} fill={C.success} stroke="#fff" strokeWidth={2} />}
      {width > 120 && <Circle cx={ex} cy={ey} r={5} fill={color} stroke="#fff" strokeWidth={2} />}
    </Svg>
  );
}
