// Zgodovina vadb, združena po mesecih
import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import WorkoutRow from '../../components/WorkoutRow';
import { useFocusFetch } from '../../lib/hooks';
import { capitalize, fmtKm, fmtNum, vadb } from '../../lib/format';
import { C, R, S, T, WORKOUT_TYPES } from '../../theme';

const monthKey = (d) => capitalize(new Intl.DateTimeFormat('sl-SI', { month: 'long', year: 'numeric' }).format(new Date(d)));

export default function ActivityScreen({ navigation }) {
  const { data, loading, refreshing, refresh, error } = useFocusFetch('/api/workouts');
  const [type, setType] = useState('all');

  const list = useMemo(() => (data || []).filter((w) => type === 'all' || w.type === type), [data, type]);
  const sections = useMemo(() => {
    const map = new Map();
    list.forEach((w) => { const k = monthKey(w.timestamp); map.set(k, [...(map.get(k) || []), w]); });
    return [...map.entries()].map(([title, items]) => ({
      title,
      km: items.reduce((a, w) => a + (w.distance || 0), 0),
      data: items,
    }));
  }, [list]);
  const totals = useMemo(() => list.reduce((a, w) => ({ km: a.km + w.distance, h: a.h + w.duration / 3600, kcal: a.kcal + w.calories }), { km: 0, h: 0, kcal: 0 }), [list]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(w) => w._id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: S.xl, paddingBottom: 130 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.brand} />}
        ListHeaderComponent={(
          <View>
            <Text style={[T.h1, { marginTop: S.lg }]}>Aktivnosti</Text>
            <View style={styles.summary}>
              <View style={styles.sumItem}><Text style={[T.num, { fontSize: 24 }]}>{fmtKm(totals.km)}</Text><Text style={T.small}>km</Text></View>
              <View style={[styles.sumItem, styles.sumMid]}><Text style={[T.num, { fontSize: 24 }]}>{fmtNum(totals.h, 1)}</Text><Text style={T.small}>ur</Text></View>
              <View style={styles.sumItem}><Text style={[T.num, { fontSize: 24 }]}>{list.length}</Text><Text style={T.small}>{vadb(list.length).split(' ')[1]}</Text></View>
            </View>
            <View style={styles.chips}>
              {[['all', 'Vse', 'view-grid-outline', C.brand], ...Object.entries(WORKOUT_TYPES).map(([k, v]) => [k, v.label, v.icon, v.color])].map(([k, label, icon, color]) => (
                <Pressable key={k} onPress={() => setType(k)} style={[styles.chip, type === k && { backgroundColor: C.brandSoft, borderColor: 'rgba(255,90,31,0.5)' }]}>
                  <MaterialCommunityIcons name={icon} size={15} color={type === k ? color : C.muted} />
                  <Text style={{ color: type === k ? C.text : C.muted, fontWeight: '600', fontSize: 13 }}>{label}</Text>
                </Pressable>
              ))}
            </View>
            {error && <Text style={{ color: C.danger, marginBottom: S.md }}>{error.message}</Text>}
          </View>
        )}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <Text style={T.h3}>{section.title}</Text>
            <Text style={T.small}>{vadb(section.data.length)} · {fmtKm(section.km)} km</Text>
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <View style={[styles.item, index === 0 && styles.first, index === section.data.length - 1 && styles.last]}>
            <WorkoutRow w={item} last={index === section.data.length - 1} onPress={() => navigation.navigate('WorkoutDetail', { id: item._id })} />
          </View>
        )}
        ListEmptyComponent={!loading && (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={44} color={C.muted} />
            <Text style={[T.h3, { marginTop: 12 }]}>Ni vadb</Text>
            <Text style={[T.small, { marginTop: 4 }]}>Ko zaključiš vadbo, se prikaže tukaj.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, paddingVertical: S.lg, marginTop: S.lg },
  sumItem: { flex: 1, alignItems: 'center' },
  sumMid: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.border },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: S.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 36, borderRadius: 99, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: S.lg, marginBottom: S.sm },
  item: { backgroundColor: C.surface, paddingHorizontal: S.lg, borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.border },
  first: { borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg, borderTopWidth: 1, paddingTop: S.xs },
  last: { borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg, borderBottomWidth: 1, paddingBottom: S.xs },
});
