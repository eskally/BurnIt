// Povzetek po končani vadbi – shrani (HTTP + MQTT) ali zavrzi
import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import RouteMap from '../../components/RouteMap';
import StatGrid from '../../components/StatGrid';
import Splits from '../../components/Splits';
import { Banner, Button, SectionTitle } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { computeSplits } from '../../lib/route';
import { fmtClock, fmtKm, fmtNum, fmtPace, paceOf, speedOf } from '../../lib/format';
import { saveWorkout } from '../../services/workoutSync';
import { C, S, T, typeOf } from '../../theme';

export default function WorkoutSummaryScreen({ navigation, route }) {
  const { workout } = route.params;
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const t = typeOf(workout.type);
  const splits = useMemo(() => computeSplits(workout.route, workout.duration), [workout]);

  const save = async () => {
    setSaving(true);
    const res = await saveWorkout(workout, user?.id);
    setSaving(false);
    if (res.saved) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      navigation.popToTop();
      navigation.navigate('Tabs', { screen: 'Activity' });
    } else {
      setError(`Vadba je shranjena na telefonu in bo poslana, ko bo strežnik dosegljiv. (${res.error})`);
    }
  };

  const discard = () => Alert.alert('Zavrzi vadbo?', 'Podatki bodo izgubljeni.', [
    { text: 'Prekliči', style: 'cancel' },
    { text: 'Zavrzi', style: 'destructive', onPress: () => navigation.goBack() },
  ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: S.xl, paddingBottom: 40 }}>
        <View style={{ alignItems: 'center', marginBottom: S.xl }}>
          <View style={[styles.badge, { backgroundColor: `${t.color}22` }]}>
            <MaterialCommunityIcons name="trophy-outline" size={34} color={t.color} />
          </View>
          <Text style={[T.h1, { marginTop: 14 }]}>Odlično opravljeno!</Text>
          <Text style={[T.body, { marginTop: 4 }]}>{t.label} · {fmtKm(workout.distance)} km</Text>
        </View>

        {error && <Banner tone="info" icon="cloud-upload-outline" text={error} />}

        <RouteMap route={workout.route} height={220} color={t.color} interactive={false} />
        <View style={{ height: S.md }} />
        <StatGrid items={[
          { label: 'Razdalja', value: fmtKm(workout.distance), unit: 'km', icon: 'map-marker-distance', color: C.distance },
          { label: 'Čas', value: fmtClock(workout.duration), icon: 'timer-outline', color: C.time },
          workout.type === 'cycle'
            ? { label: 'Povp. hitrost', value: fmtNum(speedOf(workout), 1), unit: 'km/h', icon: 'speedometer', color: C.brand2 }
            : { label: 'Povp. tempo', value: fmtPace(paceOf(workout)), unit: '/km', icon: 'speedometer', color: C.brand2 },
          { label: 'Kalorije', value: fmtNum(workout.calories), unit: 'kcal', icon: 'fire', color: C.calories },
          { label: 'Koraki', value: fmtNum(workout.steps), icon: 'shoe-print', color: C.steps },
          { label: 'Vzpon', value: fmtNum(workout.elevationGain), unit: 'm', icon: 'image-filter-hdr', color: C.elev },
        ]} />

        {workout.type !== 'cycle' && (
          <>
            <SectionTitle title="Odseki" />
            <Splits splits={splits} color={t.color} />
          </>
        )}

        <View style={{ marginTop: S.xxl, gap: 12 }}>
          {error ? (
            <Button title="V redu" onPress={() => { navigation.popToTop(); }} />
          ) : (
            <Button title="Shrani vadbo" icon="content-save-outline" onPress={save} loading={saving} />
          )}
          {!error && <Button title="Zavrzi" variant="danger" onPress={discard} />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  badge: { width: 76, height: 76, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
