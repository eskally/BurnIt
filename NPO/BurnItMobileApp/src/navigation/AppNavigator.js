// src/navigation/AppNavigator.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
// ActivityIndicator in StyleSheet nista več potrebna, če ne uporabljaš statičnega loading viewa tukaj
// import { View, ActivityIndicator, StyleSheet } from 'react-native';

import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import WorkoutScreen from '../screens/Main/WorkoutScreen';
import AnimatedLoading from '../components/AnimatedLoading'; // Tvoja animirana komponenta
import { COLORS } from '../styles/theme';
import FaceVerifyScreen from '../screens/Auth/FaceVerifyScreen'; // Tvoja komponenta za 2FA preverjanje


const Stack = createNativeStackNavigator();

// Stack za avtentikacijo
const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

// Stack za glavni del aplikacije po prijavi
const MainStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: COLORS.primary },
      headerTintColor: COLORS.white,
      headerTitleStyle: { fontWeight: 'bold' },
    }}
  >
    <Stack.Screen
      name="Workout"
      component={WorkoutScreen}
      options={{ headerShown: true, title: 'BurnIt Vadba' }}
    />
    {/* Drugi zasloni */}
    <Stack.Screen name="FaceVerifyScreen" component={FaceVerifyScreen} options={{ title: "2FA Preverjanje" }} />
  </Stack.Navigator>
);

// --- GLAVNA SPREMEMBA TUKAJ ---
function AppNavigator() {
  // isLoading iz AuthContexta zdaj posredno kontrolira prikaz nalaganja
  const { userToken, isLoading: isAuthChecking } = useAuth();

  // Prikazujemo AnimatedLoading, dokler AuthContext preverja stanje
  // (Kar v našem primeru AuthContext simulira z delayem in nastavi isLoading na true za ta čas)
  if (isAuthChecking) {
    return <AnimatedLoading />;
  }

  // Ko AuthContext konča preverjanje, prikažemo ustrezni stack
  return (
    <NavigationContainer>
      {userToken ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}
// --- KONEC SPREMEMBE ---

export default AppNavigator;