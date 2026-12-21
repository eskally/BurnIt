import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { C } from '../theme';

export default function Logo({ size = 40 }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <LinearGradient colors={C.brandGrad} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialCommunityIcons name="fire" size={size * 0.6} color="#fff" />
      </LinearGradient>
      <Text style={{ color: C.text, fontSize: size * 0.62, fontWeight: '900', letterSpacing: 0.5 }}>BURN<Text style={{ color: C.brand }}>IT</Text></Text>
    </View>
  );
}
