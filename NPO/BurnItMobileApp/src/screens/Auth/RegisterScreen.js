import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import CustomButton from '../../components/CustomButton';
import CustomInput from '../../components/CustomInput';
import { COLORS, SIZES, FONTS } from '../../styles/theme';

function RegisterScreen({ navigation }) {
  const [name, setName] = useState(''); // PREJ username
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { signUp, isLoading, error, clearError } = useAuth();

  const handleRegister = async () => {
    clearError();
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Napaka', 'Prosimo, izpolnite vsa polja.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Napaka', 'Gesli se ne ujemata.');
      return;
    }
    await signUp(name, email, password); // PREJ username
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollView}>
          <Text style={styles.title}>Ustvari račun ✨</Text>
          <Text style={styles.subtitle}>Pridruži se BurnIt skupnosti!</Text>

          <CustomInput
            label="Ime"
            value={name}
            onChangeText={setName}
            placeholder="Vnesite svoje ime"
          />

          <CustomInput
            label="Email naslov"
            value={email}
            onChangeText={setEmail}
            placeholder="Vnesite vaš email"
            keyboardType="email-address"
          />

          <CustomInput
            label="Geslo"
            value={password}
            onChangeText={setPassword}
            placeholder="Vnesite močno geslo"
            secureTextEntry
          />

          <CustomInput
            label="Potrdi geslo"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Ponovno vnesite geslo"
            secureTextEntry
          />

          {error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          <CustomButton
            title="Registracija"
            onPress={handleRegister}
            loading={isLoading}
            style={styles.registerButton}
          />

          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginText}>
              Že imate račun? <Text style={styles.loginLink}>Prijavite se</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding * 1.5,
    paddingBottom: SIZES.padding * 2,
  },
  title: {
    ...FONTS.h1,
    color: COLORS.primary,
    marginBottom: SIZES.margin,
    textAlign: 'center',
  },
  subtitle: {
    ...FONTS.body,
    color: COLORS.textLight,
    marginBottom: SIZES.padding * 2,
    textAlign: 'center',
  },
  registerButton: {
    marginTop: SIZES.margin,
    width: '100%',
  },
  loginText: {
    ...FONTS.body,
    color: COLORS.textLight,
    marginTop: SIZES.padding,
    textAlign: 'center',
  },
  loginLink: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  errorText: {
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SIZES.margin,
  },
});

export default RegisterScreen;