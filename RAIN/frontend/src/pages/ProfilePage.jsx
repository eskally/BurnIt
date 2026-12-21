import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Ruler, ScanFace, ShieldCheck, Smartphone, Target, User, Weight } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { fmtDate, fmtDateLong } from '../lib/format';
import { initials, MobileTop } from '../components/Layout';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setForm({ name: user.name, weightKg: user.weightKg, heightCm: user.heightCm, ...user.goals });
  }, [user]);

  if (!form) return <div className="page"><div className="skeleton" style={{ height: 400 }} /></div>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const bmi = form.weightKg && form.heightCm ? form.weightKg / (form.heightCm / 100) ** 2 : null;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const updated = await api('/api/users/me', {
        method: 'PATCH',
        body: {
          name: form.name, weightKg: Number(form.weightKg), heightCm: Number(form.heightCm),
          goals: { dailySteps: Number(form.dailySteps), dailyCalories: Number(form.dailyCalories), weeklyKm: Number(form.weeklyKm) },
        },
      });
      setUser(updated);
      setMsg({ ok: true, text: 'Spremembe shranjene.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <MobileTop />
      <header className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="avatar" style={{ width: 64, height: 64, fontSize: 22 }}>{initials(user.name)}</div>
          <div>
            <div className="eyebrow">Profil</div>
            <h1>{user.name}</h1>
            <p>{user.email} · član od {fmtDate(user.createdAt)}</p>
          </div>
        </div>
      </header>

      <section className="grid grid-main">
        <form className="card" onSubmit={save}>
          {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`}>{msg.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{msg.text}</div>}
          <div className="card-title" style={{ marginBottom: 16 }}><User size={16} /> Osebni podatki</div>
          <div className="field">
            <label htmlFor="name">Ime</label>
            <input id="name" className="input" value={form.name} onChange={set('name')} required maxLength={60} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="w"><Weight size={13} /> Teža (kg)</label>
              <input id="w" className="input" type="number" min="25" max="300" step="0.1" value={form.weightKg} onChange={set('weightKg')} />
            </div>
            <div className="field">
              <label htmlFor="h"><Ruler size={13} /> Višina (cm)</label>
              <input id="h" className="input" type="number" min="100" max="250" value={form.heightCm} onChange={set('heightCm')} />
            </div>
          </div>
          <p className="field-hint" style={{ marginTop: -6, marginBottom: 22 }}>Teža se uporablja za izračun porabljenih kalorij.{bmi ? ` ITM: ${bmi.toFixed(1)}` : ''}</p>

          <div className="card-title" style={{ marginBottom: 16 }}><Target size={16} /> Cilji</div>
          <div className="field-row">
            <div className="field"><label htmlFor="ds">Dnevni koraki</label><input id="ds" className="input" type="number" min="1000" step="500" value={form.dailySteps} onChange={set('dailySteps')} /></div>
            <div className="field"><label htmlFor="dc">Dnevne kalorije (kcal)</label><input id="dc" className="input" type="number" min="50" step="50" value={form.dailyCalories} onChange={set('dailyCalories')} /></div>
          </div>
          <div className="field"><label htmlFor="wk">Tedenska razdalja (km)</label><input id="wk" className="input" type="number" min="1" step="1" value={form.weeklyKm} onChange={set('weeklyKm')} /></div>
          <button className="btn btn-primary" disabled={saving}>{saving ? <span className="spinner" /> : 'Shrani spremembe'}</button>
        </form>

        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title"><ScanFace size={16} /> Face ID</div>
              {user.faceEnrolled ? <span className="badge success"><CheckCircle2 size={13} /> Aktiven</span> : <span className="badge">Ni nastavljen</span>}
            </div>
            {user.faceEnrolled ? (
              <p className="text-2">Face ID je bil nastavljen <b>{fmtDateLong(user.faceEnrolledAt)}</b>. Vsako prijavo v spletno aplikacijo potrdiš z obrazom na telefonu.</p>
            ) : (
              <p className="text-2">Face ID še ni nastavljen. Brez njega se v spletno aplikacijo ne moreš prijaviti z dvostopenjsko zaščito.</p>
            )}
            <div className="alert alert-info" style={{ marginTop: 16, marginBottom: 0 }}>
              <Smartphone size={16} />
              <span>Face ID nastaviš ali ponastaviš v mobilni aplikaciji: <b>Profil → Face ID</b>.</span>
            </div>
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}><ShieldCheck size={16} /> Kako deluje zaščita</div>
            <div className="steps-list" style={{ margin: 0 }}>
              <div className="s"><div className="n">1</div><p>Geslo preveri strežnik – brskalnik še ne dobi dostopa.</p></div>
              <div className="s"><div className="n">2</div><p>Telefon zajame dva posnetka: naravnost in z obrnjeno glavo (zaščita pred fotografijo).</p></div>
              <div className="s"><div className="n">3</div><p>ORV storitev primerja vektor obraza s tvojim vpisanim Face ID. Šele nato brskalnik prejme žeton.</p></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
