export default function ChartTooltip({ active, payload, label, format = (v) => v, unit = '', labelFormat = (l) => l }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="t">{labelFormat(label)}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="v" style={{ color: p.color || p.stroke || p.fill }}>
          {format(p.value)}<span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 4 }}>{unit}</span>
        </div>
      ))}
    </div>
  );
}
