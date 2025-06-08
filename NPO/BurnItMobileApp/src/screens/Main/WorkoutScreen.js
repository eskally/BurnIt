import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import CustomButton from '../../components/CustomButton';
import { COLORS, SIZES, FONTS } from '../../styles/theme';
import { connectMQTT, publishMQTT, disconnectMQTT } from '../../services/mqttService';
import * as Location from 'expo-location';
import { Pedometer } from 'expo-sensors';
import { sendWorkoutData } from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { LOCAL_IP } from '@env';
import { MaterialIcons } from '@expo/vector-icons';


const formatTime = (totalSeconds) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const toRad = x => x * Math.PI / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const estimateCalories = (steps) => Math.round(steps * 0.04);

function WorkoutScreen() {
  const { signOut } = useAuth();
  const navigation = useNavigation();
  const [isTracking, setIsTracking] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const intervalRef = useRef(null);
  const [location, setLocation] = useState(null);
  const [prevLocation, setPrevLocation] = useState(null);
  const [totalDistance, setTotalDistance] = useState(0);
  const [steps, setSteps] = useState(0);
  const pedometerSubscription = useRef(null);
  const [workoutData, setWorkoutData] = useState([]);
  const [sessionToken, setSessionToken] = useState('');
  const [is2FAAvailable, setIs2FAAvailable] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [routePoints, setRoutePoints] = useState([]);

  useEffect(() => {
    let pedometerSub;
    let isMounted = true;

    const subscribePedometer = async () => { // Preveri dovoljenja za pedometer
      if (Platform.OS === 'android' || Platform.OS === 'ios') {
      try {
        const { status } = await Pedometer.requestPermissionsAsync();
        console.log('Pedometer permission status:', status);
        if (status !== 'granted') {
          Alert.alert('Napaka', 'Dovoljenje za štetje korakov ni bilo odobreno.');
          Alert.alert('Napaka', `Dovoljenje za štetje korakov ni bilo odobreno (status: ${status}).`);
          return;
        }
        pedometerSub = Pedometer.watchStepCount(result => {
          if (isMounted) setSteps(result.steps);
        });
      } catch (e) {
        Alert.alert('Napaka', 'Pri preverjanju dovoljenja za pedometer je prišlo do napake.');
        console.error('Pedometer permission error:', e);
      }
    };

    if (isTracking) {
      subscribePedometer();
    }

    return () => {
      isMounted = false;
      if (pedometerSub) pedometerSub.remove();
    };
  }; 
  }, [isTracking]);

  //#region 2fa useEffect
  useEffect(() => {
    // Preveri ali ima uporabnik pending 2FA sejo in shrani sessionToken
    const checkPending2FA = async () => {
      try {
        const userToken = await AsyncStorage.getItem('userToken');
        if (!userToken) return;

        const response = await fetch(`http://${LOCAL_IP}:5001/api/2fa/hasPending`, {
          headers: {
            Authorization: `Bearer ${userToken}`
          }
        });

        const result = await response.json();
        setIs2FAAvailable(result.pending);

        if (result.pending && result.sessionToken) {
          setSessionToken(result.sessionToken);
          await AsyncStorage.setItem('sessionToken', result.sessionToken);
          console.log("Pravi sessionToken (UUID) shranjen:", result.sessionToken);
        } else {
          setSessionToken('');
          await AsyncStorage.removeItem('sessionToken');
        }
      } catch (error) {
        setSessionToken('');
        setIs2FAAvailable(false);
        await AsyncStorage.removeItem('sessionToken');
        console.error('Napaka pri preverjanju 2FA:', error);
      }
    };

    // Ob zagonu preberi sessionToken iz AsyncStorage (če obstaja)
    (async () => {
      const token = await AsyncStorage.getItem('sessionToken');
      console.log("Prebran sessionToken iz AsyncStorage:", token);
      if (token) setSessionToken(token);
    })();

    checkPending2FA();
    const interval = setInterval(checkPending2FA, 5000);
    return () => clearInterval(interval);
  }, []);
  //#endregion

  //#region Senzorski podatki
  useEffect(() => { // Pridobi dovoljenja za lokacijo ob zagonu
    if (isTracking) {
      (async () => {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Napaka', 'Dostop do lokacije ni bil odobren.');
          return;
        }

        const userId = await AsyncStorage.getItem('userToken'); // ali pridobi iz AuthContext, če ga imaš
        await connectMQTT(userId);

        pedometerSubscription.current = Pedometer.watchStepCount(result => {
          setSteps(result.steps);
        });

        intervalRef.current = setInterval(async () => {
          setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
          const loc = await Location.getCurrentPositionAsync({});
          setLocation(loc.coords);

          if (prevLocation) {
            const dist = haversineDistance(prevLocation.latitude, prevLocation.longitude, loc.coords.latitude, loc.coords.longitude);
            setTotalDistance(prev => prev + dist);
          }
          setPrevLocation(loc.coords);

          const token = await AsyncStorage.getItem('userToken');
          if (token) {
            setWorkoutData(prev => [ // dodaj novo vadbo v array
              ...prev,
              {
                duration: Math.floor((Date.now() - startTime) / 1000),
                steps,
                distance: totalDistance,
                calories: estimateCalories(steps),
                gps: { lat: loc.coords.latitude, lon: loc.coords.longitude },
                timestamp: new Date().toISOString(),
              }
            ]);
          }
        }, 1000); 
      })(); 
    } else { // Ustavi sledenje in MQTT povezavo
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        disconnectMQTT();
      }
      if (pedometerSubscription.current) { // Ustavi pedometer subscription
        pedometerSubscription.current.remove();
        pedometerSubscription.current = null;
      }
    }

    return () => { // Očisti interval in pedometer subscription ob unmountu
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (pedometerSubscription.current) {
        pedometerSubscription.current.remove();
        pedometerSubscription.current = null;
      }
      disconnectMQTT();
    };
  }, [isTracking]); 

   useEffect(() => { // Sledi lokaciji vsakih 5 sekund, če je isTracking true
  let interval;
  if (isTracking) {
    interval = setInterval(async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({});
        if (loc && loc.coords) {
          setRoutePoints(prev => [
            ...prev,
            {
              lat: loc.coords.latitude,
              lon: loc.coords.longitude,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } catch (e) {
        console.error('Napaka pri pridobivanju lokacije za routePoints:', e);
      }
    }, 5000); // vsakih 5 sekund
  }
  return () => { // Očisti interval ob unmountu ali spremembi isTracking
    if (interval) clearInterval(interval);
  };
}, [isTracking]);

  const sendAllWorkoutData = async ( // funkcija za pošiljanje vseh podatkov o vadbi
    workoutDataToSend = workoutData,
    stepsToSend = steps,
    totalDistanceToSend = totalDistance,
    routePointsToSend = routePoints
  ) => { // Preveri, če je uporabnik prijavljen in pošlji podatke
    const token = await AsyncStorage.getItem('userToken');
    if (token && workoutDataToSend.length > 0) {
      const totalDuration = workoutDataToSend[workoutDataToSend.length - 1]?.duration || 0;
      const totalSteps = stepsToSend;
      const totalCalories = estimateCalories(stepsToSend);
      const lastGPS = workoutDataToSend[workoutDataToSend.length - 1]?.gps || { lat: 0, lon: 0 };

      const payload = {
        duration: totalDuration,
        steps: totalSteps,
        distance: totalDistanceToSend,
        calories: totalCalories,
        route: routePointsToSend,
        timestamp: new Date().toISOString()
      };

      console.log('Pošiljam workout payload:', payload);

      await sendWorkoutData(token, payload);
      publishMQTT('burnit/workout/data', JSON.stringify({ token, ...payload }));
    }
  };

  const handleStartReset = () => {
    if (!hasStarted) {
      // Start
      setStartTime(Date.now() - elapsedTime * 1000);
      setElapsedTime(0);
      setWorkoutData([]);
      setPrevLocation(null);
      setTotalDistance(0);
      setSteps(0);
      setIsTracking(true);
      setHasStarted(true);
      setIsPaused(false);
      console.log("Starting workout tracking...");
    } else if (!isPaused) {
      // Pause
      setIsTracking(false);
      setIsPaused(true);
      console.log("Paused workout tracking...");
    } else {
      // Resume
      setStartTime(Date.now() - elapsedTime * 1000);
      setIsTracking(true);
      setIsPaused(false);
      console.log("Resumed workout tracking...");
    }
  };

  const handleStop = async () => {
    if (isTracking || isPaused) {
      setIsTracking(false);
      setHasStarted(false);
      setIsPaused(false);

      // Shrani snapshot workoutData, steps, totalDistance, routePoints
      const workoutDataSnapshot = [...workoutData];
      const stepsSnapshot = steps;
      const totalDistanceSnapshot = totalDistance;
      const routePointsSnapshot = routePoints;

      // Počakaj, da se podatki pošljejo
      await sendAllWorkoutData(
        workoutDataSnapshot,
        stepsSnapshot,
        totalDistanceSnapshot,
        routePointsSnapshot
      );

      // Resetiraj timer in podatke
      setElapsedTime(0);
      setStartTime(null);
      setTotalDistance(0);
      setSteps(0);
      setPrevLocation(null);
      setWorkoutData([]);
      setRoutePoints([]);
    }
  };


  useLayoutEffect(() => { 
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={signOut} style={{ marginRight: 16 }}>
          <MaterialIcons name="logout" size={28} color={COLORS.white} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, signOut]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* CARD Z OZADJEM SLIKE */}
        <View style={styles.greetingCard}>
          <ImageBackground
            source={require('../../../assets/running.jpg')} 
            style={styles.greetingImage}
            imageStyle={{ borderRadius: 18 }}
            resizeMode="cover"
          >
            
          </ImageBackground>
        </View>

        {/* STATISTIKA V CARDIH */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{totalDistance.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Razdalja (km)</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{estimateCalories(steps)}</Text>
            <Text style={styles.statLabel}>Kalorije (kcal)</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{steps}</Text>
            <Text style={styles.statLabel}>Koraki</Text>
          </View>
        </View>
      </View>

      {/* TIMER CARD NA DNU */}
      <View style={styles.timerCard}>
        <Text style={styles.timerText}>{formatTime(elapsedTime)}</Text>
        <View style={styles.buttonContainerBelow}>
          <CustomButton
            title={
              !hasStarted
                ? 'Start'
                : isPaused
                ? 'Resume'
                : 'Pause'
            }
            onPress={handleStartReset}
            style={
              !hasStarted
                ? styles.startButton
                : isPaused
                ? styles.startButton
                : styles.resetButton
            }
          />
          <CustomButton
            title="Stop"
            onPress={handleStop}
            style={styles.stopButton}
            disabled={!hasStarted && !isPaused}
          />
        </View>
      </View>

      {is2FAAvailable && (
        <View style={styles.topRightButton}>
          <View style={styles.card2FA} onTouchEnd={() => {
            navigation.navigate('FaceVerifyScreen', { sessionToken });
          }}>
            <MaterialIcons name="verified-user" size={28} color={COLORS.primary} style={{ marginRight: 10 }} />
            <Text style={styles.card2FAText}>Potrdi prijavo</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}


//#region Styles
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: SIZES.padding,
    paddingBottom: '70%', 
  },
  title: {
    ...FONTS.h1,
    color: COLORS.primary,
    marginBottom: SIZES.padding,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: SIZES.padding * 1.5,
    paddingHorizontal: SIZES.base,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginHorizontal: SIZES.base / 2,
    alignItems: 'center',
    paddingVertical: SIZES.padding,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    ...FONTS.h2,
    color: COLORS.primary,
    marginBottom: SIZES.base / 2,
  },
  statLabel: {
    ...FONTS.body,
    color: COLORS.textLight,
    fontSize: SIZES.font * 0.9,
  },
  buttonContainerBelow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    width: '90%',
    marginTop: 0, 
  },
  startButton: {
    backgroundColor: COLORS.accent,
    flex: 1,
    marginHorizontal: SIZES.base,
  },
  stopButton: {
    backgroundColor: COLORS.error,
    flex: 1,
    marginHorizontal: SIZES.base,
  },
  resetButton: {
    backgroundColor: COLORS.secondary,
    flex: 1,
    marginHorizontal: SIZES.base,
  },
  timerCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: '#7B61FF', // vijolična
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    alignItems: 'center',
    justifyContent: 'flex-start', 
    paddingTop: SIZES.padding * 4, 
    paddingBottom: SIZES.padding * 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  timerText: {
    fontSize: SIZES.h1 * 1.8,
    fontWeight: 'bold',
    color: COLORS.white,
    letterSpacing: 2,
    marginBottom: SIZES.padding * 1.5, 
  },
  logoutButton: {
    backgroundColor: COLORS.textLight,
    width: '80%',
    marginTop: SIZES.base,
  },
  topRightButton: {
    position: 'absolute',
    top: SIZES.padding,
    right: SIZES.padding,
    zIndex: 10,
  },
  card2FA: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.base,
    borderRadius: SIZES.base,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  card2FAText: {
    ...FONTS.body,
    color: COLORS.primary,
    fontSize: SIZES.font,
  },
  greetingCard: {
    width: '100%',
    height: 200,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    marginBottom: SIZES.padding * 1.2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  greetingImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
//#endregion
export default WorkoutScreen;