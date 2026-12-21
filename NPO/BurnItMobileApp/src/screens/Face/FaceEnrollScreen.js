// Vpis Face ID: 5 posnetkov iz različnih kotov → ORV izračuna vektorje → shranjeni na backendu
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import FaceCamera from '../../components/FaceCamera';
import { Banner, Button } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { C, S, T } from '../../theme';

const STEPS = [
  { key: 'front', title: 'Poglej naravnost', hint: 'Postavi obraz v krog in glej v kamero.', icon: 'emoticon-neutral-outline' },
  { key: 'left', title: 'Obrni glavo levo', hint: 'Počasi obrni glavo na eno stran.', icon: 'arrow-left-bold-circle-outline' },
  { key: 'right', title: 'Obrni glavo desno', hint: 'Zdaj obrni glavo na drugo stran.', icon: 'arrow-right-bold-circle-outline' },
  { key: 'up', title: 'Rahlo dvigni brado', hint: 'Malce dvigni glavo, pogled ostane v kameri.', icon: 'arrow-up-bold-circle-outline' },
  { key: 'front2', title: 'Še enkrat naravnost', hint: 'Zadnji posnetek – glej naravnost.', icon: 'emoticon-happy-outline' },
];

export default function FaceEnrollScreen({ navigation, route }) {
  const { refreshUser, finishFaceSetup } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null); // { ok, message }

  // Sprotno preverjanje vsakega posnetka (kakovost + položaj glave)
  const validate = useCallback(async (uri, step, index, accepted) => {
    let a;
    try {
      a = await api.upload('/api/face/analyze', [uri]);
    } catch (e) {
      if (e.data && e.data.code) a = e.data;
      else return { ok: false, message: e.message };
    }
    if (!a.ok) return { ok: false, message: a.message || 'Obraza ni bilo mogoče zaznati.' };
    const yaw = a.yaw || 0;
    if ((step.key === 'front' || step.key === 'front2') && Math.abs(yaw) > 0.25) return { ok: false, message: 'Glej bolj naravnost v kamero.' };
    if (step.key === 'left' || step.key === 'right') {
      if (Math.abs(yaw) < 0.18) return { ok: false, message: 'Obrni glavo malo bolj vstran.' };
      const prevTurn = accepted.find((x) => x.step === 'left');
      if (step.key === 'right' && prevTurn && Math.sign(prevTurn.yaw) === Math.sign(yaw)) {
        return { ok: false, message: 'Obrni glavo na drugo stran kot prej.' };
      }
    }
    return { ok: true, yaw, step: step.key };
  }, []);

  const submit = useCallback(async (uris) => {
    setSaving(true);
    try {
      const res = await api.upload('/api/face/enroll', uris);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await refreshUser().catch(() => {});
      setResult({ ok: true, message: `Shranjenih ${res.samples} vzorcev obraza.` });
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setResult({ ok: false, message: e.message });
    } finally {
      setSaving(false);
    }
  }, [refreshUser]);

  // Vedno zapri postopek: končaj uvajanje (če teče) in se vrni na domači zaslon
  const close = () => {
    finishFaceSetup();
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
  };

  if (result?.ok) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <View style={styles.successIcon}><MaterialCommunityIcons name="check-bold" size={56} color={C.bg} /></View>
          <Text style={[T.h1, { marginTop: 24, textAlign: 'center' }]}>Face ID je nastavljen</Text>
          <Text style={[T.body, { textAlign: 'center', marginTop: 8 }]}>{result.message} Od zdaj prijave v spletno aplikacijo potrjuješ z obrazom.</Text>
        </View>
        <View style={{ padding: S.xxl }}><Button title="Končaj" onPress={close} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={close} hitSlop={12} style={styles.close}><MaterialCommunityIcons name="close" size={22} color={C.text} /></Pressable>
        <Text style={T.h3}>Nastavitev Face ID</Text>
        <View style={{ width: 40 }} />
      </View>
      {result && !result.ok && (
        <View style={{ paddingHorizontal: S.xxl }}>
          <Banner tone="error" icon="alert-circle-outline" text={result.message} />
          <Button title="Začni znova" icon="refresh" onPress={() => { setResult(null); setAttempt((a) => a + 1); }} />
        </View>
      )}
      {!result && (
        <FaceCamera key={attempt} steps={STEPS} validate={validate} onComplete={submit} busy={saving} busyText="Shranjujem Face ID …" />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingVertical: S.sm },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: S.xxl },
  successIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center' },
});
