// Potrditev spletne prijave z obrazom (2FA). Dva posnetka: naravnost + obrnjena glava.
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import FaceCamera from '../../components/FaceCamera';
import { Banner, Button } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtTime } from '../../lib/format';
import { C, R, S, T } from '../../theme';

const STEPS = [
  { key: 'front', title: 'Poglej v kamero', hint: 'Obraz postavi v krog.', icon: 'emoticon-neutral-outline' },
  { key: 'turn', title: 'Obrni glavo vstran', hint: 'Levo ali desno – tako preverimo, da nisi fotografija.', icon: 'head-sync-outline' },
];

export default function FaceVerifyScreen({ navigation, route }) {
  const { sessionToken, device, createdAt, expiresAt } = route.params || {};
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [left, setLeft] = useState(() => Math.max(0, Math.round((new Date(expiresAt) - Date.now()) / 1000)));

  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.round((new Date(expiresAt) - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  const submit = useCallback(async (uris) => {
    setBusy(true);
    try {
      await api.upload('/api/face/verify', uris, { sessionToken });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setResult({ ok: true });
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      const d = e.data || {};
      setResult({ ok: false, message: e.message, attemptsLeft: d.attemptsLeft, final: d.status === 'rejected' || e.status === 410 || e.status === 404 });
    } finally {
      setBusy(false);
    }
  }, [sessionToken]);

  const reject = async () => {
    try { await api.post('/api/2fa/reject', { sessionToken }); } catch { /* ignore */ }
    navigation.goBack();
  };

  if (result?.ok) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <View style={[styles.bigIcon, { backgroundColor: C.success }]}><MaterialCommunityIcons name="check-bold" size={56} color={C.bg} /></View>
          <Text style={[T.h1, { marginTop: 24 }]}>Prijava potrjena</Text>
          <Text style={[T.body, { textAlign: 'center', marginTop: 8 }]}>Brskalnik se bo zdaj samodejno prijavil.</Text>
        </View>
        <View style={{ padding: S.xxl }}><Button title="Končano" onPress={() => navigation.goBack()} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.close}><MaterialCommunityIcons name="close" size={22} color={C.text} /></Pressable>
        <Text style={T.h3}>Potrdi prijavo</Text>
        <View style={styles.timer}><Text style={{ color: left < 30 ? C.danger : C.text2, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text></View>
      </View>

      <View style={styles.device}>
        <MaterialCommunityIcons name="monitor-cellphone" size={22} color={C.brand2} />
        <View style={{ flex: 1 }}>
          <Text style={T.h3}>{device || 'Spletni brskalnik'}</Text>
          <Text style={T.small}>Zahteva za prijavo{createdAt ? ` ob ${fmtTime(createdAt)}` : ''}</Text>
        </View>
      </View>

      {result && !result.ok ? (
        <View style={{ padding: S.xxl, flex: 1 }}>
          <Banner tone="error" icon="alert-circle-outline" text={`${result.message}${result.attemptsLeft !== undefined && !result.final ? ` (še ${result.attemptsLeft} poskusov)` : ''}`} />
          {!result.final && <Button title="Poskusi znova" icon="refresh" onPress={() => { setResult(null); setAttempt((a) => a + 1); }} />}
          <Button title="Zapri" variant="ghost" style={{ marginTop: 12 }} onPress={() => navigation.goBack()} />
        </View>
      ) : left === 0 ? (
        <View style={{ padding: S.xxl }}>
          <Banner tone="error" icon="timer-off-outline" text="Čas za potrditev je potekel. V brskalniku se prijavi znova." />
          <Button title="Zapri" variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      ) : (
        <>
          <FaceCamera key={attempt} steps={STEPS} onComplete={submit} busy={busy} busyText="Preverjam obraz …" />
          <Pressable onPress={reject} style={styles.reject}>
            <MaterialCommunityIcons name="shield-alert-outline" size={18} color={C.danger} />
            <Text style={{ color: C.danger, fontWeight: '600' }}>To nisem jaz – zavrni prijavo</Text>
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingVertical: S.sm },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  timer: { minWidth: 40, paddingHorizontal: 10, height: 32, borderRadius: 16, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  device: { flexDirection: 'row', gap: 12, alignItems: 'center', marginHorizontal: S.xxl, marginTop: S.sm, padding: S.md, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: S.xxl },
  bigIcon: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  reject: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: S.lg, marginBottom: S.sm },
});
