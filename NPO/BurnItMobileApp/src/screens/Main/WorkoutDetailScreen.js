import React, { useCallback, useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import RouteMap from '../../components/RouteMap';
import StatGrid from '../../components/StatGrid';
import Splits from '../../components/Splits';
import { SectionTitle, TypeIcon } from '../../components/ui';
import { useFocusFetch } from '../../lib/hooks';
import { api } from '../../lib/api';
import { computeSplits } from '../../lib/route';
import { capitalize, fmtClock, fmtDateLong, fmtKm, fmtNum, fmtPace, fmtTime, paceOf, speedOf } from '../../lib/format';
import { C, S, T, typeOf } from '../../theme';

export default function WorkoutDetailScreen({ navigation, route }) {
  const { data: w, error } = useFocusFetch(`/api/workouts/${route.params.id}`);
  const splits = useMemo(() => (w ? computeSplits(w.route, w.duration) : []), [w]);

  const remove = useCallback(() => {
    Alert.alert('Izbriši vadbo?', 'Tega ni mogoče razveljaviti.', [
      { text: 'Prekliči', style: 'cancel' },
      { text: 'Izbriši', style: 'destructive', onPress: async () => {
        try { await api.del(`/api/workouts/${route.params.id}`); navigation.goBack(); } catch (e) { Alert.alert('Napaka', e.message); }
      } },
    ]);
  }, [navigation, route.params.id]);

  const t = typeOf(w?.type);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.round}><MaterialCommunityIcons name="arrow-left" size={22} color={C.text} /></Pressable>
        <Text style={T.h3}>{t.label}</Text>
        <Pressable onPress={remove} style={styles.round}><MaterialCommunityIcons name="trash-can-outline" size={20} color={C.danger} /></Pressable>
      </View>
      {error && <Text style={{ color: C.danger, padding: S.xl }}>{error.message}</Text>}
      {w && (
        <ScrollView contentContainerStyle={{ padding: S.xl, paddingTop: S.sm, paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: S.lg }}>
            <TypeIcon type={w.type} size={52} />
            <View>
              <Text style={T.h2}>{capitalize(fmtDateLong(w.timestamp))}</Text>
              <Text style={T.small}>{w.startedAt ? `${fmtTime(w.startedAt)} – ` : ''}{fmtTime(w.timestamp)}</Text>
            </View>
          </View>
          <RouteMap route={w.route} height={260} color={t.color} />
          <View style={{ height: S.md }} />
          <StatGrid items={[
            { label: 'Razdalja', value: fmtKm(w.distance), unit: 'km', icon: 'map-marker-distance', color: C.distance },
            { label: 'Čas', value: fmtClock(w.duration), icon: 'timer-outline', color: C.time },
            w.type === 'cycle'
              ? { label: 'Povp. hitrost', value: fmtNum(speedOf(w), 1), unit: 'km/h', icon: 'speedometer', color: C.brand2 }
              : { label: 'Povp. tempo', value: fmtPace(paceOf(w)), unit: '/km', icon: 'speedometer', color: C.brand2 },
            { label: 'Kalorije', value: fmtNum(w.calories), unit: 'kcal', icon: 'fire', color: C.calories },
            { label: 'Koraki', value: fmtNum(w.steps), icon: 'shoe-print', color: C.steps },
            { label: 'Vzpon', value: fmtNum(w.elevationGain), unit: 'm', icon: 'image-filter-hdr', color: C.elev },
          ]} />
          {w.type !== 'cycle' && (
            <>
              <SectionTitle title="Odseki po kilometrih" />
              <Splits splits={splits} color={t.color} />
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingVertical: S.sm },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
});
