// MQTT (WebSocket) povezava z Mosquitto brokerjem
import { Client, Message } from 'react-native-paho-mqtt';
import { MQTT_WS_URL } from '../config';

let client = null;
const memory = new Map();
const storage = {
  setItem: (k, v) => { memory.set(k, v); },
  getItem: (k) => memory.get(k),
  removeItem: (k) => { memory.delete(k); },
};

export async function connectMQTT(userId) {
  if (client) return true;
  const c = new Client({ uri: MQTT_WS_URL, clientId: `burnit-mobile-${userId || 'anon'}-${Date.now().toString(36)}`, storage });
  c.on('connectionLost', () => { client = null; });
  try {
    await c.connect({ timeout: 5, keepAliveInterval: 30, cleanSession: true });
    client = c;
    if (userId) publishMQTT('burnit/presence', { userId, status: 'online' });
    return true;
  } catch (e) {
    console.log('MQTT ni dosegljiv:', e?.message || e);
    return false;
  }
}

export function publishMQTT(topic, payload) {
  if (!client) return false;
  try {
    const msg = new Message(JSON.stringify(payload));
    msg.destinationName = topic;
    msg.qos = 1;
    client.send(msg);
    return true;
  } catch (e) {
    console.log('MQTT napaka:', e?.message || e);
    return false;
  }
}

export function disconnectMQTT(userId) {
  if (!client) return;
  try {
    if (userId) publishMQTT('burnit/presence', { userId, status: 'offline' });
    client.disconnect();
  } catch {
    /* ignore */
  }
  client = null;
}
