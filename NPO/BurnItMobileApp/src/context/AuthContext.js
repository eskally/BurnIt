import React, { createContext, useState, useContext, useMemo } from 'react';
import { loginUser, registerUser } from '../api/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
// import * as Notifications from 'expo-notifications';
// import * as Device from 'expo-device';
import { LOCAL_IP } from '@env';

const AuthContext = createContext(null); 

export const AuthProvider = ({ children }) => {
  const [userToken, setUserToken] = useState(null); // Stanje za shranjevanje JWT tokena
  const [isLoading, setIsLoading] = useState(false); // Stanje za nalaganje
  const [error, setError] = useState(null); // Stanje za napake

  const authContextValue = useMemo( // Funkcija za ustvarjanje konteksta
    () => ({
      signIn: async (username, password) => {
        setIsLoading(true);
        setError(null);
        try {
          const response = await loginUser(username, password);

          setUserToken(response.token);
          await AsyncStorage.setItem('userToken', response.token);

          // Pridobi in pošlji expo push token
          // if (Device.isDevice) {
          //   const { status: existingStatus } = await Notifications.getPermissionsAsync();
          //   let finalStatus = existingStatus;
          //   if (existingStatus !== 'granted') {
          //     const { status } = await Notifications.requestPermissionsAsync();
          //     finalStatus = status;
          //   }
          //   if (finalStatus === 'granted') {
          //     const expoPushToken = (await Notifications.getExpoPushTokenAsync({
          //       projectId: '9c7746e1-c1e1-4947-ab63-547a04dcb404'
          //     })).data;
          //     console.log('Expo token:', expoPushToken);

          //     await fetch(`http://${LOCAL_IP}:5001/api/users/push-token`, {
          //       method: 'POST',
          //       headers: {
          //         'Content-Type': 'application/json',
          //         Authorization: `Bearer ${response.token}`,
          //       },
          //       body: JSON.stringify({ expoPushToken }),
          //     });
          //   }
          // }
        } catch (e) {
          console.error("Login error:", e);
          setError(e.message || 'Prijava ni uspela.');
        } finally {
          setIsLoading(false);
        }
      },
      signOut: () => {
        setIsLoading(true);
        setError(null);
        setTimeout(() => {
          setUserToken(null);
          setIsLoading(false);
        }, 500);
      },
      signUp: async (username, email, password) => {
        setIsLoading(true);
        setError(null);
        try {
          const response = await registerUser(username, email, password);
          setUserToken(response.token);
        } catch (e) {
          console.error("Registration error:", e);
          setError(e.message || 'Registracija ni uspela.');
        } finally {
          setIsLoading(false);
        }
      },
      userToken,
      isLoading,
      error,
      clearError: () => setError(null),
    }),
    [userToken, isLoading, error]
  );

  return (
    <AuthContext.Provider value={authContextValue}> 
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};