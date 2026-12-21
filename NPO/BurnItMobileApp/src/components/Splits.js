import React from 'react';
import { Text, View } from 'react-native';
import { C, S, T } from '../theme';
import { fmtPace } from '../lib/format';

export default function Splits({ splits, color = C.brand }) {
  if (!splits.length) return <Text style={[T.small, { paddingVertical: S.md }]}>Odseki se prikažejo pri vadbah, daljših od 1 km.</Text>;
  const fastest = Math.min(...splits.map((s) => s.pace));
  const slowest = Math.max(...splits.map((s) => s.pace));
  return (
    <View style={{ gap: 10 }}>
      {splits.map((s) => {
        const w = slowest > 0 ? 0.35 + 0.65 * (1 - (s.pace - fastest) / Math.max(0.01, slowest - fastest)) : 1;
        return (
          <View key={s.km} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: C.muted, width: 26, fontWeight: '600' }}>{s.km}</Text>
            <View style={{ flex: 1, height: 22, borderRadius: 6, backgroundColor: C.surface2, overflow: 'hidden' }}>
              <View style={{ width: `${w * 100}%`, height: '100%', borderRadius: 6, backgroundColor: s.pace === fastest ? C.success : color, opacity: s.pace === fastest ? 1 : 0.75 }} />
            </View>
            <Text style={[T.num, { fontSize: 15, width: 52, textAlign: 'right' }]}>{fmtPace(s.pace)}</Text>
          </View>
        );
      })}
    </View>
  );
}
