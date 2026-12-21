import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, Card, SectionTitle } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useFocusFetch } from '../../lib/hooks';
import { api } from '../../lib/api';
import { fmtDurationLong, fmtKm, fmtNum } from '../../lib/format';
import { flushQueue, pendingCount } from '../../services/workoutSync';
import { API_BASE_URL } from '../../config';
import { C, R, S, T } from '../../theme';

const FIELDS = {
  dailySteps: { label: 'Dnevni koraki', unit: 'korakov', step: 500, icon: 'shoe-print', color: C.steps, goal: true },
  dailyCalories: { label: 'Dnevne kalorije', unit: 'kcal', step: 50, icon: 'fire', color: C.calories, goal: true },
  weeklyKm: { label: 'Tedenska razdalja', unit: 'km', step: 1, icon: 'map-marker-distance', color: C.distance, goal: true },
  weightKg: { label: 'Teža', unit: 'kg', step: 0.5, icon: 'scale-bathroom', color: C.time },
  heightCm: { label: 'Višina', unit: 'cm', step: 1, icon: 'human-male-height', color: C.elev },
};

function Row({ icon, color = C.text2, label, value, onPress, danger, last }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { opacity: 0.6 }]}>
      <View style={[styles.rowIcon, { backgroundColor: `${danger ? C.danger : color}1f` }]}>
        <MaterialCommunityIcons name={icon} size={18} color={danger ? C.danger : color} />
      </View>
      <Text style={[styles.rowLabel, danger && { color: C.danger }]}>{label}</Text>
      {value !== undefined && <Text style={styles.rowValue}>{value}</Text>}
      {onPress && <MaterialCommunityIcons name="chevron-right" size={20} color={C.muted} />}
    </Pressable>
  );
}

