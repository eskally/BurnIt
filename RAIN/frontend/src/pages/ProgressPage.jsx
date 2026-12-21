import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, CalendarDays, Clock, Flame, Mountain, Route } from 'lucide-react';
import useApi from '../lib/useApi';
import { tzOffset } from '../lib/api';
import { fmtDayShort, fmtDuration, fmtHours, fmtKm, fmtNum, fmtPace, pctChange, dni } from '../lib/format';
import { WORKOUT_TYPES, typeOf } from '../lib/workoutTypes';
import StatCard, { Trend } from '../components/StatCard';
import ChartTooltip from '../components/ChartTooltip';
import Empty from '../components/Empty';
import { MobileTop } from '../components/Layout';

const PERIODS = { 30: '30 dni', 90: '3 mesece', 365: 'Leto' };

// Združi dnevne podatke v tedne (začetek tedna = ponedeljek)
function toWeeks(daily) {
  const map = new Map();
  daily.forEach((d) => {
    const date = new Date(`${d.date}T00:00:00`);
    const monday = new Date(date);
    monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    const k = monday.toISOString().slice(0, 10);
    const cur = map.get(k) || { week: k, distance: 0, duration: 0, count: 0, calories: 0 };
    cur.distance += d.distance; cur.duration += d.duration; cur.count += d.count; cur.calories += d.calories;
    map.set(k, cur);
  });
  return [...map.values()].map((w) => ({ ...w, distance: +w.distance.toFixed(2) }));
}

function Heatmap({ daily }) {
  if (!daily?.length) return null;
  const max = Math.max(...daily.map((d) => d.distance), 1);
  const first = new Date(`${daily[0].date}T00:00:00`);
  const pad = (first.getDay() + 6) % 7;
  const cells = [...Array(pad).fill(null), ...daily];
  const color = (v) => {
    if (!v) return 'var(--surface-3)';
    const a = 0.25 + 0.75 * Math.min(1, v / max);
    return `rgba(255, 90, 31, ${a.toFixed(2)})`;
  };
  return (
    <>
      <div className="heatmap">
        {cells.map((d, i) => d
          ? <div key={d.date} className="cell" style={{ background: color(d.distance) }} title={`${fmtDayShort(d.date)}: ${fmtKm(d.distance)} km`} />
          : <div key={`p${i}`} className="cell" style={{ background: 'transparent' }} />)}
      </div>
      <div className="heat-legend" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
        Manj {[0, 0.25, 0.5, 0.75, 1].map((v) => <span key={v} className="cell" style={{ background: color(v * max) }} />)} Več
      </div>
    </>
  );
}

