import { NavLink, Outlet } from 'react-router-dom';
import { Activity, BarChart3, LayoutDashboard, LogOut, Settings } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../lib/auth';

const NAV = [
  { to: '/', label: 'Pregled', Icon: LayoutDashboard, end: true },
  { to: '/workouts', label: 'Vadbe', Icon: Activity },
  { to: '/progress', label: 'Napredek', Icon: BarChart3 },
  { to: '/profile', label: 'Profil', Icon: Settings },
];

export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <nav className="nav">
          <div className="nav-label">Meni</div>
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{initials(user?.name)}</div>
            <div className="meta">
              <b>{user?.name || '…'}</b>
              <span>{user?.faceEnrolled ? 'Face ID aktiven' : 'Face ID ni nastavljen'}</span>
            </div>
            <button className="btn btn-ghost icon-btn" onClick={logout} title="Odjava" aria-label="Odjava">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>

      <nav className="mobile-bar">
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon size={20} /> {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function MobileTop() {
  const { logout } = useAuth();
  return (
    <div className="mobile-top">
      <Logo />
      <button className="btn btn-ghost icon-btn" onClick={logout} aria-label="Odjava"><LogOut size={16} /></button>
    </div>
  );
}
