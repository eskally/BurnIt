import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert, Platform} from 'react-native';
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
  const navigation = useNavigation();
  const [sessionToken, setSessionToken] = useState('');
  const [is2FAAvailable, setIs2FAAvailable] = useState(false);
   const [routePoints, setRoutePoints] = useState([]);

   useEffect(() => {
    let pedometerSub;
    let isMounted = true;

    const subscribePedometer = async () => {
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

  useEffect(() => {
    if (isTracking) {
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

          if (prevLocation) {
            const dist = haversineDistance(prevLocation.latitude, prevLocation.longitude, loc.coords.latitude, loc.coords.longitude);
            setTotalDistance(prev => prev + dist);
          }
          setPrevLocation(loc.coords);

          const token = await AsyncStorage.getItem('userToken');
          if (token) {
            setWorkoutData(prev => [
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
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        disconnectMQTT();
      }
      if (pedometerSubscription.current) {
        pedometerSubscription.current.remove();
        pedometerSubscription.current = null;
      }
    }

    return () => {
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

 useEffect(() => {
    let interval;
    if (isTracking) {
      interval = setInterval(async () => {
        const loc = await Location.getCurrentPositionAsync({});
        setRoutePoints(prev => [...prev, { lat: loc.coords.latitude, lon: loc.coords.longitude, timestamp: new Date().toISOString() }]);
        // ...obstoječa logika za razdaljo, kalorije...
      }, 5000); // vsakih 5 sekund
    }
    return () => clearInterval(interval);
  }, [isTracking]);


  const sendAllWorkoutData = async () => {
    const token = await AsyncStorage.getItem('userToken');
    if (token && workoutData.length > 0) {
      const totalDuration = workoutData[workoutData.length - 1]?.duration || 0;
      const totalSteps = steps;
      const totalCalories = estimateCalories(steps);
      const lastGPS = workoutData[workoutData.length - 1]?.gps || { lat: 0, lon: 0 };

      const payload = {
        duration: totalDuration,
        steps: totalSteps,
        distance: totalDistance,
        calories: totalCalories,
        route: routePoints,
        timestamp: new Date().toISOString()
      };

      console.log('Pošiljam workout payload:', payload);

      await sendWorkoutData(token, payload);
      publishMQTT('burnit/workout/data', JSON.stringify({ token, ...payload }));
      setWorkoutData([]);
      setTotalDistance(0);
      setSteps(0);
    }
  };

  const handleStartStop = () => {
    if (isTracking) {
      setIsTracking(false);
      sendAllWorkoutData();
    } else {
      setStartTime(Date.now() - elapsedTime * 1000);
      setElapsedTime(0);
      setWorkoutData([]);
      setPrevLocation(null);
      setTotalDistance(0);
      setSteps(0);
      setIsTracking(true);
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
        {
          text: "Ponastavi", onPress: () => {
            setElapsedTime(0);
            setStartTime(null);
            setWorkoutData([]);
            setTotalDistance(0);
            setSteps(0);
            console.log("Workout reset.");
          }, style: 'destructive'
        },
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
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{totalDistance.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Razdalja (km)</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{estimateCalories(steps)}</Text>
            <Text style={styles.statLabel}>Kalorije (kcal)</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{steps}</Text>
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
            disabled={elapsedTime === 0 && !isTracking}
          />
        </View>

        <CustomButton title="Odjava" onPress={signOut} style={styles.logoutButton} />
      </View>
      {is2FAAvailable && ( // <-- prikazuj gumb samo če je pending true
        <View style={styles.topRightButton}>
          <CustomButton
            title="2FA"
            onPress={() => {
              console.log("SessionToken pred navigacijo:", sessionToken);
              navigation.navigate('FaceVerifyScreen', { sessionToken });
            }}
            style={styles.twoFaButton}
          />
        </View>
      )}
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
    justifyContent: 'space-around',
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
    fontSize: SIZES.h1 * 1.8,
    fontWeight: '300',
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
    justifyContent: 'space-evenly',
    width: '100%',
    marginBottom: SIZES.padding,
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
  logoutButton: {
    backgroundColor: COLORS.textLight,
    position: 'absolute',
    bottom: SIZES.padding,
    width: '80%',
  },
  topRightButton: {
    position: 'absolute',
    top: SIZES.padding,
    right: SIZES.padding,
    zIndex: 10,
  },
  twoFaButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
});

export default WorkoutScreen;
