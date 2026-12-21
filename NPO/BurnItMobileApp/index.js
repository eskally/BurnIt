import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
import { Buffer } from 'buffer';
import process from 'process';
import { registerRootComponent } from 'expo';
import App from './App';

// Polyfilli za MQTT knjižnico (paho)
global.Buffer = global.Buffer || Buffer;
global.process = global.process || process;

registerRootComponent(App);
