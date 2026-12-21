// Plavajoča pasica: "V brskalniku čaka prijava – potrdi z obrazom"
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C, R } from '../theme';

export default function TwoFABanner({ pending, onPress }) {
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(-160)).current;
  const lastToken = useRef(null);

  useEffect(() => {
    Animated.spring(y, { toValue: pending ? 0 : -160, useNativeDriver: true, friction: 8 }).start();
    if (pending && pending.sessionToken !== lastToken.current) {
      lastToken.current = pending.sessionToken;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  }, [pending, y]);

  return (
    <Animated.View pointerEvents={pending ? 'auto' : 'none'} style={[styles.wrap, { top: insets.top + 6, transform: [{ translateY: y }] }]}>
      <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
        <LinearGradient colors={C.brandGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
          <View style={styles.icon}><MaterialCommunityIcons name="face-recognition" size={24} color={C.brand} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Potrdi prijavo</Text>
            <Text style={styles.sub} numberOfLines={1}>{pending?.device || 'Spletni brskalnik'} čaka na Face ID</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={26} color="#fff" />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 100, elevation: 20, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: R.lg },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontWeight: '800', fontSize: 16 },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginTop: 1 },
});
