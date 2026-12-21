import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Pedometer } from 'expo-sensors';
import { api } from './api';

// Naloži podatke ob vsakem prikazu zaslona (+ ročna osvežitev)
export function useFocusFetch(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (!path) return;
    if (isRefresh) setRefreshing(true);
    try {
      setData(await api.get(path));
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [path]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { data, error, loading, refreshing, refresh: () => load(true), setData };
}

// Preverja, ali v brskalniku čaka prijava, ki jo je treba potrditi z obrazom
export function usePending2FA(enabled) {
  const [pending, setPending] = useState(null);
  const timer = useRef(null);

  const check = useCallback(async () => {
    try {
      const res = await api.get('/api/2fa/pending');
      setPending(res.pending ? res : null);
    } catch {
      /* brez povezave */
    }
  }, []);

  useEffect(() => {
    if (!enabled) { setPending(null); return undefined; }
    const start = () => { check(); clearInterval(timer.current); timer.current = setInterval(check, 4000); };
    const stop = () => clearInterval(timer.current);
    start();
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? start() : stop()));
    return () => { stop(); sub.remove(); };
  }, [enabled, check]);

  return { pending, check, dismiss: () => setPending(null) };
}

// Današnji koraki iz senzorja telefona (iOS podpira zgodovino, Android ne)
export function useTodaySteps() {
  const [steps, setSteps] = useState(null);
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'ios') return undefined;
    let alive = true;
    (async () => {
      try {
        if (!(await Pedometer.isAvailableAsync())) return;
        const { status } = await Pedometer.requestPermissionsAsync();
        if (status !== 'granted') return;
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const r = await Pedometer.getStepCountAsync(start, new Date());
        if (alive) setSteps(r.steps);
      } catch {
        /* ni podatka */
      }
    })();
    return () => { alive = false; };
  }, []));
  return steps;
}
