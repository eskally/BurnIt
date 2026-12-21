import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Logo from './Logo';
import { C } from '../theme';

export default function Splash() {
  const pulse = useRef(new Animated.Value(0.6)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.6, duration: 700, useNativeDriver: true }),
    ])).start();
  }, [pulse]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ opacity: pulse, transform: [{ scale: pulse.interpolate({ inputRange: [0.6, 1], outputRange: [0.96, 1] }) }] }}>
        <Logo size={52} />
      </Animated.View>
    </View>
  );
}
