import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AuthLayout from './AuthLayout';
import { Banner, Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { C } from '../../theme';

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email || !password) { setError('Vnesi e-pošto in geslo.'); return; }
    setLoading(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Dobrodošli nazaj" subtitle="Prijavi se in nadaljuj s treningom." onBack={() => navigation.goBack()}>
      {error && <Banner tone="error" icon="alert-circle-outline" text={error} />}
      <Input label="E-pošta" icon="email-outline" value={email} onChangeText={setEmail} placeholder="ime@primer.si" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      <Input label="Geslo" icon="lock-outline" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry textContentType="password" onSubmitEditing={submit} returnKeyType="go" />
      <Button title="Prijava" onPress={submit} loading={loading} style={{ marginTop: 8 }} />
      <View style={{ flex: 1 }} />
      <Pressable onPress={() => navigation.replace('Register')} style={{ paddingVertical: 20 }}>
        <Text style={{ color: C.muted, textAlign: 'center' }}>Nimaš računa? <Text style={{ color: C.brand2, fontWeight: '700' }}>Registriraj se</Text></Text>
      </Pressable>
    </AuthLayout>
  );
}
