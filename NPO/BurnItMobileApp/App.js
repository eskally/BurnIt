import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { navigationRef } from './src/navigation/navigationRef';


export default function App() {
  useEffect(() => {
    // registerForPushNotificationsAsync();

    // const subscription = Notifications.addNotificationResponseReceivedListener(response => {
    //   const screen = response.notification.request.content.data.screen;
    //   if (screen) {
    //     setTimeout(() => {
    //       navigationRef.current?.navigate(screen);
    //     }, 500); // Da navigatorju čas, da se inicializira
    //   }
    // });

    // return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

// Registracija push notifikacij
// async function registerForPushNotificationsAsync() {
//   if (Device.isDevice) {
//     const { status: existingStatus } = await Notifications.getPermissionsAsync();
//     let finalStatus = existingStatus;

//     if (finalStatus !== 'granted') {
//       const { status } = await Notifications.requestPermissionsAsync();
//       finalStatus = status;
//     }

//     if (finalStatus !== 'granted') {
//       console.warn('Push permission ni odobreno');
//       return;
//     }

//     const token = (await Notifications.getExpoPushTokenAsync()).data;
//     console.log('Expo Push Token:', token);

//     //  Pošlji token na backend
//     const userToken = await AsyncStorage.getItem('userToken');
//     if (userToken) {
//       try {
//         await fetch(`http://${LOCAL_IP}:5001/api/users/push-token`, {
//           method: 'POST',
//           headers: {
//             'Content-Type': 'application/json',
//             'Authorization': `Bearer ${userToken}`
//           },
//           body: JSON.stringify({ expoPushToken: token })
//         });
//       } catch (err) {
//         console.error('Napaka pri pošiljanju expoPushToken na backend:', err);
//       }
//     }
//   } else {
//     alert('Push notifikacije delujejo samo na fizični napravi');
//   }
// }