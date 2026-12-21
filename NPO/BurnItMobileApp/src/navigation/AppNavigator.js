import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../context/AuthContext';
import { usePending2FA } from '../lib/hooks';
import { navigationRef, navigate } from './navigationRef';
import TabBar from './TabBar';
import TwoFABanner from '../components/TwoFABanner';
import Splash from '../components/Splash';
import WelcomeScreen from '../screens/Auth/WelcomeScreen';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import FaceIntroScreen from '../screens/Face/FaceIntroScreen';
import FaceEnrollScreen from '../screens/Face/FaceEnrollScreen';
import FaceVerifyScreen from '../screens/Face/FaceVerifyScreen';
import HomeScreen from '../screens/Main/HomeScreen';
import ActivityScreen from '../screens/Main/ActivityScreen';
import ProfileScreen from '../screens/Main/ProfileScreen';
import RecordScreen from '../screens/Main/RecordScreen';
import WorkoutSummaryScreen from '../screens/Main/WorkoutSummaryScreen';
import WorkoutDetailScreen from '../screens/Main/WorkoutDetailScreen';
import { C } from '../theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.brand, text: C.text, border: C.border } };

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function MainStack({ onboarding }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} initialRouteName={onboarding ? 'FaceIntro' : 'Tabs'}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Record" component={RecordScreen} options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      <Stack.Screen name="WorkoutSummary" component={WorkoutSummaryScreen} options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      <Stack.Screen name="WorkoutDetail" component={WorkoutDetailScreen} />
      <Stack.Screen name="FaceIntro" component={FaceIntroScreen} initialParams={onboarding ? { onboarding: true } : undefined} options={{ presentation: 'modal' }} />
      <Stack.Screen name="FaceEnroll" component={FaceEnrollScreen} options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      <Stack.Screen name="FaceVerify" component={FaceVerifyScreen} options={{ presentation: 'fullScreenModal' }} />
    </Stack.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { token, booting, needsFaceSetup, user } = useAuth();
  const { pending, dismiss } = usePending2FA(Boolean(token) && Boolean(user?.faceEnrolled));
  const [routeName, setRouteName] = useState(null);
  // Na zaslonih s kamero in med vadbo pasice ne prikazujemo
  const hideBanner = ['FaceVerify', 'FaceEnroll', 'FaceIntro', 'Record', 'WorkoutSummary'].includes(routeName);

  // Tap na push obvestilo → odpri potrditev z obrazom
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const data = resp.notification.request.content.data || {};
      if (data.action === 'face_verify' && data.sessionToken) navigate('FaceVerify', { sessionToken: data.sessionToken, expiresAt: new Date(Date.now() + 120000).toISOString() });
    });
    return () => sub.remove();
  }, []);

  if (booting) return <Splash />;

  const openVerify = () => {
    dismiss();
    navigate('FaceVerify', { sessionToken: pending.sessionToken, device: pending.device, createdAt: pending.createdAt, expiresAt: pending.expiresAt });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <NavigationContainer ref={navigationRef} theme={theme} onStateChange={() => setRouteName(navigationRef.getCurrentRoute()?.name)}>
        {token ? <MainStack key={needsFaceSetup ? 'onboard' : 'main'} onboarding={needsFaceSetup} /> : <AuthStack />}
      </NavigationContainer>
      {token && <TwoFABanner pending={hideBanner ? null : pending} onPress={openVerify} />}
    </View>
  );
}