export default function ProfileScreen({ navigation }) {
  const { user, setUser, signOut, refreshUser } = useAuth();
  const stats = useFocusFetch(`/api/workouts/stats?days=30&tz=${new Date().getTimezoneOffset()}`);
  const [edit, setEdit] = useState(null); // ključ polja
  const [value, setValue] = useState('');
  const [queue, setQueue] = useState(0);

  useEffect(() => { pendingCount().then(setQueue); refreshUser().catch(() => {}); }, [refreshUser]);

  const current = (k) => (FIELDS[k].goal ? user?.goals?.[k] : user?.[k]);
  const open = (k) => { setEdit(k); setValue(String(current(k) ?? '')); };

  const save = useCallback(async () => {
    const v = Number(String(value).replace(',', '.'));
    if (!Number.isFinite(v) || v <= 0) { Alert.alert('Napaka', 'Vnesi veljavno število.'); return; }
    const body = FIELDS[edit].goal ? { goals: { [edit]: v } } : { [edit]: v };
    try {
      setUser(await api.patch('/api/users/me', body));
      setEdit(null);
    } catch (e) {
      Alert.alert('Napaka', e.message);
    }
  }, [edit, value, setUser]);

  const removeFace = () => Alert.alert('Odstrani Face ID?', 'Brez Face ID prijava v spletno aplikacijo ne bo mogoča.', [
    { text: 'Prekliči', style: 'cancel' },
    { text: 'Odstrani', style: 'destructive', onPress: async () => { await api.del('/api/face'); refreshUser(); } },
  ]);

  const logout = () => {
    if (Platform.OS === 'web') { signOut(); return; }
    Alert.alert('Odjava', 'Se res želiš odjaviti?', [{ text: 'Prekliči', style: 'cancel' }, { text: 'Odjava', style: 'destructive', onPress: signOut }]);
  };

  const s = stats.data;
  const f = edit && FIELDS[edit];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: S.xl, paddingBottom: 130 }}>
        <View style={{ alignItems: 'center', marginTop: S.md }}>
          <View style={styles.avatar}><Text style={{ color: C.text, fontSize: 34, fontWeight: '800' }}>{(user?.name || '?')[0].toUpperCase()}</Text></View>
          <Text style={[T.h1, { marginTop: 12 }]}>{user?.name}</Text>
          <Text style={T.small}>{user?.email}</Text>
        </View>

        <View style={styles.totals}>
          <View style={styles.total}><Text style={[T.num, { fontSize: 22 }]}>{s?.totals.count ?? '–'}</Text><Text style={T.small}>vadb</Text></View>
          <View style={[styles.total, styles.totalMid]}><Text style={[T.num, { fontSize: 22 }]}>{s ? fmtKm(s.totals.distance) : '–'}</Text><Text style={T.small}>km skupaj</Text></View>
          <View style={styles.total}><Text style={[T.num, { fontSize: 22 }]}>{s ? fmtDurationLong(s.totals.duration).replace(' min', 'm').replace(' h ', 'h ') : '–'}</Text><Text style={T.small}>aktivno</Text></View>
        </View>

        <SectionTitle title="Face ID" />
        <Card style={{ padding: 0 }}>
          <View style={styles.faceHead}>
            <MaterialCommunityIcons name="face-recognition" size={30} color={user?.faceEnrolled ? C.success : C.muted} />
            <View style={{ flex: 1 }}>
              <Text style={T.h3}>{user?.faceEnrolled ? 'Face ID je aktiven' : 'Face ID ni nastavljen'}</Text>
              <Text style={T.small}>{user?.faceEnrolled ? `Nastavljen ${new Date(user.faceEnrolledAt).toLocaleDateString('sl-SI')}` : 'Potreben za prijavo v spletno aplikacijo'}</Text>
            </View>
          </View>
          <Row icon={user?.faceEnrolled ? 'refresh' : 'plus'} color={C.brand2} label={user?.faceEnrolled ? 'Ponovno nastavi' : 'Nastavi Face ID'} onPress={() => navigation.navigate('FaceIntro')} last={!user?.faceEnrolled} />
          {user?.faceEnrolled && <Row icon="delete-outline" danger label="Odstrani Face ID" onPress={removeFace} last />}
        </Card>

        <SectionTitle title="Cilji" />
        <Card style={{ paddingVertical: 0 }}>
          {['dailySteps', 'dailyCalories', 'weeklyKm'].map((k, i) => (
            <Row key={k} icon={FIELDS[k].icon} color={FIELDS[k].color} label={FIELDS[k].label} value={`${fmtNum(current(k))} ${FIELDS[k].unit}`} onPress={() => open(k)} last={i === 2} />
          ))}
        </Card>

        <SectionTitle title="Telo" />
        <Card style={{ paddingVertical: 0 }}>
          {['weightKg', 'heightCm'].map((k, i) => (
            <Row key={k} icon={FIELDS[k].icon} color={FIELDS[k].color} label={FIELDS[k].label} value={`${fmtNum(current(k), k === 'weightKg' ? 1 : 0)} ${FIELDS[k].unit}`} onPress={() => open(k)} last={i === 1} />
          ))}
        </Card>

        <SectionTitle title="Aplikacija" />
        <Card style={{ paddingVertical: 0 }}>
          <Row icon="server-network" label="Strežnik" value={API_BASE_URL.replace('http://', '')} />
          <Row icon="cloud-sync-outline" label="Neposlane vadbe" value={String(queue)} onPress={queue ? async () => { await flushQueue(); setQueue(await pendingCount()); } : undefined} />
          <Row icon="logout" danger label="Odjava" onPress={logout} last />
        </Card>
      </ScrollView>

      <Modal visible={Boolean(edit)} transparent animationType="fade" onRequestClose={() => setEdit(null)}>
        <Pressable style={styles.backdrop} onPress={() => setEdit(null)}>
          <Pressable style={styles.modal} onPress={() => {}}>
            {f && (
              <>
                <Text style={T.h2}>{f.label}</Text>
                <View style={styles.stepper}>
                  <Pressable onPress={() => setValue((v) => String(Math.max(f.step, +(Number(v) - f.step).toFixed(1))))} style={styles.stepBtn}><MaterialCommunityIcons name="minus" size={24} color={C.text} /></Pressable>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <TextInput value={value} onChangeText={setValue} keyboardType="decimal-pad" style={styles.stepInput} selectTextOnFocus />
                    <Text style={T.small}>{f.unit}</Text>
                  </View>
                  <Pressable onPress={() => setValue((v) => String(+(Number(v) + f.step).toFixed(1)))} style={styles.stepBtn}><MaterialCommunityIcons name="plus" size={24} color={C.text} /></Pressable>
                </View>
                <Button title="Shrani" onPress={save} />
                <Button title="Prekliči" variant="ghost" style={{ marginTop: 10 }} onPress={() => setEdit(null)} />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: C.surface2, borderWidth: 2, borderColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  totals: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, paddingVertical: S.lg, marginTop: S.xl },
  total: { flex: 1, alignItems: 'center' },
  totalMid: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.border },
  faceHead: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: S.lg, borderBottomWidth: 1, borderColor: C.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: S.lg },
  rowBorder: { borderBottomWidth: 1, borderColor: C.border },
  rowIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, color: C.text, fontSize: 15, fontWeight: '500' },
  rowValue: { color: C.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modal: { backgroundColor: C.surface, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: S.xxl, paddingBottom: 40 },
  stepper: { flexDirection: 'row', alignItems: 'center', marginVertical: S.xxl },
  stepBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.surface3, alignItems: 'center', justifyContent: 'center' },
  stepInput: { color: C.text, fontSize: 44, fontWeight: '800', textAlign: 'center', minWidth: 140, fontVariant: ['tabular-nums'], outlineStyle: 'none' },
});
