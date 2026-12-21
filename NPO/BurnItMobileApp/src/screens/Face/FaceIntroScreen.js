// Uvod v nastavitev Face ID (po registraciji ali iz profila)
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { C, R, S, T } from '../../theme';

const POINTS = [
  { icon: 'shield-lock-outline', title: 'Varna prijava na spletu', text: 'Vsako prijavo v spletno aplikacijo potrdiš s pogledom v telefon.' },
  { icon: 'head-sync-outline', title: 'Zaščita pred fotografijo', text: 'Pri potrditvi rahlo obrneš glavo – tako fotografija ne zadošča.' },
  { icon: 'database-lock-outline', title: 'Brez shranjevanja slik', text: 'Shranimo le matematični opis obraza (vektor), nikoli same fotografije.' },
];

export default function FaceIntroScreen({ navigation, route }) {
  const { finishFaceSetup } = useAuth();
  const fromOnboarding = route.params?.onboarding;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: S.xxl, paddingBottom: 40 }}>
        <View style={styles.iconWrap}>
          <LinearGradient colors={C.brandGrad} style={styles.icon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <MaterialCommunityIcons name="face-recognition" size={58} color="#fff" />
          </LinearGradient>
        </View>
        <Text style={[T.h1, { textAlign: 'center' }]}>Nastavi Face ID</Text>
        <Text style={[T.body, { textAlign: 'center', marginTop: 8, marginBottom: 28 }]}>
          Zajeli bomo 5 posnetkov tvojega obraza iz različnih kotov. Traja manj kot minuto.
        </Text>

        {POINTS.map((p) => (
          <View key={p.icon} style={styles.point}>
            <View style={styles.pointIcon}><MaterialCommunityIcons name={p.icon} size={22} color={C.brand2} /></View>
            <View style={{ flex: 1 }}>
              <Text style={T.h3}>{p.title}</Text>
              <Text style={[T.small, { marginTop: 3, lineHeight: 18 }]}>{p.text}</Text>
            </View>
          </View>
        ))}

        <View style={styles.tips}>
          <Text style={[T.tiny, { marginBottom: 8 }]}>Nasveti</Text>
          <Text style={T.small}>• Bodi v dobro osvetljenem prostoru{'\n'}• Odstrani sončna očala in kapo{'\n'}• Telefon drži v višini oči</Text>
        </View>

        <Button title="Začni" icon="camera-outline" onPress={() => navigation.replace('FaceEnroll', { onboarding: fromOnboarding })} />
        {fromOnboarding && (
          <Button title="Kasneje" variant="ghost" style={{ marginTop: 12 }} onPress={() => {
            finishFaceSetup();
            if (navigation.canGoBack()) navigation.goBack();
            else navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
          }} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', marginTop: 12, marginBottom: 24 },
  icon: { width: 112, height: 112, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  point: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, padding: S.lg, marginBottom: 10 },
  pointIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  tips: { padding: S.lg, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, borderStyle: 'dashed', marginVertical: 18 },
});
