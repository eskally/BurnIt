import React, { useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card, SectionTitle, Banner } from '../../components/ui';
import ActivityRings from '../../components/ActivityRings';
import WeekBars from '../../components/WeekBars';
import WorkoutRow from '../../components/WorkoutRow';
import { useAuth } from '../../context/AuthContext';
import { useFocusFetch, useTodaySteps } from '../../lib/hooks';
import { capitalize, dni, fmtDateLong, fmtKm, fmtNum, greeting, vadb } from '../../lib/format';
import { flushQueue } from '../../services/workoutSync';
import { C, R, S, T } from '../../theme';

const tz = new Date().getTimezoneOffset();

function Metric({ color, label, value, goal, unit }) {
  return (
    <View style={styles.metric}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View>
        <Text style={[T.num, { fontSize: 22 }]}>{value}<Text style={{ fontSize: 13, color: C.muted, fontWeight: '600' }}> / {goal}{unit ? ` ${unit}` : ''}</Text></Text>
        <Text style={T.small}>{label}</Text>
      </View>
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const stats = useFocusFetch(`/api/workouts/stats?days=7&tz=${tz}`);
  const recent = useFocusFetch('/api/workouts?limit=3');
  const deviceSteps = useTodaySteps();

  useEffect(() => { flushQueue().then((n) => n && stats.refresh()).catch(() => {}); }, []); // eslint-disable-line

  const s = stats.data;
  const goals = user?.goals || { dailySteps: 10000, dailyCalories: 500, weeklyKm: 20 };
  const todaySteps = Math.max(deviceSteps || 0, s?.today.steps || 0);
  const refreshing = stats.refreshing || recent.refreshing;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: S.xl, paddingBottom: 130 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { stats.refresh(); recent.refresh(); }} tintColor={C.brand} />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[T.tiny, { color: C.brand }]}>{capitalize(fmtDateLong(new Date()))}</Text>
            <Text style={[T.h1, { marginTop: 4 }]}>{greeting()}, {user?.name?.split(' ')[0] || 'športnik'}</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Profile')} style={styles.avatar}>
            <Text style={{ color: C.text, fontWeight: '800', fontSize: 16 }}>{(user?.name || '?')[0].toUpperCase()}</Text>
          </Pressable>
        </View>

        {stats.error && <Banner tone="error" icon="wifi-off" text={stats.error.message} />}
        {user && !user.faceEnrolled && (
          <Card onPress={() => navigation.navigate('FaceIntro')} style={[styles.faceCard]}>
            <MaterialCommunityIcons name="face-recognition" size={26} color={C.brand2} />
            <View style={{ flex: 1 }}>
              <Text style={T.h3}>Nastavi Face ID</Text>
              <Text style={T.small}>Potreben je za prijavo v spletno aplikacijo.</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={C.muted} />
          </Card>
        )}

        <Card style={{ marginTop: S.md }}>
          <View style={styles.cardHead}>
            <Text style={T.h3}>Danes</Text>
            <View style={styles.streak}>
              <MaterialCommunityIcons name="fire" size={15} color={C.brand2} />
              <Text style={{ color: C.brand2, fontWeight: '700', fontSize: 12 }}>{dni(s?.streak.current || 0)} zapored</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <ActivityRings
              size={140}
              stroke={14}
              rings={[
                { key: 'cal', color: C.calories, value: (s?.today.calories || 0) / goals.dailyCalories },
                { key: 'steps', color: C.steps, value: todaySteps / goals.dailySteps },
                { key: 'km', color: C.distance, value: (s?.week.distance || 0) / goals.weeklyKm },
              ]}
            />
            <View style={{ flex: 1, gap: 12 }}>
              <Metric color={C.calories} label="Kalorije" value={fmtNum(s?.today.calories)} goal={fmtNum(goals.dailyCalories)} />
              <Metric color={C.steps} label="Koraki" value={fmtNum(todaySteps)} goal={`${Math.round(goals.dailySteps / 1000)}k`} />
              <Metric color={C.distance} label="Ta teden" value={fmtKm(s?.week.distance || 0)} goal={goals.weeklyKm} unit="km" />
            </View>
          </View>
        </Card>

        <Pressable onPress={() => navigation.navigate('Record')} style={({ pressed }) => [{ marginTop: S.md, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
          <LinearGradient colors={C.brandGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
            <View>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>Začni vadbo</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>Tek · Hoja · Pohod · Kolo</Text>
            </View>
            <View style={styles.ctaBtn}><MaterialCommunityIcons name="play" size={30} color={C.brand} /></View>
          </LinearGradient>
        </Pressable>

        <SectionTitle title="Zadnjih 7 dni" />
        <Card>
          <View style={{ flexDirection: 'row', marginBottom: S.lg }}>
            <View style={{ flex: 1 }}>
              <Text style={[T.num, { fontSize: 30 }]}>{fmtKm(s?.period.distance || 0)}<Text style={{ fontSize: 14, color: C.muted }}> km</Text></Text>
              <Text style={T.small}>{vadb(s?.period.count || 0)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[T.num, { fontSize: 20 }]}>{fmtNum(s?.period.calories || 0)}<Text style={{ fontSize: 12, color: C.muted }}> kcal</Text></Text>
              <Text style={T.small}>{Math.round((s?.period.duration || 0) / 60)} min aktivno</Text>
            </View>
          </View>
          {s && <WeekBars days={s.daily} />}
        </Card>

        <SectionTitle title="Zadnje vadbe" action={recent.data?.length ? 'Vse' : null} onAction={() => navigation.navigate('Activity')} />
        <Card style={{ paddingVertical: S.xs }}>
          {recent.data?.length ? recent.data.map((w, i) => (
            <WorkoutRow key={w._id} w={w} last={i === recent.data.length - 1} onPress={() => navigation.navigate('WorkoutDetail', { id: w._id })} />
          )) : (
            <View style={{ alignItems: 'center', paddingVertical: 28 }}>
              <MaterialCommunityIcons name="run-fast" size={36} color={C.muted} />
              <Text style={[T.h3, { marginTop: 10 }]}>Še ni vadb</Text>
              <Text style={[T.small, { marginTop: 4 }]}>Pritisni »Začni vadbo« in pojdi ven!</Text>
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: S.lg },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.borderStrong, alignItems: 'center', justifyContent: 'center' },
  faceCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: 'rgba(255,90,31,0.35)', backgroundColor: 'rgba(255,90,31,0.07)' },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: S.lg },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.brandSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  cta: { borderRadius: R.lg, padding: S.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ctaBtn: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
