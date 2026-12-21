import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { fmtNum } from '../lib/format';

export function Trend({ value }) {
  if (!Number.isFinite(value) || Math.abs(value) < 0.5) return <span className="trend flat"><Minus size={12} /> 0 %</span>;
  const up = value > 0;
  return (
    <span className={`trend ${up ? 'up' : 'down'}`}>
      {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />} {fmtNum(Math.abs(value), 0)} %
    </span>
  );
}

export default function StatCard({ label, value, unit, Icon, color, progress, footLeft, footRight }) {
  return (
    <div className="card stat fade-in">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <div className="stat-icon" style={{ background: `${color}1f`, color }}><Icon size={18} /></div>
      </div>
      <div className="stat-value">{value}{unit && <small>{unit}</small>}</div>
      {progress !== undefined && (
        <div className="progress"><span style={{ width: `${Math.min(100, progress * 100)}%`, background: color }} /></div>
      )}
      {(footLeft || footRight) && <div className="stat-foot"><span>{footLeft}</span>{footRight}</div>}
    </div>
  );
}
