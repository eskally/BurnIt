// src/navigation/AppNavigator.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import { View, ActivityIndicator, StyleSheet } from 'react-native';

import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import WorkoutScreen from '../screens/Main/WorkoutScreen';
import AnimatedLoading from '../components/AnimatedLoading'; 
import { COLORS } from '../styles/theme';
import FaceVerifyScreen from '../screens/Auth/FaceVerifyScreen'; 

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

function AppNavigator() {
  const { userToken, isLoading: isAuthChecking } = useAuth();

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

export default AppNavigator;