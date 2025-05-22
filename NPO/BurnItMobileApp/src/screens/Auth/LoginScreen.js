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
  Alert // Dodano za prikaz napak
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import CustomButton from '../../components/CustomButton';
import CustomInput from '../../components/CustomInput';
import { COLORS, SIZES, FONTS } from '../../styles/theme';

function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, isLoading, error, clearError } = useAuth(); // Dodaj error in clearError

  const handleLogin = async () => {
    clearError(); // Počisti prejšnje napake
    if (!username || !password) {
       Alert.alert('Napaka', 'Prosimo, vnesite uporabniško ime in geslo.');
       return;
    }
    await signIn(username, password);
    // Če je prijava uspešna, bo AuthContext poskrbel za preusmeritev
    // Če pride do napake, jo prikažemo spodaj
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollView}>
          <Text style={styles.title}>Dobrodošli v BurnIt! 🔥</Text>
          <Text style={styles.subtitle}>Prijavite se za nadaljevanje</Text>

          <CustomInput
            label="Uporabniško ime"
            value={username}
            onChangeText={setUsername}
            placeholder="Vnesite uporabniško ime"
            // error={error && error.includes('uporabniško ime') ? error : null} // Primer prikaza specifične napake
          />

          <CustomInput
            label="Geslo"
            value={password}
            onChangeText={setPassword}
            placeholder="Vnesite geslo"
            secureTextEntry
            // error={error && error.includes('geslo') ? error : null} // Primer prikaza specifične napake
          />

          {error && ( // Prikaz splošne napake pod polji
            <Text style={styles.errorText}>{error}</Text>
          )}

          <CustomButton
            title="Prijava"
            onPress={handleLogin}
            loading={isLoading}
            style={styles.loginButton}
          />

          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerText}>
              Nimate računa? <Text style={styles.registerLink}>Registrirajte se</Text>
            </Text>
          </TouchableOpacity>
           {/* TODO: Gumb za 2FA s prepoznavo obraza - kasneje */}
           {/* <CustomButton title="Prijava z obrazom" onPress={() => {}} style={styles.faceButton} /> */}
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
  loginButton: {
    marginTop: SIZES.margin,
    width: '100%',
  },
  registerText: {
    ...FONTS.body,
    color: COLORS.textLight,
    marginTop: SIZES.padding,
    textAlign: 'center',
  },
  registerLink: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  errorText: { // Dodan stil za napake
      color: COLORS.error,
      textAlign: 'center',
      marginBottom: SIZES.margin,
  },
  faceButton: { // Primer stila za Face ID gumb
      backgroundColor: COLORS.accent,
      marginTop: SIZES.margin,
      width: '100%',
  }
});

export default LoginScreen;