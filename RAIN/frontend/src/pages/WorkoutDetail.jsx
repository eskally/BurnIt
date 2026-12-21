import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, Clock, Flame, Footprints, Gauge, Mountain, Route, Trash2, Zap } from 'lucide-react';
import useApi from '../lib/useApi';
import { api } from '../lib/api';
import { fmtDateLong, fmtDuration, fmtKm, fmtNum, fmtPace, fmtTime, paceOf, speedOf, capitalize } from '../lib/format';
import { TypeIcon, typeOf } from '../lib/workoutTypes';
import { analyzeRoute } from '../lib/route';
import RouteMap from '../components/RouteMap';
import ChartTooltip from '../components/ChartTooltip';
import Empty from '../components/Empty';

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: w, loading, error } = useApi(`/api/workouts/${id}`);
  const [deleting, setDeleting] = useState(false);
  const analysis = useMemo(() => analyzeRoute(w?.route, w?.duration), [w]);

  if (loading && !w) return <div className="page"><div className="skeleton" style={{ height: 480 }} /></div>;
  if (error) return <div className="page"><div className="card"><Empty title="Vadba ne obstaja" text={error.message} /></div></div>;

  const t = typeOf(w.type);
  const pace = paceOf(w);
  const isCycle = w.type === 'cycle';
  const avgSplit = analysis.splits.length ? analysis.splits.reduce((a, s) => a + s.pace, 0) / analysis.splits.length : 0;

  const remove = async () => {
    if (!window.confirm('Res želiš izbrisati to vadbo? Tega ni mogoče razveljaviti.')) return;
    setDeleting(true);
    try {
      await api(`/api/workouts/${id}`, { method: 'DELETE' });
      navigate('/workouts', { replace: true });
    } catch (e) {
      alert(e.message);
      setDeleting(false);
    }
  };

  return (
    <div className="page fade-in">
      <Link to="/workouts" className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}><ArrowLeft size={14} /> Nazaj na vadbe</Link>
      <header className="page-header">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <TypeIcon type={w.type} size={56} />
          <div>
            <div className="eyebrow" style={{ color: t.color }}>{t.label}</div>
            <h1>{w.title || capitalize(fmtDateLong(w.timestamp))}</h1>
            <p>{w.startedAt ? `${fmtTime(w.startedAt)} – ${fmtTime(w.timestamp)}` : fmtTime(w.timestamp)}</p>
          </div>
        </div>
        <button className="btn btn-danger btn-sm" onClick={remove} disabled={deleting}><Trash2 size={14} /> Izbriši</button>
      </header>

      <div className="card" style={{ padding: 0, marginBottom: 16 }}>
        <div className="detail-stats">
          <div><div className="k"><Route size={14} /> Razdalja</div><div className="v">{fmtKm(w.distance)}<small>km</small></div></div>
          <div><div className="k"><Clock size={14} /> Čas</div><div className="v">{fmtDuration(w.duration)}</div></div>
          {isCycle
            ? <div><div className="k"><Gauge size={14} /> Povp. hitrost</div><div className="v">{fmtNum(speedOf(w), 1)}<small>km/h</small></div></div>
            : <div><div className="k"><Zap size={14} /> Povp. tempo</div><div className="v">{fmtPace(pace)}<small>/km</small></div></div>}
          <div><div className="k"><Flame size={14} /> Kalorije</div><div className="v">{fmtNum(w.calories)}<small>kcal</small></div></div>
        </div>
      </div>

      <section className="grid grid-main" style={{ marginBottom: 16 }}>
        <div className="card" style={{ padding: 12 }}>
          {w.route?.length > 1
            ? <RouteMap route={w.route} height={440} color={t.color} />
            : <Empty title="Ni GPS poti" text="Za to vadbo ni shranjenih GPS točk." />}
        </div>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 8 }}>Podrobnosti</div>
          {isCycle
            ? <div className="kv"><span>Povprečni tempo</span><b>{fmtPace(pace)} /km</b></div>
            : <div className="kv"><span>Povprečna hitrost</span><b>{fmtNum(speedOf(w), 1)} km/h</b></div>}
          <div className="kv"><span><Footprints size={13} /> Koraki</span><b>{fmtNum(w.steps)}</b></div>
          <div className="kv"><span>Kadenca</span><b>{w.duration && w.steps ? `${fmtNum(w.steps / (w.duration / 60))} k/min` : '–'}</b></div>
          <div className="kv"><span><Mountain size={13} /> Vzpon</span><b>{fmtNum(w.elevationGain)} m</b></div>
          <div className="kv"><span><Gauge size={13} /> Najhitrejši km</span><b>{analysis.splits.length ? fmtPace(Math.min(...analysis.splits.filter((s) => !s.partial).map((s) => s.pace).concat(99))) : '–'}</b></div>
          <div className="kv"><span>GPS točke</span><b>{fmtNum(w.route?.length || 0)}</b></div>
        </div>
      </section>

      {analysis.series.length > 2 && (
        <section className="grid grid-2">
          <div className="card">
            <div className="card-header"><div className="card-title">Hitrost</div><span className="card-sub">km/h glede na razdaljo</span></div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={analysis.series} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                <defs><linearGradient id="spd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.color} stopOpacity={0.45} /><stop offset="1" stopColor={t.color} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="km" tickLine={false} axisLine={false} tickFormatter={(v) => `${v} km`} minTickGap={30} type="number" domain={['dataMin', 'dataMax']} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip format={(v) => fmtNum(v, 1)} unit="km/h" labelFormat={(l) => `${fmtKm(l)} km`} />} />
                <Area type="monotone" dataKey="speed" stroke={t.color} strokeWidth={2} fill="url(#spd)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <div className="card-header"><div className="card-title">Odseki po kilometrih</div><span className="card-sub">min/km · nižje je hitreje</span></div>
            {analysis.splits.length ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={analysis.splits} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="km" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => fmtPace(v)} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip format={fmtPace} unit="/km" labelFormat={(l) => `${l}. km`} />} />
                  <Bar dataKey="pace" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {analysis.splits.map((s) => <Cell key={s.km} fill={s.pace <= avgSplit ? '#3DDC97' : '#FF7A3D'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty title="Prekratka vadba" text="Odseki se prikažejo pri vadbah, daljših od 1 km." />}
          </div>
          {analysis.hasAlt && (
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-header"><div className="card-title">Višinski profil</div><span className="card-sub">m n. v.</span></div>
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={analysis.series} margin={{ top: 6, right: 4, left: -16, bottom: 0 }}>
                  <defs><linearGradient id="alt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F5C84C" stopOpacity={0.4} /><stop offset="1" stopColor="#F5C84C" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="km" type="number" domain={['dataMin', 'dataMax']} tickLine={false} axisLine={false} tickFormatter={(v) => `${v} km`} minTickGap={30} />
                  <YAxis tickLine={false} axisLine={false} domain={['dataMin - 5', 'dataMax + 5']} tickFormatter={(v) => Math.round(v)} />
                  <Tooltip content={<ChartTooltip format={(v) => fmtNum(v)} unit="m" labelFormat={(l) => `${fmtKm(l)} km`} />} />
                  <Area type="monotone" dataKey="alt" stroke="#F5C84C" strokeWidth={2} fill="url(#alt)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
