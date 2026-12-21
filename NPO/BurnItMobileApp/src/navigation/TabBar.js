// Spodnja navigacija s poudarjenim gumbom za začetek vadbe
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C } from '../theme';

const ICONS = { Home: 'home-variant', Activity: 'chart-timeline-variant', Profile: 'account-circle-outline' };
const LABELS = { Home: 'Domov', Activity: 'Aktivnosti', Profile: 'Profil' };

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const routes = state.routes;
  const items = [routes[0], routes[1], { key: 'record', name: 'Record' }, routes[2]];

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {items.map((route) => {
        if (route.name === 'Record') {
          return (
            <Pressable key="record" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); navigation.navigate('Record'); }} style={styles.recordWrap}>
              <LinearGradient colors={C.brandGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.record}>
                <MaterialCommunityIcons name="play" size={32} color="#fff" />
              </LinearGradient>
            </Pressable>
          );
        }
        const focused = state.routes[state.index].key === route.key;
        return (
          <Pressable
            key={route.key}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              if (!focused) navigation.navigate(route.name);
            }}
            style={styles.tab}
          >
            <MaterialCommunityIcons name={ICONS[route.name]} size={25} color={focused ? C.brand : C.muted} />
            <Text style={[styles.label, { color: focused ? C.text : C.muted }]}>{LABELS[route.name]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(15,18,24,0.97)', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontSize: 11, fontWeight: '600' },
  recordWrap: { flex: 1, alignItems: 'center', marginTop: -30 },
  record: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: C.bg },
});
