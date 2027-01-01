// Belezenje lokacije med vadbo, tudi ko je telefon zaklenjen (samo iOS, brez Expo Go)
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

const TASK = 'burnit-vadba';
let listener = null;

if (Platform.OS === 'ios') {
  TaskManager.defineTask(TASK, async ({ data, error }) => {
    if (!error && listener) data.locations.forEach(listener);
  });
}

// Vrne true, ce je belezenje v ozadju vklopljeno. Sicer vadba deluje le s prizganim zaslonom.
export async function startBackgroundLocation(onLocation) {
  if (Platform.OS !== 'ios') return false;
  listener = onLocation;
  try {
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      distanceInterval: 2,
      activityType: Location.ActivityType.Fitness,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
    });
    return true;
  } catch (e) {
    console.log('Lokacija v ozadju ni na voljo:', e.message);
    listener = null;
    return false;
  }
}

export async function stopBackgroundLocation() {
  listener = null;
  if (Platform.OS !== 'ios') return;
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
  } catch {
    /* ni bilo vklopljeno */
  }
}
