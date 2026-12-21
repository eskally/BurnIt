import { Platform } from 'react-native';
import { LOCAL_IP } from '@env';

// Telefon dostopa do strežnika prek IP naslova računalnika (nastavi LOCAL_IP v .env).
// V brskalniku (expo start --web) uporabimo kar naslov strani.
const host = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hostname : LOCAL_IP || 'localhost';

export const API_BASE_URL = `http://${host}:5001`;
export const MQTT_WS_URL = `ws://${host}:8083/mqtt`;
export const EAS_PROJECT_ID = '9c7746e1-c1e1-4947-ab63-547a04dcb404';
