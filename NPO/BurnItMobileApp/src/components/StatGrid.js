import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { C, R, S, T } from '../theme';

// Mreža statistik 2 × n
export default function StatGrid({ items }) {
  return (
    <View style={styles.grid}>
      {items.map((it) => (
        <View key={it.label} style={styles.cell}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialCommunityIcons name={it.icon} size={15} color={it.color || C.muted} />
            <Text style={T.small}>{it.label}</Text>
          </View>
          <Text style={[T.num, { fontSize: 26, marginTop: 4 }]}>{it.value}<Text style={{ fontSize: 13, color: C.muted }}>{it.unit ? ` ${it.unit}` : ''}</Text></Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  cell: { width: '50%', padding: S.lg, borderColor: C.border, borderBottomWidth: 1, borderRightWidth: 1, marginRight: -1, marginBottom: -1 },
});
