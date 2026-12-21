import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTok] = useState(getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  const logout = useCallback(() => {
    setToken(null);
    setTok(null);
    setUser(null);
  }, []);

  const login = useCallback((newToken, newUser) => {
    setToken(newToken);
    setTok(newToken);
    if (newUser) setUser(newUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await api('/api/users/me');
    setUser(me);
    return me;
  }, []);

  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    let alive = true;
    api('/api/users/me')
      .then((me) => alive && setUser(me))
      .catch(() => alive && logout())
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [token, logout]);

  const value = useMemo(() => ({ token, user, loading, login, logout, refreshUser, setUser }), [token, user, loading, login, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
