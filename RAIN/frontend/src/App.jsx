import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';
import WorkoutsPage from './pages/WorkoutsPage';
import WorkoutDetail from './pages/WorkoutDetail';
import ProgressPage from './pages/ProgressPage';
import ProfilePage from './pages/ProfilePage';
import Empty from './components/Empty';

function Splash() {
  return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><div className="spinner" style={{ width: 28, height: 28 }} /></div>;
}

export default function App() {
  const { token, loading } = useAuth();
  if (loading) return <Splash />;

  if (!token) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="workouts" element={<WorkoutsPage />} />
        <Route path="workouts/:id" element={<WorkoutDetail />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="login" element={<Navigate to="/" replace />} />
        <Route path="register" element={<Navigate to="/" replace />} />
        <Route path="*" element={<div className="page"><div className="card"><Empty title="Stran ne obstaja" text="Preveri naslov ali se vrni na pregled." /></div></div>} />
      </Route>
    </Routes>
  );
}
