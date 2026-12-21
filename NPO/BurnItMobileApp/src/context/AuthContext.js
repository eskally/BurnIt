import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setAuthToken, setUnauthorizedHandler } from '../lib/api';
import { secure } from '../lib/storage';
import { registerPushToken } from '../services/push';

const TOKEN_KEY = 'burnit_token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  // Po registraciji uporabnika najprej popeljemo skozi nastavitev Face ID
  const [needsFaceSetup, setNeedsFaceSetup] = useState(false);

  const applyToken = useCallback(async (t) => {
    setAuthToken(t);
    setToken(t);
    if (t) await secure.set(TOKEN_KEY, t);
    else await secure.remove(TOKEN_KEY);
  }, []);

  const signOut = useCallback(async () => {
    await applyToken(null);
    setUser(null);
    setNeedsFaceSetup(false);
  }, [applyToken]);

  const refreshUser = useCallback(async () => {
    const me = await api.get('/api/users/me');
    setUser(me);
    return me;
  }, []);

  // Obnovi sejo ob zagonu aplikacije
  useEffect(() => {
    setUnauthorizedHandler(() => { signOut(); });
    (async () => {
      try {
        const saved = await secure.get(TOKEN_KEY);
        if (saved) {
          setAuthToken(saved);
          const me = await api.get('/api/users/me');
          setUser(me);
          setToken(saved);
          registerPushToken().catch(() => {});
        }
      } catch (e) {
        if (e.status === 401) await secure.remove(TOKEN_KEY);
        else {
          // brez povezave – ostani prijavljen z zadnjim žetonom
          const saved = await secure.get(TOKEN_KEY);
          if (saved) setToken(saved);
        }
      } finally {
        setBooting(false);
      }
    })();
  }, [signOut]);

  const signIn = useCallback(async (email, password) => {
    const res = await api.post('/api/users/login', { email: email.trim(), password, client: 'mobile' });
    setUser(res.user);
    await applyToken(res.token);
    registerPushToken().catch(() => {});
    return res.user;
  }, [applyToken]);

  const signUp = useCallback(async (name, email, password) => {
    const res = await api.post('/api/users/register', { name: name.trim(), email: email.trim(), password, client: 'mobile' });
    setUser(res.user);
    setNeedsFaceSetup(true);
    await applyToken(res.token);
    registerPushToken().catch(() => {});
    return res.user;
  }, [applyToken]);

  const value = useMemo(() => ({
    token, user, booting, needsFaceSetup,
    signIn, signUp, signOut, refreshUser, setUser,
    finishFaceSetup: () => setNeedsFaceSetup(false),
  }), [token, user, booting, needsFaceSetup, signIn, signUp, signOut, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth mora biti znotraj AuthProvider');
  return ctx;
};
