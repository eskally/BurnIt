import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TypeIcon } from './ui';
import MiniRoute from './MiniRoute';
import { C, S, T, typeOf } from '../theme';
import { fmtClock, fmtKm, fmtNum, fmtPace, paceOf, relativeDay, speedOf } from '../lib/format';

export default function WorkoutRow({ w, onPress, last }) {
  const t = typeOf(w.type);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.border, pressed && { opacity: 0.7 }]}>
      <TypeIcon type={w.type} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={T.h3}>{w.title || t.label}</Text>
        <Text style={[T.small, { marginTop: 2 }]}>{relativeDay(w.timestamp)}</Text>
        <View style={styles.metrics}>
          <Text style={styles.metric}><Text style={styles.metricVal}>{fmtKm(w.distance)}</Text> km</Text>
          <Text style={styles.metric}><Text style={styles.metricVal}>{fmtClock(w.duration)}</Text></Text>
          <Text style={styles.metric}>
            {w.type === 'cycle'
              ? <><Text style={styles.metricVal}>{fmtNum(speedOf(w), 1)}</Text> km/h</>
              : <><Text style={styles.metricVal}>{fmtPace(paceOf(w))}</Text> /km</>}
          </Text>
        </View>
      </View>
      <MiniRoute route={w.route} color={t.color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: S.md },
  border: { borderBottomWidth: 1, borderBottomColor: C.border },
  metrics: { flexDirection: 'row', gap: 12, marginTop: 6 },
  metric: { color: C.muted, fontSize: 12 },
  metricVal: { color: C.text, fontWeight: '700', fontSize: 14, fontVariant: ['tabular-nums'] },
});
