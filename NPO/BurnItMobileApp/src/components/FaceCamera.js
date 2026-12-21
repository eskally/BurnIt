// Kamera za Face ID: okrogel izrez, obroč napredka, odštevanje in samodejni zajem.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Button } from './ui';
import { C, T } from '../theme';

const COUNTDOWN = 3;

async function shrink(uri) {
  try {
    const out = await manipulateAsync(uri, [{ resize: { width: 720 } }], { compress: 0.8, format: SaveFormat.JPEG });
    return out.uri;
  } catch {
    return uri;
  }
}

/**
 * steps: [{ key, title, hint, icon }]
 * validate(uri, step, index, accepted): async → { ok, message }   (neobvezno)
 * onComplete(uris): klic, ko so zajeti vsi koraki
 * Za ponovni začetek komponento ponovno ustvari s spremembo `key`.
 */
export default function FaceCamera({ steps, validate, onComplete, busy, busyText = 'Preverjam …' }) {
  const [permission, requestPermission] = useCameraPermissions();
  const { width } = useWindowDimensions();
  const camRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(COUNTDOWN);
  const [phase, setPhase] = useState('countdown'); // countdown | capturing | checking | error | done
  const [error, setError] = useState(null);
  const accepted = useRef([]);
  const scan = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  const size = Math.min(width - 64, 300);
  const ring = size + 28;

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(scan, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(scan, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [scan]);

  const capture = useCallback(async () => {
    if (!camRef.current) return;
    setPhase('capturing');
    try {
      const photo = await camRef.current.takePictureAsync({ quality: 0.7, skipProcessing: false, shutterSound: false });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const uri = await shrink(photo.uri);
      setPhase('checking');
      const step = steps[index];
      const res = validate ? await validate(uri, step, index, accepted.current) : { ok: true };
      if (!res.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        setError(res.message || 'Poskusi znova.');
        setPhase('error');
        return;
      }
      accepted.current = [...accepted.current, { uri, ...res }];
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]).start();
      if (index + 1 >= steps.length) {
        setPhase('done');
        onComplete(accepted.current.map((a) => a.uri), accepted.current);
      } else {
        setIndex(index + 1);
        setCount(COUNTDOWN);
        setPhase('countdown');
      }
    } catch (e) {
      setError(e.message || 'Zajem slike ni uspel.');
      setPhase('error');
    }
  }, [index, steps, validate, onComplete, pulse]);

  // Odštevanje pred vsakim zajemom
  useEffect(() => {
    if (!ready || phase !== 'countdown') return undefined;
    if (count <= 0) { capture(); return undefined; }
    const t = setTimeout(() => {
      setCount((c) => c - 1);
      if (count > 1) Haptics.selectionAsync().catch(() => {});
    }, 900);
    return () => clearTimeout(t);
  }, [ready, phase, count, capture]);

  const retry = () => { setError(null); setCount(COUNTDOWN); setPhase('countdown'); };

  if (!permission) return <View style={{ flex: 1 }} />;
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <MaterialCommunityIcons name="camera-off-outline" size={48} color={C.muted} />
        <Text style={[T.h2, { marginTop: 16, textAlign: 'center' }]}>Potrebujemo dostop do kamere</Text>
        <Text style={[T.body, { textAlign: 'center', marginTop: 8, marginBottom: 24 }]}>Kamera se uporablja samo za Face ID. Slike se ne shranjujejo – shranimo le matematični opis obraza.</Text>
        <Button title={permission.canAskAgain ? 'Dovoli kamero' : 'Odpri nastavitve'} icon="camera" onPress={permission.canAskAgain ? requestPermission : () => Linking.openSettings()} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const step = steps[Math.min(index, steps.length - 1)];
  const doneCount = accepted.current.length;
  const circ = Math.PI * 2 * (ring / 2 - 4);
  const segment = circ / steps.length;
  const ringColor = phase === 'error' ? C.danger : C.brand;
  const translate = scan.interpolate({ inputRange: [0, 1], outputRange: [-size / 2, size / 2] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <View style={{ width: ring, height: ring, alignItems: 'center', justifyContent: 'center', marginTop: 12 }}>
        <Animated.View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: '#000', transform: [{ scale: pulseScale }] }}>
          <CameraView
            ref={camRef}
            style={StyleSheet.absoluteFill}
            facing="front"
            mirror={Platform.OS === 'web'}
            onCameraReady={() => setReady(true)}
          />
          {(phase === 'countdown' || phase === 'capturing') && (
            <Animated.View pointerEvents="none" style={[styles.beam, { width: size, transform: [{ translateY: translate }] }]} />
          )}
          {(phase === 'checking' || busy) && (
            <View style={[StyleSheet.absoluteFill, styles.overlay]}>
              <MaterialCommunityIcons name="face-recognition" size={56} color="#fff" />
              <Text style={{ color: '#fff', marginTop: 10, fontWeight: '600' }}>{busy ? busyText : 'Preverjam …'}</Text>
            </View>
          )}
          {phase === 'countdown' && ready && count > 0 && !busy && (
            <View pointerEvents="none" style={styles.countBadge}><Text style={styles.countText}>{count}</Text></View>
          )}
        </Animated.View>

        {/* obroč napredka, razdeljen na segmente (en za vsak korak) */}
        <Svg width={ring} height={ring} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <SvgGrad id="g" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FF4D1F" />
              <Stop offset="1" stopColor="#FFB03A" />
            </SvgGrad>
          </Defs>
          {steps.map((s, i) => (
            <Circle
              key={s.key}
              cx={ring / 2}
              cy={ring / 2}
              r={ring / 2 - 4}
              stroke={i < doneCount || phase === 'done' ? 'url(#g)' : i === index ? ringColor : 'rgba(255,255,255,0.12)'}
              strokeOpacity={i === index && i >= doneCount && phase !== 'done' ? 0.55 : 1}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${segment - 10} ${circ}`}
              strokeDashoffset={-segment * i}
              rotation={-90}
              origin={`${ring / 2}, ${ring / 2}`}
            />
          ))}
        </Svg>
      </View>

      <View style={styles.instructions}>
        <View style={styles.stepPill}>
          <Text style={{ color: C.brand2, fontWeight: '700', fontSize: 12 }}>KORAK {Math.min(index + 1, steps.length)} / {steps.length}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
          {step.icon && <MaterialCommunityIcons name={step.icon} size={26} color={C.text} />}
          <Text style={[T.h2, { textAlign: 'center' }]}>{phase === 'done' ? 'Odlično!' : step.title}</Text>
        </View>
        <Text style={[T.body, { textAlign: 'center', marginTop: 6, minHeight: 40 }]}>
          {phase === 'error' ? error : phase === 'done' ? 'Vsi posnetki so zajeti.' : step.hint}
        </Text>
        {phase === 'error' && <Button title="Poskusi znova" icon="refresh" onPress={retry} style={{ alignSelf: 'stretch', marginTop: 12 }} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  beam: { position: 'absolute', left: 0, top: '50%', height: 60, backgroundColor: 'rgba(255,90,31,0.18)', borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(255,138,61,0.45)' },
  overlay: { backgroundColor: 'rgba(11,13,18,0.7)', alignItems: 'center', justifyContent: 'center' },
  countBadge: { position: 'absolute', bottom: 18, alignSelf: 'center', width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(11,13,18,0.75)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  countText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  instructions: { alignItems: 'center', paddingHorizontal: 28, marginTop: 20, alignSelf: 'stretch' },
  stepPill: { backgroundColor: C.brandSoft, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
});
