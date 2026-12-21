// Koncentrični obroči ciljev (v slogu fitnes ur)
export default function Rings({ rings, size = 150, stroke = 14, gap = 4 }) {
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }} role="img" aria-label="Napredek ciljev">
      {rings.map((r, i) => {
        const radius = c - stroke / 2 - i * (stroke + gap);
        const circ = 2 * Math.PI * radius;
        const p = Math.max(0, Math.min(1, r.value));
        return (
          <g key={r.key} transform={`rotate(-90 ${c} ${c})`}>
            <circle cx={c} cy={c} r={radius} fill="none" stroke={r.color} strokeOpacity="0.16" strokeWidth={stroke} />
            <circle
              cx={c} cy={c} r={radius} fill="none" stroke={r.color} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={`${circ * p} ${circ}`} style={{ transition: 'stroke-dasharray 0.9s ease' }}
            />
          </g>
        );
      })}
    </svg>
  );
}
