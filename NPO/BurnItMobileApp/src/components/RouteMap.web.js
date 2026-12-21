// Spletna različica (react-native-maps ne deluje na spletu) – stiliziran prikaz poti
import React from 'react';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MiniRoute from './MiniRoute';
import { C, R } from '../theme';

export default function RouteMap({ route = [], height = 220, color = C.brand, style }) {
  return (
    <View
      style={[{ height, borderRadius: R.lg, overflow: 'hidden', backgroundColor: '#131822', alignItems: 'center', justifyContent: 'center' }, style]}
      onLayout={() => {}}
    >
      {route.length > 1 ? (
        <MiniRoute route={route} width={340} height={height} color={color} strokeWidth={4} background="#131822" radius={0} />
      ) : (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <MaterialCommunityIcons name="map-marker-radius-outline" size={36} color={C.muted} />
          <Text style={{ color: C.muted }}>Čakam na GPS signal …</Text>
        </View>
      )}
    </View>
  );
}
