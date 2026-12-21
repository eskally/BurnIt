// Zemljevid poti (iOS: Apple Maps, Android: Google Maps)
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { C, R } from '../theme';

const DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#1a1f29' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a93a6' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b0d12' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a3140' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1622' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

export default function RouteMap({ route = [], height = 220, color = C.brand, follow = false, current, style, interactive = true }) {
  const ref = useRef(null);
  const coords = route.filter((p) => Number.isFinite(p.lat)).map((p) => ({ latitude: p.lat, longitude: p.lon }));
  const here = current ? { latitude: current.lat, longitude: current.lon } : coords[coords.length - 1];

  useEffect(() => {
    if (!ref.current) return;
    if (follow && here) {
      ref.current.animateCamera({ center: here, zoom: 16 }, { duration: 500 });
    } else if (!follow && coords.length > 1) {
      ref.current.fitToCoordinates(coords, { edgePadding: { top: 40, bottom: 40, left: 40, right: 40 }, animated: false });
    }
  }, [follow, here?.latitude, here?.longitude, coords.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[{ height, borderRadius: R.lg, overflow: 'hidden', backgroundColor: C.surface2 }, style]}>
      <MapView
        ref={ref}
        style={{ flex: 1 }}
        userInterfaceStyle="dark"
        customMapStyle={DARK_STYLE}
        showsUserLocation={follow}
        showsPointsOfInterest={false}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        pitchEnabled={false}
        rotateEnabled={false}
        initialRegion={here ? { ...here, latitudeDelta: 0.01, longitudeDelta: 0.01 } : { latitude: 46.5547, longitude: 15.6459, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      >
        {coords.length > 1 && <Polyline coordinates={coords} strokeColor={color} strokeWidth={5} lineCap="round" lineJoin="round" />}
        {coords.length > 0 && !follow && <Marker coordinate={coords[0]} pinColor={C.success} />}
        {coords.length > 1 && !follow && <Marker coordinate={coords[coords.length - 1]} pinColor={color} />}
      </MapView>
    </View>
  );
}