export default function ProgressPage() {
  const [days, setDays] = useState(90);
  const tz = tzOffset();
  const { data: s, loading, error } = useApi(`/api/workouts/stats?days=${days}&tz=${tz}`);
  const { data: year } = useApi(`/api/workouts/stats?days=182&tz=${tz}`);
  const weeks = useMemo(() => (s ? toWeeks(s.daily) : []), [s]);

  const byType = useMemo(() => Object.entries(s?.byType || {}).map(([k, v]) => ({ type: k, name: typeOf(k).label, value: v.count, distance: v.distance, color: typeOf(k).color })), [s]);

  if (error) return <div className="page"><div className="alert alert-error">{error.message}</div></div>;

  return (
    <div className="page">
      <MobileTop />
      <header className="page-header">
        <div>
          <div className="eyebrow">Statistika</div>
          <h1>Napredek</h1>
          <p>Primerjava s prejšnjim enako dolgim obdobjem.</p>
        </div>
        <div className="segmented">
          {Object.entries(PERIODS).map(([k, v]) => <button key={k} className={days === +k ? 'active' : ''} onClick={() => setDays(+k)}>{v}</button>)}
        </div>
      </header>

      {loading && !s ? (
        <div className="grid grid-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 140 }} />)}</div>
      ) : s.totals.count === 0 ? (
        <div className="card"><Empty /></div>
      ) : (
        <>
          <section className="grid grid-4" style={{ marginBottom: 16 }}>
            <StatCard label="Razdalja" value={fmtKm(s.period.distance)} unit="km" Icon={Route} color="#4C9BFF" footLeft={`prej ${fmtKm(s.previous.distance)} km`} footRight={<Trend value={pctChange(s.period.distance, s.previous.distance)} />} />
            <StatCard label="Aktivni čas" value={fmtHours(s.period.duration)} unit="h" Icon={Clock} color="#A78BFA" footLeft={`prej ${fmtHours(s.previous.duration)} h`} footRight={<Trend value={pctChange(s.period.duration, s.previous.duration)} />} />
            <StatCard label="Vadbe" value={fmtNum(s.period.count)} Icon={Activity} color="#FF5A1F" footLeft={`prej ${s.previous.count}`} footRight={<Trend value={pctChange(s.period.count, s.previous.count)} />} />
            <StatCard label="Kalorije" value={fmtNum(s.period.calories)} unit="kcal" Icon={Flame} color="#FF7A3D" footLeft={`prej ${fmtNum(s.previous.calories)}`} footRight={<Trend value={pctChange(s.period.calories, s.previous.calories)} />} />
          </section>

          <section className="grid grid-main" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Tedenska razdalja</div>
                <span className="card-sub">Povprečje {fmtKm(weeks.reduce((a, w) => a + w.distance, 0) / Math.max(1, weeks.length))} km / teden</span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={weeks} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="wk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF4D1F" /></linearGradient></defs>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="week" tickFormatter={fmtDayShort} tickLine={false} axisLine={false} minTickGap={16} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={fmtKm} unit="km" labelFormat={(l) => `Teden od ${fmtDayShort(l)}`} />} />
                  <Bar dataKey="distance" fill="url(#wk)" radius={[8, 8, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <div className="card-header"><div className="card-title">Vrste vadb</div><span className="card-sub">vse obdobje</span></div>
              <div style={{ position: 'relative' }}>
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie data={byType} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={3} stroke="none">
                      {byType.map((t) => <Cell key={t.type} fill={t.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip format={(v) => fmtNum(v)} unit="vadb" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
                  <div style={{ textAlign: 'center' }}><div className="num" style={{ fontSize: 30, fontWeight: 700 }}>{s.totals.count}</div><div className="card-sub">vadb</div></div>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                {byType.map((t) => {
                  const { Icon } = WORKOUT_TYPES[t.type] || WORKOUT_TYPES.run;
                  return (
                    <div className="compact-row" key={t.type}>
                      <Icon size={16} color={t.color} />
                      <div className="grow"><b>{t.name}</b></div>
                      <span className="num" style={{ fontSize: 16 }}>{fmtKm(t.distance)} km</span>
                      <span className="badge">{t.value}×</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="grid grid-main">
            <div className="card">
              <div className="card-header"><div className="card-title"><CalendarDays size={16} /> Zadnjih 6 mesecev</div><span className="card-sub">{year?.activeDays ?? 0} aktivnih dni</span></div>
              <Heatmap daily={year?.daily} />
            </div>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 8 }}>Vsa leta skupaj</div>
              <div className="kv"><span>Skupna razdalja</span><b>{fmtKm(s.totals.distance)} km</b></div>
              <div className="kv"><span>Skupni čas</span><b>{fmtDuration(s.totals.duration, { long: true })}</b></div>
              <div className="kv"><span>Koraki</span><b>{fmtNum(s.totals.steps)}</b></div>
              <div className="kv"><span><Mountain size={13} /> Vzpon</span><b>{fmtNum(s.totals.elevationGain)} m</b></div>
              <div className="kv"><span>Najhitrejši tempo</span><b>{s.records.fastestPace ? `${fmtPace(s.records.fastestPace.value)} /km` : '–'}</b></div>
              <div className="kv"><span>Najdaljši niz</span><b>{dni(s.streak.best)}</b></div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
