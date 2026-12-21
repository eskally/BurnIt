const { Expo } = require('expo-server-sdk');

const expo = new Expo();

// Pošlje push obvestilo na telefon, da potrdi prijavo z obrazom
exports.send2FAPush = async (user, session) => {
  if (!user?.expoPushToken || !Expo.isExpoPushToken(user.expoPushToken)) return false;
  try {
    await expo.sendPushNotificationsAsync([{
      to: user.expoPushToken,
      sound: 'default',
      title: 'Nova prijava v BurnIt',
      body: 'Potrdi, da si to ti – skeniraj obraz.',
      data: { action: 'face_verify', sessionToken: session.sessionToken },
      priority: 'high',
    }]);
    return true;
  } catch (err) {
    console.error('Push napaka:', err.message);
    return false;
  }
};
