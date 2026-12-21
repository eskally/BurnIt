import Logo from '../components/Logo';

export default function AuthHero() {
  return (
    <section className="auth-hero">
      <svg className="lines" viewBox="0 0 600 800" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="hl" x1="0" x2="1">
            <stop offset="0" stopColor="#FF5A1F" stopOpacity="0" />
            <stop offset="0.5" stopColor="#FF8A3D" stopOpacity="0.55" />
            <stop offset="1" stopColor="#FFB03A" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M-20 ${520 + i * 34} C 140 ${380 + i * 30}, 300 ${640 - i * 12}, 620 ${300 + i * 40}`} stroke="url(#hl)" strokeWidth="1.4" fill="none" />
        ))}
      </svg>
      <Logo />
      <h1>Vsak korak<br />šteje. <em>Prižgi ga.</em></h1>
      <p className="lead">Spremljaj teke, hojo in pohode z mobilno aplikacijo, tukaj pa analiziraj poti, tempo in napredek proti svojim ciljem.</p>
      <div className="hero-stats">
        <div className="hero-stat"><b className="num">GPS</b><span>Poti na zemljevidu</span></div>
        <div className="hero-stat"><b className="num">2FA</b><span>Prijava s Face ID</span></div>
        <div className="hero-stat"><b className="num">24/7</b><span>Sinhronizacija prek MQTT</span></div>
      </div>
    </section>
  );
}
