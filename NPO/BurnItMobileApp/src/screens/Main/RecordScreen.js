// Snemanje vadbe: GPS pot, razdalja, tempo, koraki, vzpon in kalorije v živo
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import * as Crypto from 'expo-crypto';
import { Pedometer } from 'expo-sensors';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import RouteMap from '../../components/RouteMap';
import { useAuth } from '../../context/AuthContext';
import { estimateCalories, haversine, MAX_SPEED } from '../../lib/geo';
import { fillSteps } from '../../lib/steps';
import { fmtClock, fmtKm, fmtNum, fmtPace } from '../../lib/format';
import { connectMQTT, disconnectMQTT } from '../../services/mqttService';
import { startBackgroundLocation, stopBackgroundLocation } from '../../services/backgroundLocation';
import { C, R, S, T, WORKOUT_TYPES, typeOf } from '../../theme';

const MAX_ACCURACY_M = 35;
const MIN_STEP_KM = 0.003; // 3 m – manjši premiki so GPS šum

export default function RecordScreen({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState('run');
  const [status, setStatus] = useState('idle'); // idle | running | paused | finishing
  const [gps, setGps] = useState({ state: 'searching', accuracy: null });
  const [current, setCurrent] = useState(null);
  const [route, setRoute] = useState([]);
  const [distance, setDistance] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [steps, setSteps] = useState(0);
  const [elevation, setElevation] = useState(0);
  const [speed, setSpeed] = useState(0);

  const r = useRef({ accMs: 0, segStart: 0, last: null, lastAlt: null, stepsBase: 0, steps: null, startedAt: null, status: 'idle', type: 'run', background: false, segments: [] }).current;
  const locSub = useRef(null);
  const pedoSub = useRef(null);

  // ------------------------------------------------------------ GPS
  const onLocation = useCallback((loc) => {
    const { latitude: lat, longitude: lon, accuracy, altitude, speed: s } = loc.coords;
    setGps({ state: accuracy && accuracy <= MAX_ACCURACY_M ? 'good' : 'weak', accuracy });
    setCurrent({ lat, lon });
    if (r.status !== 'running' || (accuracy && accuracy > MAX_ACCURACY_M)) return;

    const point = { lat, lon, alt: Number.isFinite(altitude) ? Math.round(altitude * 10) / 10 : undefined, speed: s, timestamp: new Date(loc.timestamp || Date.now()).toISOString() };
    if (r.steps !== null) point.steps = r.steps; // koraki od začetka vadbe do te točke
    if (!r.last) {
      r.last = { ...point, t: loc.timestamp || Date.now() };
      setRoute((prev) => [...prev, point]);
      return;
    }
    const d = haversine(r.last, point);
    const dt = ((loc.timestamp || Date.now()) - r.last.t) / 1000;
    if (d < MIN_STEP_KM) return;
    const kmh = dt > 0 ? (d / dt) * 3600 : 0;
    if (kmh > MAX_SPEED[r.type]) return; // GPS skok

    if (Number.isFinite(point.alt) && Number.isFinite(r.lastAlt)) {
      const gain = point.alt - r.lastAlt;
      if (gain > 1.5) { setElevation((e) => e + gain); r.lastAlt = point.alt; } else if (gain < -1.5) r.lastAlt = point.alt;
    } else if (Number.isFinite(point.alt)) r.lastAlt = point.alt;

    r.last = { ...point, t: loc.timestamp || Date.now() };
    setSpeed(Number.isFinite(s) && s >= 0 ? s * 3.6 : kmh);
    setDistance((x) => x + d);
    setRoute((prev) => [...prev, point]);
  }, [r]);

  useEffect(() => {
    let alive = true;
    // med vadbo tocke prihajajo iz storitve v ozadju, zato teh ne stejemo dvakrat
    const onPreview = (loc) => { if (!r.background) onLocation(loc); };
    (async () => {
      await stopBackgroundLocation(); // ce je ostala vklopljena od prejsnjega zagona
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== 'granted') { setGps({ state: 'denied' }); return; }
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 2 },
        onPreview,
      );
      if (alive) locSub.current = sub; else sub.remove();
    })().catch(() => setGps({ state: 'error' }));
    return () => { alive = false; locSub.current?.remove(); stopBackgroundLocation(); };
  }, [onLocation, r]);

  // ------------------------------------------------------------ čas
  useEffect(() => {
    if (status !== 'running') return undefined;
    const t = setInterval(() => setElapsed(Math.floor((r.accMs + Date.now() - r.segStart) / 1000)), 500);
    return () => clearInterval(t);
  }, [status, r]);

  // ------------------------------------------------------------ koraki
  const startPedometer = async () => {
    if (Platform.OS === 'web') return;
    try {
      if (!(await Pedometer.isAvailableAsync())) return;
      const { status: perm } = await Pedometer.requestPermissionsAsync();
      if (perm !== 'granted') return;
      if (r.steps === null) r.steps = 0;
      pedoSub.current = Pedometer.watchStepCount(({ steps: n }) => {
        r.steps = r.stepsBase + n;
        setSteps(r.steps);
      });
    } catch {
      /* senzor ni na voljo */
    }
  };
  const stopPedometer = () => {
    pedoSub.current?.remove();
    pedoSub.current = null;
  };

  // ------------------------------------------------------------ upravljanje
  const start = async () => {
    if (gps.state === 'denied') {
      Alert.alert('Lokacija ni dovoljena', 'Za beleženje poti v nastavitvah dovoli dostop do lokacije.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Object.assign(r, { accMs: 0, segStart: Date.now(), last: null, lastAlt: null, stepsBase: 0, steps: null, startedAt: new Date(), status: 'running', type, segments: [{ from: Date.now(), to: null }] });
    setRoute([]); setDistance(0); setElapsed(0); setSteps(0); setElevation(0); setSpeed(0);
    setStatus('running');
    activateKeepAwakeAsync().catch(() => {});
    startPedometer();
    startBackgroundLocation(onLocation).then((on) => {
      if (r.status === 'idle') stopBackgroundLocation(); // vadba je bila medtem ze zavrzena
      else r.background = on;
    });
    connectMQTT(user?.id).catch(() => {});
  };

  const pause = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    r.accMs += Date.now() - r.segStart;
    r.segments[r.segments.length - 1].to = Date.now();
    r.status = 'paused';
    r.stepsBase = steps;
    stopPedometer();
    setStatus('paused');
    setSpeed(0);
  };

  const resume = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    r.segStart = Date.now();
    r.segments.push({ from: Date.now(), to: null });
    r.last = null; // razdalje med premorom ne štejemo
    r.status = 'running';
    setStatus('running');
    startPedometer();
  };

  const reset = () => {
    r.status = 'idle';
    r.background = false;
    stopBackgroundLocation();
    stopPedometer();
    deactivateKeepAwake();
    disconnectMQTT(user?.id);
    setStatus('idle');
    setRoute([]); setDistance(0); setElapsed(0); setSteps(0); setElevation(0); setSpeed(0);
  };

  // Koraki iz zgodovine telefona (samo iOS). Ce ni na voljo, ostanejo sproti prebrani.
  const readSteps = async () => {
    if (Platform.OS !== 'ios' || r.steps === null || !route.length) return { route, steps };
    try {
      const segments = r.segments.map((x) => ({ from: x.from, to: x.to || Date.now() }));
      const history = await fillSteps(route, segments, async (from, to) => (await Pedometer.getStepCountAsync(new Date(from), new Date(to))).steps);
      return history.steps > 0 ? { route: history.route, steps: Math.max(steps, history.steps) } : { route, steps };
    } catch (e) {
      console.log('Zgodovina korakov ni na voljo:', e.message);
      return { route, steps };
    }
  };

  const finish = async () => {
    const endedAt = new Date();
    const duration = Math.floor((r.accMs + (r.status === 'running' ? Date.now() - r.segStart : 0)) / 1000);
    if (duration < 10) {
      Alert.alert('Prekratka vadba', 'Vadba mora trajati vsaj 10 sekund.', [{ text: 'Nadaljuj', style: 'cancel' }, { text: 'Zavrzi', style: 'destructive', onPress: reset }]);
      return;
    }
    setStatus('finishing');
    const counted = await readSteps();
    const workout = {
      clientId: Crypto.randomUUID(),
      type,
      duration,
      distance: +distance.toFixed(3),
      steps: counted.steps,
      elevationGain: Math.round(elevation),
      calories: estimateCalories({ type, weightKg: user?.weightKg, durationSec: duration, distanceKm: distance }),
      startedAt: r.startedAt?.toISOString(),
      timestamp: endedAt.toISOString(),
      route: counted.route,
    };
    reset();
    navigation.navigate('WorkoutSummary', { workout });
  };

  const confirmFinish = () => {
    if (Platform.OS === 'web') { finish(); return; }
    Alert.alert('Končaj vadbo?', 'Vadba bo shranjena in prikazana v spletni aplikaciji.', [
      { text: 'Prekliči', style: 'cancel' },
      { text: 'Zavrzi', style: 'destructive', onPress: reset },
      { text: 'Končaj', onPress: finish },
    ]);
  };

  // ------------------------------------------------------------ prikaz
  const t = typeOf(type);
  const pace = distance > 0.02 ? elapsed / 60 / distance : null;
  const kcal = estimateCalories({ type, weightKg: user?.weightKg, durationSec: elapsed, distanceKm: distance });
  const active = status !== 'idle';
  const gpsColor = { good: C.success, weak: C.warning, searching: C.muted, denied: C.danger, error: C.danger }[gps.state];
  const gpsLabel = { good: 'GPS odličen', weak: 'Šibek GPS', searching: 'Iščem GPS …', denied: 'Lokacija zavrnjena', error: 'GPS napaka' }[gps.state];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <RouteMap route={route} current={current} follow height="100%" style={StyleSheet.absoluteFill} color={t.color} />
      <LinearGradient colors={['rgba(11,13,18,0.85)', 'transparent']} style={[styles.topFade, { height: insets.top + 90 }]} pointerEvents="none" />

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <Pressable onPress={() => (active ? Alert.alert('Vadba teče', 'Najprej končaj ali zavrzi vadbo.') : navigation.goBack())} style={styles.roundBtn}>
          <MaterialCommunityIcons name="chevron-down" size={26} color={C.text} />
        </Pressable>
        <View style={styles.gpsPill}>
          <View style={[styles.gpsDot, { backgroundColor: gpsColor }]} />
          <Text style={{ color: C.text, fontWeight: '600', fontSize: 13 }}>{gpsLabel}</Text>
        </View>
        <View style={{ width: 44 }} />
      </SafeAreaView>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + S.lg }]}>
        {!active && (
          <View style={styles.types}>
            {Object.entries(WORKOUT_TYPES).map(([k, v]) => (
              <Pressable key={k} onPress={() => { Haptics.selectionAsync().catch(() => {}); setType(k); }} style={[styles.typeChip, type === k && { borderColor: v.color, backgroundColor: `${v.color}22` }]}>
                <MaterialCommunityIcons name={v.icon} size={22} color={type === k ? v.color : C.muted} />
                <Text style={{ color: type === k ? C.text : C.muted, fontWeight: '600', fontSize: 12, marginTop: 4 }}>{v.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={{ alignItems: 'center', marginBottom: S.lg }}>
          <Text style={[T.num, { fontSize: 72, lineHeight: 78 }]}>{fmtKm(distance)}</Text>
          <Text style={[T.tiny, { marginTop: -2 }]}>Kilometri</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}><Text style={styles.statVal}>{fmtClock(elapsed)}</Text><Text style={T.small}>Čas</Text></View>
          <View style={[styles.stat, styles.statMid]}>
            {type === 'cycle'
              ? <><Text style={styles.statVal}>{fmtNum(speed, 1)}</Text><Text style={T.small}>km/h</Text></>
              : <><Text style={styles.statVal}>{fmtPace(pace)}</Text><Text style={T.small}>Tempo /km</Text></>}
          </View>
          <View style={styles.stat}><Text style={styles.statVal}>{fmtNum(kcal)}</Text><Text style={T.small}>kcal</Text></View>
        </View>
        {active && (
          <View style={[styles.statsRow, { marginTop: S.sm }]}>
            <View style={styles.stat}><Text style={styles.statSmall}>{fmtNum(steps)}</Text><Text style={T.small}>Koraki</Text></View>
            <View style={[styles.stat, styles.statMid]}><Text style={styles.statSmall}>{fmtNum(elevation)} m</Text><Text style={T.small}>Vzpon</Text></View>
            <View style={styles.stat}><Text style={styles.statSmall}>{fmtNum(speed, 1)}</Text><Text style={T.small}>km/h zdaj</Text></View>
          </View>
        )}

        <View style={styles.controls}>
          {status === 'idle' && (
            <Pressable onPress={start} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
              <LinearGradient colors={C.brandGrad} style={styles.bigBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <Text style={styles.bigBtnText}>START</Text>
              </LinearGradient>
            </Pressable>
          )}
          {status === 'running' && (
            <Pressable onPress={pause} style={({ pressed }) => [styles.bigBtn, { backgroundColor: C.surface3, transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
              <MaterialCommunityIcons name="pause" size={44} color={C.text} />
            </Pressable>
          )}
          {status === 'paused' && (
            <View style={{ flexDirection: 'row', gap: 28, alignItems: 'center' }}>
              <Pressable onPress={confirmFinish} style={[styles.midBtn, { backgroundColor: C.surface3 }]}>
                <MaterialCommunityIcons name="stop" size={34} color={C.danger} />
              </Pressable>
              <Pressable onPress={resume}>
                <LinearGradient colors={C.brandGrad} style={styles.midBtn}>
                  <MaterialCommunityIcons name="play" size={36} color="#fff" />
                </LinearGradient>
              </Pressable>
            </View>
          )}
        </View>
        {status === 'finishing' && <Text style={[T.small, { textAlign: 'center' }]}>Zaključujem vadbo …</Text>}
        {status === 'paused' && <Text style={[T.small, { textAlign: 'center', marginTop: 10 }]}>Premor · tapni ■ za konec</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topFade: { position: 'absolute', top: 0, left: 0, right: 0 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingTop: S.sm },
  roundBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(26,31,41,0.9)', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  gpsPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(26,31,41,0.9)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, marginTop: 8 },
  gpsDot: { width: 8, height: 8, borderRadius: 4 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, paddingTop: S.xl, paddingHorizontal: S.xl, borderTopWidth: 1, borderColor: C.border },
  types: { flexDirection: 'row', gap: 8, marginBottom: S.xl },
  typeChip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  statsRow: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  statMid: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.border },
  statVal: { ...T.num, fontSize: 28 },
  statSmall: { ...T.num, fontSize: 18 },
  controls: { alignItems: 'center', marginTop: S.xxl },
  bigBtn: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontWeight: '900', fontSize: 20, letterSpacing: 1 },
  midBtn: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
});
