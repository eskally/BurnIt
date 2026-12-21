import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Clock, Flame, Route } from 'lucide-react';
import useApi from '../lib/useApi';
import { fmtDuration, fmtHours, fmtKm, fmtNum, fmtPace, paceOf, speedOf, relativeDay, vadb } from '../lib/format';
import { TypeIcon, WORKOUT_TYPES, typeOf } from '../lib/workoutTypes';
import MiniRoute from '../components/MiniRoute';
import StatCard from '../components/StatCard';
import Empty from '../components/Empty';
import { MobileTop } from '../components/Layout';

const SORTS = {
  date: { label: 'Najnovejše', fn: (a, b) => new Date(b.timestamp) - new Date(a.timestamp) },
  distance: { label: 'Razdalja', fn: (a, b) => b.distance - a.distance },
  duration: { label: 'Trajanje', fn: (a, b) => b.duration - a.duration },
  pace: { label: 'Tempo', fn: (a, b) => (paceOf(a) || 99) - (paceOf(b) || 99) },
};

const monthKey = (d) => new Intl.DateTimeFormat('sl-SI', { month: 'long', year: 'numeric' }).format(new Date(d));

export default function WorkoutsPage() {
  const { data, loading, error } = useApi('/api/workouts');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('date');

  const list = useMemo(() => {
    const items = (data || []).filter((w) => type === 'all' || w.type === type);
    return [...items].sort(SORTS[sort].fn);
  }, [data, type, sort]);

  const totals = useMemo(() => list.reduce((t, w) => ({
    distance: t.distance + (w.distance || 0), duration: t.duration + (w.duration || 0), calories: t.calories + (w.calories || 0),
  }), { distance: 0, duration: 0, calories: 0 }), [list]);

  // Pri razvrščanju po datumu skupine po mesecih
  const groups = useMemo(() => {
    if (sort !== 'date') return [{ key: SORTS[sort].label, items: list }];
    const map = new Map();
    list.forEach((w) => { const k = monthKey(w.timestamp); map.set(k, [...(map.get(k) || []), w]); });
    return [...map.entries()].map(([key, items]) => ({ key, items }));
  }, [list, sort]);

  return (
    <div className="page">
      <MobileTop />
      <header className="page-header">
        <div>
          <div className="eyebrow">Dnevnik</div>
          <h1>Moje vadbe</h1>
          <p>Vse vadbe, posnete z mobilno aplikacijo.</p>
        </div>
        <div className="segmented">
          {Object.entries(SORTS).map(([k, v]) => <button key={k} className={sort === k ? 'active' : ''} onClick={() => setSort(k)}>{v.label}</button>)}
        </div>
      </header>

      <div className="chips" style={{ marginBottom: 16 }}>
        <button className={`chip${type === 'all' ? ' active' : ''}`} onClick={() => setType('all')}><Activity size={14} /> Vse</button>
        {Object.entries(WORKOUT_TYPES).map(([k, { label, Icon, color }]) => (
          <button key={k} className={`chip${type === k ? ' active' : ''}`} onClick={() => setType(k)}><Icon size={14} color={color} /> {label}</button>
        ))}
      </div>

      <section className="grid grid-4" style={{ marginBottom: 16 }}>
        <StatCard label="Vadbe" value={fmtNum(list.length)} Icon={Activity} color="#FF5A1F" />
        <StatCard label="Razdalja" value={fmtKm(totals.distance)} unit="km" Icon={Route} color="#4C9BFF" />
        <StatCard label="Čas" value={fmtHours(totals.duration)} unit="h" Icon={Clock} color="#A78BFA" />
        <StatCard label="Kalorije" value={fmtNum(totals.calories)} unit="kcal" Icon={Flame} color="#FF7A3D" />
      </section>

      {error && <div className="alert alert-error">{error.message}</div>}
      {loading && !data ? (
        <div className="card">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 56, margin: '8px 0' }} />)}</div>
      ) : list.length === 0 ? (
        <div className="card"><Empty title={type === 'all' ? 'Še ni vadb' : 'Ni vadb te vrste'} /></div>
      ) : (
        groups.map((g) => (
          <div className="card fade-in" key={g.key} style={{ marginBottom: 16 }}>
            <div className="card-header">
              <div className="card-title" style={{ textTransform: 'capitalize' }}>{g.key}</div>
              <span className="card-sub">{vadb(g.items.length)} · {fmtKm(g.items.reduce((a, w) => a + w.distance, 0))} km</span>
            </div>
            <div className="list">
              {g.items.map((w) => (
                <Link to={`/workouts/${w._id}`} className="row" key={w._id}>
                  <TypeIcon type={w.type} />
                  <div className="title"><b>{w.title || typeOf(w.type).label}</b><span>{relativeDay(w.timestamp)}</span></div>
                  <div className="metric"><b>{fmtKm(w.distance)}</b><span>km</span></div>
                  <div className="metric hide-xs"><b>{fmtDuration(w.duration)}</b><span>čas</span></div>
                  <div className="metric hide-sm">{w.type === 'cycle' ? <><b>{fmtNum(speedOf(w), 1)}</b><span>km/h</span></> : <><b>{fmtPace(paceOf(w))}</b><span>min/km</span></>}</div>
                  <div className="metric hide-sm hide-md"><b>{fmtNum(w.calories)}</b><span>kcal</span></div>
                  <div className="hide-sm"><MiniRoute route={w.route} color={typeOf(w.type).color} /></div>
                </Link>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
