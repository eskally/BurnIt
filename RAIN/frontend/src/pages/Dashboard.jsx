import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChevronRight, Clock, Flame, Footprints, MapPin, Route, Trophy, Zap } from 'lucide-react';
import useApi from '../lib/useApi';
import { tzOffset } from '../lib/api';
import { useAuth } from '../lib/auth';
import { fmtDayShort, fmtDuration, fmtHours, fmtKm, fmtNum, fmtPace, fmtWeekday, greeting, paceOf, speedOf, pctChange, relativeDay, vadb, dni } from '../lib/format';
import { TypeIcon, typeOf } from '../lib/workoutTypes';
import StatCard, { Trend } from '../components/StatCard';
import Rings from '../components/Rings';
import RouteMap from '../components/RouteMap';
import MiniRoute from '../components/MiniRoute';
import ChartTooltip from '../components/ChartTooltip';
import Empty from '../components/Empty';
import { MobileTop } from '../components/Layout';

const METRICS = {
  distance: { label: 'Razdalja', unit: 'km', color: 'var(--c-distance)', hex: '#4C9BFF', fmt: (v) => fmtKm(v) },
  calories: { label: 'Kalorije', unit: 'kcal', color: 'var(--c-calories)', hex: '#FF7A3D', fmt: (v) => fmtNum(v) },
  steps: { label: 'Koraki', unit: '', color: 'var(--c-steps)', hex: '#3DDC97', fmt: (v) => fmtNum(v) },
  duration: { label: 'Čas', unit: 'min', color: 'var(--c-time)', hex: '#A78BFA', fmt: (v) => fmtNum(v / 60) },
};

