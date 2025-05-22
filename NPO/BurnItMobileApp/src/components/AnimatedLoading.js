// src/components/AnimatedLoading.js
import React, { useState, useEffect, useRef } from 'react';
import { View, Image, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { COLORS } from '../styles/theme';

// --- POSKRBI, DA SO POTI PRAVILNE IN IMAŠ VSE OKVIRJE (0 do 13) ---
const frames = [
    require('../../assets/loading/frame_1.png'),
    require('../../assets/loading/frame_2.png'),
    require('../../assets/loading/frame_3.png'),
    require('../../assets/loading/frame_4.png'),
    require('../../assets/loading/frame_5.png'),
    require('../../assets/loading/frame_6.png'),
    require('../../assets/loading/frame_7.png'),
    require('../../assets/loading/frame_8.png'),
    require('../../assets/loading/frame_9.png'),
    require('../../assets/loading/frame_10.png'),
    require('../../assets/loading/frame_11.png'),
    require('../../assets/loading/frame_12.png'),
    require('../../assets/loading/frame_13.png'),
    require('../../assets/loading/frame_14.png'),
];
// Pridobimo vire za prefetch
const frameSources = frames.map(frame => Image.resolveAssetSource(frame));

const FRAME_RATE = 100; // Hitrost animacije v ms (100ms = 10 FPS). Prilagodi!
const MIN_DISPLAY_TIME = 1500; // Minimalni čas prikaza nalaganja (v ms), npr. 1.5 sekunde

const AnimatedLoading = () => {
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const intervalRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    let prefetchDone = false;
    let timerDone = false;

    const checkIfReady = () => {
      if (prefetchDone && timerDone && isMountedRef.current) {
        setAssetsReady(true);
        console.log("Assets ready, starting animation.");
      }
    };

    // 1. Začnemo nalagati slike
    const prefetchAllFrames = async () => {
      try {
        // Uporabimo Promise.all za vzporedno nalaganje
        await Promise.all(frameSources.map(source => Image.prefetch(source.uri)));
        console.log('All frames prefetched.');
        prefetchDone = true;
      } catch (error) {
        console.error("Failed to prefetch frames:", error);
        prefetchDone = true; // Kljub napaki, da ne obtičimo
      } finally {
         if(isMountedRef.current) checkIfReady();
      }
    };

    // 2. Zaženemo timer za minimalni čas prikaza
    const minTimeTimer = setTimeout(() => {
      console.log('Min display time elapsed.');
      timerDone = true;
      if(isMountedRef.current) checkIfReady();
    }, MIN_DISPLAY_TIME);

    // Zaženemo nalaganje
    prefetchAllFrames();

    // Počistimo ob unmountu
    return () => {
      isMountedRef.current = false;
      clearTimeout(minTimeTimer);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []); // Prazna odvisnost - zažene se samo enkrat

  // 3. Ko so sredstva pripravljena, zaženemo animacijo
  useEffect(() => {
    if (assetsReady) {
      // Preprečimo podvajanje intervala
      if (intervalRef.current) clearInterval(intervalRef.current);

      intervalRef.current = setInterval(() => {
         // Preverimo, če je komponenta še aktivna pred posodobitvijo stanja
         if (isMountedRef.current) {
            setCurrentFrameIndex(prevIndex => (prevIndex + 1) % frameSources.length);
         } else {
             // Če ni več aktivna, ustavimo interval
             if (intervalRef.current) clearInterval(intervalRef.current);
         }

      }, FRAME_RATE);
    }
    // Počisti interval ob unmountu ali če assetsReady postane false
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null; // Dodatno počistimo referenco
      }
    };
  }, [assetsReady]); // Ponovno zaženemo efekt, ko se assetsReady spremeni

  return (
    <View style={styles.container}>
      {!assetsReady ? (
        // Dokler se slike nalagajo ALI ni potekel minimalni čas, kažemo prvi okvir in spinner
        <>
          <Image
            source={frameSources[0]} // Vedno kaži prvi okvir med čakanjem
            style={styles.animationImage}
            resizeMode="contain"
            fadeDuration={0} // BREZ FADE-A!
          />
          <ActivityIndicator size="large" color={COLORS.white} style={styles.spinner} />
        </>
      ) : (
        // Ko je pripravljeno, prikazujemo trenutni okvir animacije
        <Image
          source={frameSources[currentFrameIndex]}
          style={styles.animationImage}
          resizeMode="contain"
          fadeDuration={0} // BREZ FADE-A!
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FF6F61', // Prilagodi barvo!
  },
  animationImage: {
    width: 200, // Prilagodi velikost
    height: 200, // Prilagodi velikost
  },
   spinner: {
      marginTop: 20,
      // Lahko tudi absolutno pozicioniraš, če želiš, da je čez sliko
      // position: 'absolute',
  }
});

export default AnimatedLoading;