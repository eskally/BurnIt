import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AuthLayout from './AuthLayout';
import { Banner, Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { C, S, T } from '../../theme';

export default function RegisterScreen({ navigation }) {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Vnesi ime.';
    if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Vnesi veljaven e-poštni naslov.';
    if (form.password.length < 6) e.password = 'Geslo mora imeti vsaj 6 znakov.';
    if (form.password !== form.confirm) e.confirm = 'Gesli se ne ujemata.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    setError(null);
    try {
      await signUp(form.name, form.email, form.password);
      // AppNavigator samodejno odpre nastavitev Face ID
    } catch (err) {
      setError(err.message);
      if (err.data?.errors) setErrors(err.data.errors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Ustvari račun" subtitle="V naslednjem koraku nastaviš Face ID za varno prijavo." onBack={() => navigation.goBack()}>
      {error && <Banner tone="error" icon="alert-circle-outline" text={error} />}
      <Input label="Ime" icon="account-outline" value={form.name} onChangeText={set('name')} placeholder="Tvoje ime" autoCapitalize="words" error={errors.name} />
      <Input label="E-pošta" icon="email-outline" value={form.email} onChangeText={set('email')} placeholder="ime@primer.si" keyboardType="email-address" error={errors.email} />
      <Input label="Geslo" icon="lock-outline" value={form.password} onChangeText={set('password')} placeholder="Vsaj 6 znakov" secureTextEntry textContentType="newPassword" error={errors.password} />
      <Input label="Ponovi geslo" icon="lock-check-outline" value={form.confirm} onChangeText={set('confirm')} placeholder="••••••••" secureTextEntry error={errors.confirm} />

      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: S.lg }}>
        {[1, 2].map((n) => (
          <View key={n} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: n === 1 ? C.brand : C.surface3 }} />
        ))}
      </View>
      <Text style={[T.small, { marginBottom: S.lg }]}>Korak 1 od 2 · Račun  →  Face ID</Text>

      <Button title="Nadaljuj" onPress={submit} loading={loading} />
      <View style={{ flex: 1 }} />
      <Pressable onPress={() => navigation.replace('Login')} style={{ paddingVertical: 20 }}>
        <Text style={{ color: C.muted, textAlign: 'center' }}>Že imaš račun? <Text style={{ color: C.brand2, fontWeight: '700' }}>Prijava</Text></Text>
      </Pressable>
    </AuthLayout>
  );
}
