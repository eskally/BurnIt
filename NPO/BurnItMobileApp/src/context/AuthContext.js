import React, { createContext, useState, useContext, useMemo } from 'react';
import { loginUser, registerUser } from '../api/auth'; // Uvozimo placeholder API funkcije
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [userToken, setUserToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false); // Stanje za prikaz nalaganja
  const [error, setError] = useState(null); // Stanje za prikaz napak

  // Funkcije za upravljanje avtentikacije
  const authContextValue = useMemo(
    () => ({
      signIn: async (username, password) => {
          setIsLoading(true);
          setError(null);
          try {
            const response = await loginUser(username, password);

            setUserToken(response.token); // v Context ali lokalno
            await AsyncStorage.setItem('userToken', response.token); // shrani za kasnejšo uporabo

            console.log("💾 JWT token shranjen:", response.token);
          } catch (e) {
            console.error("Login error:", e);
            setError(e.message || 'Prijava ni uspela.');
          } finally {
            setIsLoading(false);
          }
        },
      signOut: () => {
        setIsLoading(true); // Lahko dodaš kratek delay za boljši občutek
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
          // Tukaj bi klicali pravi API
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
      error, // Dodaj error v context
      clearError: () => setError(null), // Funkcija za čiščenje napake
    }),
    [userToken, isLoading, error] // Dodaj error med odvisnosti
  );

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook za lažji dostop do contexta
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};