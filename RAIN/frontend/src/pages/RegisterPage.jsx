import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { api } from '../lib/api';
import AuthHero from './AuthHero';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) { setError('Gesli se ne ujemata.'); return; }
    setLoading(true);
    try {
      await api('/api/users/register', { method: 'POST', auth: false, body: { name: form.name, email: form.email, password: form.password } });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <AuthHero />
      <section className="auth-panel">
        <div className="auth-card fade-in">
          {done ? (
            <>
              <span className="badge success"><CheckCircle2 size={14} /> Račun ustvarjen</span>
              <h2 style={{ marginTop: 16 }}>Še en korak</h2>
              <p className="sub">Za varno prijavo v spletno aplikacijo nastavi Face ID na telefonu.</p>
              <div className="steps-list">
                <div className="s"><div className="n">1</div><p>Namesti in odpri mobilno aplikacijo <b>BurnIt</b>.</p></div>
                <div className="s"><div className="n">2</div><p>Prijavi se z e-pošto <b>{form.email}</b>.</p></div>
                <div className="s"><div className="n">3</div><p>Sledi navodilom za <b>nastavitev Face ID</b> (5 posnetkov obraza).</p></div>
                <div className="s"><div className="n">4</div><p>Vrni se sem in se prijavi – potrditev opraviš z obrazom.</p></div>
              </div>
              <Link to="/login" className="btn btn-primary btn-block">Na prijavo</Link>
            </>
          ) : (
            <>
              <h2>Ustvari račun</h2>
              <p className="sub">Pridruži se BurnIt in začni beležiti svoje kilometre.</p>
              {error && <div className="alert alert-error"><AlertCircle size={16} />{error}</div>}
              <form onSubmit={submit}>
                <div className="field">
                  <label htmlFor="name">Ime</label>
                  <div className="input-wrap"><User size={17} className="lead" />
                    <input id="name" className="input" required maxLength={60} placeholder="Tvoje ime" value={form.name} onChange={set('name')} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="email">E-pošta</label>
                  <div className="input-wrap"><Mail size={17} className="lead" />
                    <input id="email" className="input" type="email" required autoComplete="email" placeholder="ime@primer.si" value={form.email} onChange={set('email')} />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="password">Geslo</label>
                    <div className="input-wrap"><Lock size={17} className="lead" />
                      <input id="password" className="input" type="password" required minLength={6} autoComplete="new-password" placeholder="Vsaj 6 znakov" value={form.password} onChange={set('password')} />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="confirm">Ponovi geslo</label>
                    <div className="input-wrap"><Lock size={17} className="lead" />
                      <input id="confirm" className="input" type="password" required minLength={6} autoComplete="new-password" placeholder="••••••" value={form.confirm} onChange={set('confirm')} />
                    </div>
                  </div>
                </div>
                <button className="btn btn-primary btn-block" disabled={loading} style={{ marginTop: 8 }}>
                  {loading ? <span className="spinner" /> : 'Ustvari račun'}
                </button>
              </form>
              <p className="auth-switch">Že imaš račun? <Link to="/login">Prijava</Link></p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
