// Varno shranjevanje žetona: Keychain/Keystore na telefonu, localStorage na spletu
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const isWeb = Platform.OS === 'web';

export const secure = {
  get: (k) => (isWeb ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  set: (k, v) => (isWeb ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v)),
  remove: (k) => (isWeb ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

export const store = {
  async getJSON(k, fallback = null) {
    try {
      const v = await AsyncStorage.getItem(k);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  setJSON: (k, v) => AsyncStorage.setItem(k, JSON.stringify(v)),
  remove: (k) => AsyncStorage.removeItem(k),
};
