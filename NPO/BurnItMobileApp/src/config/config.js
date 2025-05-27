import { Platform } from 'react-native';

const localIP = '192.168.1.13'; // zamenjaj z IP tvojega računalnika v omrežju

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