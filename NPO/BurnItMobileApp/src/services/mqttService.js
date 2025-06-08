// src/services/mqttService.js
import { Client, Message } from 'react-native-paho-mqtt';
import { Buffer } from 'buffer';
import { LOCAL_IP } from '@env';


global.Buffer = Buffer;

let client = null;

export const connectMQTT = async (userId) => {
  const mqttClient = new Client({
    uri: `ws://${LOCAL_IP}:8083/mqtt`,// ali IP če testiraš na fizični napravi
    clientId: 'burnit-mobile-' + (userId || Math.random().toString(16).substr(2, 8)),
    storage: {
      setItem: async (key, item) => null,
      getItem: async (key) => null,
      removeItem: async (key) => null,
    },
  });

  mqttClient.on('connectionLost', (responseObject) => {
    if (responseObject.errorCode !== 0 && userId) {
      publishMQTT('burnit/presence', { userId, status: 'offline' });
    }
  });

  try {
    await mqttClient.connect();
    client = mqttClient;
    if (userId) {
      publishMQTT('burnit/presence', { userId, status: 'online' });
    }
    console.log('✅ Povezava na MQTT vzpostavljena');
  } catch (error) {
    console.error('❌ Napaka pri povezavi na MQTT:', error);
  }
};

export const publishMQTT = async (topic, payload) => {
  if (!client) return;
  try {
    const message = new Message(JSON.stringify(payload));
    message.destinationName = topic;
    client.send(message);
    console.log('📤 Poslano MQTT:', topic, payload); // <-- preveri, če to vidiš v logu!
  } catch (e) {
    console.error('❌ Napaka pri pošiljanju MQTT:', e);
  }
};

export const disconnectMQTT = () => {
  if (client) {
    client.disconnect();
    client = null;
    console.log('🛑 MQTT odklopljen');
  }
};