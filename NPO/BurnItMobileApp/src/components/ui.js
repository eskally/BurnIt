// Osnovni gradniki uporabniškega vmesnika
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C, R, S, T, typeOf } from '../theme';

export const tap = (style = Haptics.ImpactFeedbackStyle.Light) => Haptics.impactAsync(style).catch(() => {});

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style, size = 'lg' }) {
  const h = size === 'lg' ? 56 : size === 'md' ? 46 : 38;
  const content = (
    <View style={[styles.btnInner, { height: h }]}>
      {loading ? <ActivityIndicator color={variant === 'primary' ? '#fff' : C.text} /> : (
        <>
          {icon && <MaterialCommunityIcons name={icon} size={size === 'sm' ? 16 : 20} color={variant === 'danger' ? C.danger : '#fff'} />}
          <Text style={[styles.btnText, size === 'sm' && { fontSize: 13 }, variant === 'danger' && { color: C.danger }]}>{title}</Text>
        </>
      )}
    </View>
  );
  return (
    <Pressable
      onPress={() => { tap(); onPress?.(); }}
      disabled={disabled || loading}
      style={({ pressed }) => [{ borderRadius: R.md, overflow: 'hidden', opacity: disabled ? 0.5 : pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={C.brandGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>{content}</LinearGradient>
      ) : (
        <View style={[variant === 'danger' ? styles.btnDanger : styles.btnGhost]}>{content}</View>
      )}
    </Pressable>
  );
}

export function Input({ label, icon, error, secureTextEntry, ...props }) {
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  return (
    <View style={{ marginBottom: S.lg }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.input, focus && { borderColor: 'rgba(255,90,31,0.7)' }, error && { borderColor: C.danger }]}>
        {icon && <MaterialCommunityIcons name={icon} size={20} color={focus ? C.brand : C.muted} style={{ marginRight: 10 }} />}
        <TextInput
          placeholderTextColor="#566074"
          style={styles.inputText}
          autoCapitalize="none"
          secureTextEntry={hidden}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          {...props}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHidden(!hidden)} hitSlop={10}>
            <MaterialCommunityIcons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.muted} />
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Card({ children, style, onPress }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { backgroundColor: C.surface2 }, style]}>{children}</Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, action, onAction }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={T.h3}>{title}</Text>
      {action && <Pressable onPress={onAction} hitSlop={8}><Text style={{ color: C.brand2, fontWeight: '600' }}>{action}</Text></Pressable>}
    </View>
  );
}

export function TypeIcon({ type, size = 44 }) {
  const t = typeOf(type);
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: `${t.color}22`, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialCommunityIcons name={t.icon} size={size * 0.52} color={t.color} />
    </View>
  );
}

export function Stat({ label, value, unit, color = C.text, big }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[T.num, { fontSize: big ? 34 : 24, color }]}>
        {value}{unit ? <Text style={{ fontSize: big ? 15 : 13, color: C.muted, fontWeight: '600' }}> {unit}</Text> : null}
      </Text>
      <Text style={[T.small, { marginTop: 2 }]}>{label}</Text>
    </View>
  );
}

export function Banner({ icon = 'information-outline', text, tone = 'info' }) {
  const tones = {
    info: ['rgba(76,155,255,0.12)', '#A9CDFF'],
    error: ['rgba(255,77,94,0.12)', '#FF9AA4'],
    success: ['rgba(61,220,151,0.12)', '#8EF0C3'],
  };
  const [bg, fg] = tones[tone];
  return (
    <View style={[styles.banner, { backgroundColor: bg }]}>
      <MaterialCommunityIcons name={icon} size={18} color={fg} />
      <Text style={{ color: fg, flex: 1, fontSize: 13.5, lineHeight: 19 }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  btnGhost: { backgroundColor: C.surface2, borderWidth: 1, borderColor: C.borderStrong, borderRadius: R.md },
  btnDanger: { backgroundColor: 'rgba(255,77,94,0.1)', borderWidth: 1, borderColor: 'rgba(255,77,94,0.3)', borderRadius: R.md },
  label: { color: C.text2, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: { flexDirection: 'row', alignItems: 'center', height: 54, borderRadius: R.md, backgroundColor: C.bgElev, borderWidth: 1, borderColor: C.borderStrong, paddingHorizontal: 16 },
  inputText: { flex: 1, color: C.text, fontSize: 16, height: '100%', outlineStyle: 'none' },
  error: { color: C.danger, fontSize: 12, marginTop: 6 },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, padding: S.lg },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.md, marginTop: S.xxl },
  banner: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: R.md, alignItems: 'flex-start', marginBottom: S.lg },
});