function Skeleton() {
  return (
    <div className="page">
      <div className="skeleton" style={{ height: 60, width: 320, marginBottom: 24 }} />
      <div className="grid grid-4" style={{ marginBottom: 16 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 150 }} />)}</div>
      <div className="grid grid-main"><div className="skeleton" style={{ height: 360 }} /><div className="skeleton" style={{ height: 360 }} /></div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useApi(`/api/workouts/stats?days=30&tz=${tzOffset()}`);
  const workouts = useApi('/api/workouts?limit=6');
  const [metric, setMetric] = useState('distance');

  const s = stats.data;
  const recent = workouts.data || [];
  const latest = recent.find((w) => w.route?.length > 1);
  const goals = user?.goals || { dailySteps: 10000, dailyCalories: 500, weeklyKm: 20 };

  const week7 = useMemo(() => (s?.daily || []).slice(-7), [s]);
  const m = METRICS[metric];

  if (stats.loading && !s) return <Skeleton />;

  if (stats.error) {
    return <div className="page"><div className="alert alert-error">{stats.error.message}</div></div>;
  }

  const hasData = s.totals.count > 0;
  const periodDays = s.days;

  return (
    <div className="page">
      <MobileTop />
      <header className="page-header">
        <div>
          <div className="eyebrow">{new Intl.DateTimeFormat('sl-SI', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</div>
          <h1>{greeting()}, {user?.name?.split(' ')[0] || 'športnik'} 🔥</h1>
          <p>{hasData ? `Zadnjih ${periodDays} dni: ${vadb(s.period.count)} in ${fmtKm(s.period.distance)} km skupaj.` : 'Tukaj se bo prikazal pregled tvojih vadb.'}</p>
        </div>
        <div className="chips">
          <span className="badge brand"><Flame size={14} /> {dni(s.streak.current)} zapored</span>
          <span className="badge"><Trophy size={14} /> Rekord niza: {s.streak.best}</span>
        </div>
      </header>

      <section className="grid grid-4" style={{ marginBottom: 16 }}>
        <StatCard label="Ta teden" value={fmtKm(s.week.distance)} unit={`/ ${goals.weeklyKm} km`} Icon={Route} color="#4C9BFF"
          progress={s.week.distance / goals.weeklyKm} footLeft={`${vadb(s.week.count)} ta teden`} />
        <StatCard label="Kalorije danes" value={fmtNum(s.today.calories)} unit="kcal" Icon={Flame} color="#FF7A3D"
          progress={s.today.calories / goals.dailyCalories} footLeft={`Cilj ${fmtNum(goals.dailyCalories)} kcal`} />
        <StatCard label={`Aktivni čas · ${periodDays} dni`} value={fmtHours(s.period.duration)} unit="h" Icon={Clock} color="#A78BFA"
          footLeft="vs. prejšnje obdobje" footRight={<Trend value={pctChange(s.period.duration, s.previous.duration)} />} />
        <StatCard label={`Koraki · ${periodDays} dni`} value={fmtNum(s.period.steps)} Icon={Footprints} color="#3DDC97"
          footLeft="vs. prejšnje obdobje" footRight={<Trend value={pctChange(s.period.steps, s.previous.steps)} />} />
      </section>

      {!hasData ? (
        <div className="card"><Empty /></div>
      ) : (
        <>
          <section className="grid grid-main" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Aktivnost · zadnjih {periodDays} dni</div>
                  <div className="card-sub">Skupaj {m.fmt(s.period[metric])} {m.unit}</div>
                </div>
                <div className="segmented">
                  {Object.entries(METRICS).map(([k, v]) => (
                    <button key={k} className={metric === k ? 'active' : ''} onClick={() => setMetric(k)}>{v.label}</button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={s.daily} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={m.hex} stopOpacity={1} />
                      <stop offset="100%" stopColor={m.hex} stopOpacity={0.45} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="date" tickFormatter={fmtDayShort} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => (metric === 'duration' ? Math.round(v / 60) : v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={m.fmt} unit={m.unit} labelFormat={(l) => new Intl.DateTimeFormat('sl-SI', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(l))} />} />
                  <Bar dataKey={metric} fill="url(#barFill)" radius={[5, 5, 0, 0]} maxBarSize={18} animationDuration={500} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Današnji cilji</div>
                <span className="card-sub">{new Intl.DateTimeFormat('sl-SI', { day: 'numeric', month: 'short' }).format(new Date())}</span>
              </div>
              <div className="rings">
                <Rings rings={[
                  { key: 'cal', color: '#FF7A3D', value: s.today.calories / goals.dailyCalories },
                  { key: 'steps', color: '#3DDC97', value: s.today.steps / goals.dailySteps },
                  { key: 'km', color: '#4C9BFF', value: s.week.distance / goals.weeklyKm },
                ]} />
                <div className="ring-legend">
                  <div className="item"><span className="dot" style={{ background: '#FF7A3D' }} /><div><b>{fmtNum(s.today.calories)}<span> / {fmtNum(goals.dailyCalories)} kcal</span></b><span>Kalorije</span></div></div>
                  <div className="item"><span className="dot" style={{ background: '#3DDC97' }} /><div><b>{fmtNum(s.today.steps)}<span> / {fmtNum(goals.dailySteps)}</span></b><span>Koraki</span></div></div>
                  <div className="item"><span className="dot" style={{ background: '#4C9BFF' }} /><div><b>{fmtKm(s.week.distance)}<span> / {goals.weeklyKm} km</span></b><span>Tedenska razdalja</span></div></div>
                </div>
              </div>
              <div style={{ marginTop: 22 }}>
                <div className="card-sub" style={{ marginBottom: 8 }}>Zadnjih 7 dni · km</div>
                <ResponsiveContainer width="100%" height={110}>
                  <BarChart data={week7} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="date" tickFormatter={fmtWeekday} tickLine={false} axisLine={false} interval={0} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={fmtKm} unit="km" labelFormat={fmtDayShort} />} />
                    <Bar dataKey="distance" fill="#FF5A1F" radius={[5, 5, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="grid grid-main" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Zadnje vadbe</div>
                <Link to="/workouts" className="btn btn-ghost btn-sm">Vse vadbe <ChevronRight size={14} /></Link>
              </div>
              <div className="list">
                {recent.slice(0, 5).map((w) => (
                  <Link to={`/workouts/${w._id}`} className="row" key={w._id}>
                    <TypeIcon type={w.type} />
                    <div className="title"><b>{typeOf(w.type).label}</b><span>{relativeDay(w.timestamp)}</span></div>
                    <div className="metric"><b>{fmtKm(w.distance)}</b><span>km</span></div>
                    <div className="metric hide-xs"><b>{fmtDuration(w.duration)}</b><span>čas</span></div>
                    <div className="metric hide-sm">{w.type === 'cycle' ? <><b>{fmtNum(speedOf(w), 1)}</b><span>km/h</span></> : <><b>{fmtPace(paceOf(w))}</b><span>/km</span></>}</div>
                    <div className="metric hide-sm hide-md"><b>{fmtNum(w.calories)}</b><span>kcal</span></div>
                    <div className="hide-sm"><MiniRoute route={w.route} color={typeOf(w.type).color} /></div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title"><MapPin size={16} color="#FF5A1F" /> Zadnja pot</div>
                {latest && <Link to={`/workouts/${latest._id}`} className="card-sub">Podrobnosti →</Link>}
              </div>
              <RouteMap route={latest?.route || []} height={250} color={typeOf(latest?.type).color} />
              {latest && (
                <div className="grid grid-3" style={{ marginTop: 14, gap: 8 }}>
                  <div><div className="card-sub">Razdalja</div><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{fmtKm(latest.distance)} km</div></div>
                  <div><div className="card-sub">Tempo</div><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{fmtPace(paceOf(latest))}</div></div>
                  <div><div className="card-sub">Čas</div><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{fmtDuration(latest.duration)}</div></div>
                </div>
              )}
            </div>
          </section>

          <section className="grid grid-4">
            {[
              { k: 'longestDistance', label: 'Najdaljša razdalja', f: (v) => `${fmtKm(v)} km`, Icon: Route },
              { k: 'fastestPace', label: 'Najhitrejši tempo', f: (v) => `${fmtPace(v)} /km`, Icon: Zap },
              { k: 'longestDuration', label: 'Najdaljša vadba', f: (v) => fmtDuration(v, { long: true }), Icon: Clock },
              { k: 'mostCalories', label: 'Največ kalorij', f: (v) => `${fmtNum(v)} kcal`, Icon: Flame },
            ].map(({ k, label, f, Icon }) => (
              <div className="record" key={k}>
                <div className="ic"><Icon size={18} /></div>
                <div><b>{s.records[k] ? f(s.records[k].value) : '–'}</b><span>{label}</span></div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
