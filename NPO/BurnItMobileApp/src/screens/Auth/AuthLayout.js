import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { C, S, T } from '../../theme';

export default function AuthLayout({ title, subtitle, onBack, children }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: S.xxl, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          {onBack && (
            <Pressable onPress={onBack} hitSlop={12} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 28 }}>
              <MaterialCommunityIcons name="arrow-left" size={22} color={C.text} />
            </Pressable>
          )}
          <Text style={T.h1}>{title}</Text>
          {subtitle && <Text style={[T.body, { marginTop: 6, marginBottom: 32 }]}>{subtitle}</Text>}
          <View style={{ flex: 1 }}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
