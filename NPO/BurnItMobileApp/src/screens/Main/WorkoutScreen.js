import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import CustomButton from '../../components/CustomButton';
import { COLORS, SIZES, FONTS } from '../../styles/theme';
import { connectMQTT, publishMQTT, disconnectMQTT } from '../../services/mqttService';
import * as Location from 'expo-location';
import { sendWorkoutData } from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Funkcija za formatiranje časa
const formatTime = (totalSeconds) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

function WorkoutScreen() {
  const { signOut } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const intervalRef = useRef(null);
  const [location, setLocation] = useState(null);
  const [workoutData, setWorkoutData] = useState([]); // <-- Dodaj array za zbiranje podatkov

  useEffect(() => {
    if (isTracking) {
      // Zahtevaj dovoljenje za lokacijo
      (async () => {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Napaka', 'Dostop do lokacije ni bil odobren.');
          return;
        }
        await connectMQTT();

        intervalRef.current = setInterval(async () => {
          setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
          const loc = await Location.getCurrentPositionAsync({});
          setLocation(loc.coords);

          const token = await AsyncStorage.getItem('userToken');
          if (token) {
            // Zberi podatke v array, ne pošiljaj še!
            setWorkoutData(prev => [
              ...prev,
              {
                duration: Math.floor((Date.now() - startTime) / 1000),
                steps: Math.floor(Math.random() * 10) + 1,
                distance: 0.01,
                calories: 2,
                gps: { lat: loc.coords.latitude, lon: loc.coords.longitude },
                timestamp: new Date().toISOString(),
              }
            ]);
          }
        }, 3000);
      })();
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        disconnectMQTT();
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      disconnectMQTT();
    };
  }, [isTracking]);// Odvisnosti useEffect

  // Funkcija za pošiljanje vseh podatkov ob koncu vadbe
  const sendAllWorkoutData = async () => {
  const token = await AsyncStorage.getItem('userToken');
  if (token && workoutData.length > 0) {
    const totalDuration = workoutData[workoutData.length - 1]?.duration || 0;
    const totalSteps = workoutData.reduce((sum, e) => sum + (e.steps || 0), 0);
    const totalDistance = workoutData.reduce((sum, e) => sum + (e.distance || 0), 0);
    const totalCalories = workoutData.reduce((sum, e) => sum + (e.calories || 0), 0);
    const lastGPS = workoutData[workoutData.length - 1]?.gps || { lat: 0, lon: 0 };

    const payload = {
      duration: totalDuration,
      steps: totalSteps,
      distance: totalDistance,
      calories: totalCalories,
      gps: lastGPS,
      timestamp: new Date().toISOString()
    };

    console.log('📦 Pošiljam workout payload:', payload); // Dodaj za debug

    await sendWorkoutData(token, payload);
    publishMQTT('burnit/workout/data', JSON.stringify({ token, ...payload }));

    setWorkoutData([]); // Počisti po uspešnem pošiljanju
  }
};

  const handleStartStop = () => {
    if (isTracking) {
      // Ustavimo sledenje
      setIsTracking(false);
      sendAllWorkoutData(); // <-- Pošlji vse podatke ob ustavitvi
    } else {
      // Začnemo sledenje (ali nadaljujemo)
      setStartTime(Date.now() - elapsedTime * 1000); // Ponastavimo začetni čas relativno na trenutni elapsedTime
      setElapsedTime(0);
      setWorkoutData([]); // Počisti prejšnje podatke
      setIsTracking(true);
      // Tukaj bi inicializirali GPS sledenje, štetje korakov...
      console.log("Starting workout tracking...");
    }
  };

  const handleReset = () => {
    if (isTracking) {
        Alert.alert("Opozorilo", "Najprej ustavite vadbo, preden jo ponastavite.");
        return;
    }
    Alert.alert(
      "Ponastavi vadbo?",
      "Ali ste prepričani, da želite ponastaviti čas in podatke?",
      [
        { text: "Prekliči", style: "cancel" },
        { text: "Ponastavi", onPress: () => {
            setElapsedTime(0);
            setStartTime(null);
            console.log("Workout reset.");
            // Ponastavi tudi ostale podatke (razdalja, kalorije...)
        }, style: 'destructive'},
      ]
    );
  };


  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Vadba 🏃‍♀️💨</Text>

        <View style={styles.timerContainer}>
          <Text style={styles.timerText}>{formatTime(elapsedTime)}</Text>
        </View>

        <View style={styles.statsContainer}>
           {/* Placeholders - tukaj bodo dejanske vrednosti */}
           <View style={styles.statBox}>
              <Text style={styles.statValue}>0.00</Text>
              <Text style={styles.statLabel}>Razdalja (km)</Text>
           </View>
           <View style={styles.statBox}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Kalorije (kcal)</Text>
           </View>
           <View style={styles.statBox}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Koraki</Text>
           </View>
        </View>

        <View style={styles.buttonContainer}>
          <CustomButton
            title={isTracking ? 'Stop' : 'Start'}
            onPress={handleStartStop}
            style={isTracking ? styles.stopButton : styles.startButton}
          />
           <CustomButton
            title="Ponastavi"
            onPress={handleReset}
            style={styles.resetButton}
            disabled={elapsedTime === 0 && !isTracking} // Onemogočimo, če ni kaj ponastaviti
          />
        </View>

        <CustomButton title="Odjava" onPress={signOut} style={styles.logoutButton} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-around', // Razporedi elemente po višini
    padding: SIZES.padding,
  },
  title: {
    ...FONTS.h1,
    color: COLORS.primary,
    marginBottom: SIZES.padding,
  },
   timerContainer: {
    backgroundColor: COLORS.white,
    paddingVertical: SIZES.padding * 1.5,
    paddingHorizontal: SIZES.padding * 2,
    borderRadius: SIZES.base * 2,
    marginBottom: SIZES.padding * 1.5,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    minWidth: '70%',
    alignItems: 'center',
  },
  timerText: {
    fontSize: SIZES.h1 * 1.8, // Večja pisava za čas
    fontWeight: '300', // Tanjša pisava
    color: COLORS.text,
    letterSpacing: 2,
  },
  statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      width: '100%',
      marginBottom: SIZES.padding * 1.5,
  },
   statBox: {
      alignItems: 'center',
      padding: SIZES.base,
  },
   statValue: {
      ...FONTS.h2,
      color: COLORS.text,
      marginBottom: SIZES.base / 2,
  },
  statLabel: {
      ...FONTS.body,
      color: COLORS.textLight,
      fontSize: SIZES.font * 0.9,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly', // Gumbi narazen
    width: '100%',
    marginBottom: SIZES.padding,
  },
  startButton: {
    backgroundColor: COLORS.accent, // Zelena za start
    flex: 1, // Da zavzame prostor
    marginHorizontal: SIZES.base,
  },
  stopButton: {
    backgroundColor: COLORS.error, // Rdeča za stop
     flex: 1,
    marginHorizontal: SIZES.base,
  },
  resetButton: {
    backgroundColor: COLORS.secondary, // Rumena za reset
    flex: 1,
    marginHorizontal: SIZES.base,
  },
  logoutButton: {
    backgroundColor: COLORS.textLight,
    position: 'absolute', // Postavimo ga spodaj
    bottom: SIZES.padding,
    width: '80%',
  },
});

export default WorkoutScreen;