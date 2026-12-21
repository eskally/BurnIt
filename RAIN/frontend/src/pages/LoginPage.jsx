import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, ScanFace, ShieldCheck, Smartphone } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import AuthHero from './AuthHero';

const POLL_MS = 1500;

function FaceScan({ progress }) {
  const r = 80;
  const circ = 2 * Math.PI * r;
  return (
    <div className="scan">
      <div className="pulse" />
      <svg className="ring" viewBox="0 0 168 168" width="168" height="168">
        <circle cx="84" cy="84" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
        <circle cx="84" cy="84" r={r} fill="none" stroke="url(#sg)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${circ * progress} ${circ}`} style={{ transition: 'stroke-dasharray 1s linear' }} />
        <defs><linearGradient id="sg"><stop offset="0" stopColor="#FF4D1F" /><stop offset="1" stopColor="#FFB03A" /></linearGradient></defs>
      </svg>
      <div className="face"><div className="beam" /><ScanFace size={52} strokeWidth={1.4} color="#FF8A3D" /></div>
    </div>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [notEnrolled, setNotEnrolled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null); // { sessionToken, pollSecret, expiresAt, name }
  const [now, setNow] = useState(Date.now());
  const [attempts, setAttempts] = useState(0);
  const sessionRef = useRef(null);

  // Med čakanjem na potrditev sprašuj strežnik za stanje
  useEffect(() => {
    if (!session) return undefined;
    sessionRef.current = session;
    let stopped = false;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = async () => {
      if (stopped) return;
      try {
        const res = await api(`/api/2fa/status?token=${encodeURIComponent(session.sessionToken)}&secret=${encodeURIComponent(session.pollSecret)}`, { auth: false });
        if (res.status === 'verified' && res.token) {
          sessionRef.current = null;
          login(res.token, res.user);
          navigate('/', { replace: true });
          return;
        }
        if (res.status === 'rejected') { setSession(null); setError('Prijava je bila zavrnjena na telefonu.'); return; }
        if (res.status === 'expired') { setSession(null); setError('Čas za potrditev je potekel. Poskusi znova.'); return; }
        setAttempts(res.attempts || 0);
      } catch {
        /* začasna napaka – poskusi znova */
      }
      if (!stopped) setTimeout(poll, POLL_MS);
    };
    poll();
    return () => { stopped = true; clearInterval(tick); };
  }, [session, login, navigate]);

  // Prekliči sejo, če uporabnik zapusti stran
  useEffect(() => () => {
    const s = sessionRef.current;
    if (s) api('/api/2fa/cancel', { method: 'POST', auth: false, body: { token: s.sessionToken, secret: s.pollSecret } }).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNotEnrolled(false);
    setLoading(true);
    try {
      const res = await api('/api/users/login', { method: 'POST', auth: false, body: { ...form, client: 'web' } });
      if (res.requires2FA) {
        setAttempts(0);
        setSession({ ...res, name: res.user?.name });
      } else if (res.token) {
        login(res.token, res.user);
        navigate('/', { replace: true });
      }
    } catch (err) {
      if (err.data?.code === 'FACE_NOT_ENROLLED') setNotEnrolled(true);
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    const s = session;
    setSession(null);
    sessionRef.current = null;
    if (s) await api('/api/2fa/cancel', { method: 'POST', auth: false, body: { token: s.sessionToken, secret: s.pollSecret } }).catch(() => {});
  };

  const left = session ? Math.max(0, Math.round((new Date(session.expiresAt).getTime() - now) / 1000)) : 0;

  return (
    <div className="auth">
      <AuthHero />
      <section className="auth-panel">
        <div className="auth-card fade-in" key={session ? '2fa' : 'login'}>
          {session ? (
            <div style={{ textAlign: 'center' }}>
              <span className="badge brand"><ShieldCheck size={14} /> Dvostopenjska prijava</span>
              <h2 style={{ marginTop: 16 }}>Potrdi na telefonu</h2>
              <p className="sub" style={{ marginBottom: 8 }}>
                {session.name ? `${session.name}, odpri` : 'Odpri'} aplikacijo BurnIt in skeniraj obraz.
              </p>
              <FaceScan progress={Math.min(1, left / 120)} />
              <div className="num" style={{ fontSize: 32, fontWeight: 700 }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>
              <p className="muted" style={{ marginBottom: 20 }}>
                {attempts > 0 ? `Neuspešni poskusi: ${attempts}/5` : session.pushSent ? 'Obvestilo je bilo poslano na telefon.' : 'Čakam na potrditev …'}
              </p>
              <div className="steps-list" style={{ textAlign: 'left' }}>
                <div className="s"><div className="n">1</div><p>Odpri <b>BurnIt</b> na svojem telefonu.</p></div>
                <div className="s"><div className="n">2</div><p>Tapni pasico <b>»Potrdi prijavo«</b> na vrhu domačega zaslona.</p></div>
                <div className="s"><div className="n">3</div><p>Poglej v kamero in nato rahlo obrni glavo.</p></div>
              </div>
              <button className="btn btn-ghost btn-block" onClick={cancel}>Prekliči</button>
            </div>
          ) : (
            <>
              <h2>Dobrodošli nazaj 👋</h2>
              <p className="sub">Prijavi se za pregled svojih vadb.</p>
              {error && <div className="alert alert-error"><AlertCircle size={16} />{error}</div>}
              {notEnrolled && (
                <div className="alert alert-info">
                  <Smartphone size={16} />
                  <div>
                    <b>Najprej nastavi Face ID.</b> Za prijavo v spletno aplikacijo odpri mobilno aplikacijo BurnIt → Profil → Face ID in skeniraj obraz.
                  </div>
                </div>
              )}
              <form onSubmit={submit}>
                <div className="field">
                  <label htmlFor="email">E-pošta</label>
                  <div className="input-wrap">
                    <Mail size={17} className="lead" />
                    <input id="email" className="input" type="email" autoComplete="email" placeholder="ime@primer.si" required
                      value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="password">Geslo</label>
                  <div className="input-wrap">
                    <Lock size={17} className="lead" />
                    <input id="password" className="input" type="password" autoComplete="current-password" placeholder="••••••••" required
                      value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-primary btn-block" disabled={loading} style={{ marginTop: 8 }}>
                  {loading ? <span className="spinner" /> : 'Prijava'}
                </button>
              </form>
              <div className="alert alert-info" style={{ marginTop: 20, marginBottom: 0 }}>
                <ScanFace size={16} />
                <span>Po vnosu gesla prijavo potrdiš z obrazom v mobilni aplikaciji.</span>
              </div>
              <p className="auth-switch">Še nimaš računa? <Link to="/register">Ustvari račun</Link></p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
