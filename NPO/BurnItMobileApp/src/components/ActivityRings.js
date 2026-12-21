import React from 'react';
import Svg, { Circle, G } from 'react-native-svg';

// Koncentrični obroči ciljev (kalorije, koraki, razdalja)
export default function ActivityRings({ rings, size = 150, stroke = 15, gap = 4 }) {
  const c = size / 2;
  return (
    <Svg width={size} height={size}>
      {rings.map((r, i) => {
        const radius = c - stroke / 2 - i * (stroke + gap);
        const circ = 2 * Math.PI * radius;
        const p = Math.max(0, Math.min(1, r.value || 0));
        return (
          <G key={r.key} rotation={-90} origin={`${c}, ${c}`}>
            <Circle cx={c} cy={c} r={radius} stroke={r.color} strokeOpacity={0.18} strokeWidth={stroke} fill="none" />
            {p > 0 && (
              <Circle cx={c} cy={c} r={radius} stroke={r.color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circ * p} ${circ}`} />
            )}
          </G>
        );
      })}
    </Svg>
  );
}
