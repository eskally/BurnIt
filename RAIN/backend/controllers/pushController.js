const { Expo } = require('expo-server-sdk');
const User = require('../models/User');

const expo = new Expo();

async function send2FAPushNotification(userId, sessionToken) {
  try {
    const user = await User.findById(userId);
    if (!user || !user.expoPushToken) return;

    const message = {
      to: user.expoPushToken,
      sound: 'default',
      title: 'Potrdi prijavo',
      body: 'Tapni za potrditev identitete z obrazom',
      data: { sessionToken, action: 'start_face_verification' },
    };

    const chunks = expo.chunkPushNotifications([message]);
    for (let chunk of chunks) {
      await expo.sendPushNotificationsAsync(chunk);
    }
    console.log("📨 Push obvestilo poslano:", message);
  } catch (err) {
    console.error('❌ Napaka pri pošiljanju push:', err);
  }
}

module.exports = { send2FAPushNotification };