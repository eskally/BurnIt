import React from 'react';
import { Text, View } from 'react-native';
import { C } from '../theme';
import { fmtWeekdayLetter } from '../lib/format';

// Stolpčni prikaz zadnjih 7 dni
export default function WeekBars({ days, valueKey = 'distance', color = C.brand, height = 96 }) {
  const max = Math.max(...days.map((d) => d[valueKey] || 0), 0.0001);
  const todayKey = days[days.length - 1]?.date;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: height + 22 }}>
      {days.map((d) => {
        const v = d[valueKey] || 0;
        const h = v > 0 ? Math.max(6, (v / max) * height) : 6;
        const isToday = d.date === todayKey;
        return (
          <View key={d.date} style={{ alignItems: 'center', flex: 1 }}>
            <View style={{ width: 14, height: h, borderRadius: 7, backgroundColor: v > 0 ? color : C.surface3, opacity: v > 0 ? (isToday ? 1 : 0.85) : 1 }} />
            <Text style={{ color: isToday ? C.text : C.muted, fontSize: 11, marginTop: 6, fontWeight: isToday ? '700' : '500' }}>{fmtWeekdayLetter(d.date).toUpperCase()}</Text>
          </View>
        );
      })}
    </View>
  );
}
