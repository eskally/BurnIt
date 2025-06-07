import { Platform } from 'react-native';
import { LOCAL_IP } from '@env';

const localIP = LOCAL_IP; 

let host;

if (__DEV__) {
  if (Platform.OS === 'android') {
    host = '10.0.2.2'; // Android emulator
  } else if (Platform.OS === 'ios') {
    host = 'localhost'; // iOS simulator
  }
} else {
  host = localIP; // Fizične naprave ali produkcija
}

export const API_BASE_URL = `http://${host}:5001`;