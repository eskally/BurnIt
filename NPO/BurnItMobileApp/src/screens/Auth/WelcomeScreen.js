import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui';
import Logo from '../../components/Logo';
import { C, S, T } from '../../theme';

// Dekorativno ozadje: žareč sij in obroči aktivnosti
function Hero() {
  const { width, height } = useWindowDimensions();
  const cx = width * 0.78;
  const cy = height * 0.26;
  const rings = [
    { r: 120, color: C.calories, p: 0.78 },
    { r: 96, color: C.steps, p: 0.62 },
    { r: 72, color: C.distance, p: 0.9 },
  ];
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="glow" cx={cx} cy={cy} r={width * 0.9} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FF5A1F" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#0B0D12" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#glow)" />
      {rings.map(({ r, color, p }) => {
        const circ = 2 * Math.PI * r;
        return (
          <React.Fragment key={r}>
            <Circle cx={cx} cy={cy} r={r} stroke={color} strokeOpacity={0.16} strokeWidth={18} fill="none" />
            <Circle cx={cx} cy={cy} r={r} stroke={color} strokeWidth={18} fill="none" strokeLinecap="round"
              strokeDasharray={`${circ * p} ${circ}`} rotation={-90} origin={`${cx}, ${cy}`} />
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

export default function WelcomeScreen({ navigation }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Hero />
      <SafeAreaView style={{ flex: 1, padding: S.xxl, justifyContent: 'space-between' }}>
        <Logo />
        <View>
          <Text style={styles.title}>VSAK KORAK{'\n'}ŠTEJE.{'\n'}<Text style={{ color: C.brand }}>PRIŽGI GA.</Text></Text>
          <Text style={[T.body, { marginTop: 14, marginBottom: 24, fontSize: 16, lineHeight: 23 }]}>
            Beleži teke, hojo in pohode z GPS-om, spremljaj napredek in dosegaj svoje cilje.
          </Text>
          <View style={styles.features}>
            {[['map-marker-path', 'GPS poti'], ['fire', 'Kalorije'], ['face-recognition', 'Face ID']].map(([icon, label]) => (
              <View key={icon} style={styles.feature}>
                <MaterialCommunityIcons name={icon} size={18} color={C.brand2} />
                <Text style={{ color: C.text2, fontWeight: '600', fontSize: 13 }}>{label}</Text>
              </View>
            ))}
          </View>
          <Button title="Ustvari račun" onPress={() => navigation.navigate('Register')} />
          <Button title="Že imam račun" variant="ghost" style={{ marginTop: 12 }} onPress={() => navigation.navigate('Login')} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 52, lineHeight: 52, fontWeight: '900', letterSpacing: -1 },
  features: { flexDirection: 'row', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: 'rgba(26,31,41,0.85)', borderWidth: 1, borderColor: C.border },
});
