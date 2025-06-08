// src/services/mqttService.js
import { Client, Message } from 'react-native-paho-mqtt';
import { Buffer } from 'buffer';
import { LOCAL_IP } from '@env';


global.Buffer = Buffer;

let client = null;

export const connectMQTT = async (userId) => { // Funkcija za povezavo na MQTT strežnik
  const mqttClient = new Client({
    uri: `ws://${LOCAL_IP}:8083/mqtt`,
    clientId: 'burnit-mobile-' + (userId || Math.random().toString(16).substr(2, 8)), // Ustvarimo unikatno ID za klienta
    storage: {
      setItem: async (key, item) => null,
      getItem: async (key) => null,
      removeItem: async (key) => null,
    },
  });

  mqttClient.on('connectionLost', (responseObject) => { // Dogodek, ko se izgubi povezava
    if (responseObject.errorCode !== 0 && userId) {
      publishMQTT('burnit/presence', { userId, status: 'offline' });
    }
  });

  try {
    await mqttClient.connect();
    client = mqttClient;
    if (userId) { // Če imamo userId, pošljemo sporočilo o prisotnosti
      publishMQTT('burnit/presence', { userId, status: 'online' });
    }
    console.log('Povezava na MQTT vzpostavljena');
  } catch (error) {
    console.error('Napaka pri povezavi na MQTT:', error);
  }
};

export const publishMQTT = async (topic, payload) => { // Funkcija za pošiljanje sporočil na MQTT strežnik
  if (!client) return;
  try {
    const message = new Message(JSON.stringify(payload));
    message.destinationName = topic;
    client.send(message);
    console.log('Poslano MQTT:', topic, payload); 
  } catch (e) {
    console.error('Napaka pri pošiljanju MQTT:', e);
  }
};

export const disconnectMQTT = () => {
  if (client) {
    client.disconnect();
    client = null;
    console.log('MQTT odklopljen');
  }
};