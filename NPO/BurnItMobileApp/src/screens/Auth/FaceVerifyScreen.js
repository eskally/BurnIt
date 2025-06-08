import React, { useState, useEffect } from 'react';
import { View, Text, Button, Image, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/AuthContext';
import { LOCAL_IP } from '@env';

export default function FaceVerifyScreen({ route, navigation }) {
  const { sessionToken } = route.params;
  const { userToken } = useAuth();
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);

  useEffect(() => { // Preverimo dovoljenja za kamero ob nalaganju zaslona
    (async () => {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
      if (status !== 'granted') {
        Alert.alert("Napaka", "Dostop do kamere ni bil odobren.");
      }
    })();
  }, []);

  const pickImage = async () => { // Funkcija za zajem slike iz kamere
    if (!hasPermission) {
      Alert.alert("Napaka", "Dostop do kamere ni bil odobren.");
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        console.log("Pošiljam sliko z uri:", asset.uri);
        verifyFace(asset.uri);
      } else {
        Alert.alert("Napaka", "Zajem slike preklican ali neuspešen.");
      }
    } catch (err) {
      console.error("Napaka kamere:", err);
      Alert.alert("Napaka", "Napaka pri odpiranju kamere.");
    }
  };

  const verifyFace = async (uri) => { // Funkcija za pošiljanje slike na ORV API za verifikacijo
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', {
        uri,
        type: 'image/jpeg',
        name: 'face.jpg',
      });
      formData.append('sessionToken', sessionToken);
      console.log("SessionToken:", sessionToken);

      console.log("Pošiljam sliko z uri:", uri);

      const res = await fetch(`http://${LOCAL_IP}:5003/api/orv/verify`, {
        method: 'POST',
        body: formData,
        
      });

      const result = await res.json();
      console.log("ORV odgovor:", result);

      if (result.success) {
        Alert.alert("Uspeh", "Prepoznava uspešna. Prijavljate se...");
        navigation.pop();
      } else {
        Alert.alert("Napaka", result.message || "Obraz ni prepoznan.");
      }
    } catch (err) {
      console.error("Napaka pri verifikaciji:", err);
      Alert.alert("Napaka", "Napaka pri verifikaciji obraza.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Potrdite svojo identiteto z obrazom</Text>
      <Button title="Zajemi sliko" onPress={pickImage} />
      {imageUri && <Image source={{ uri: imageUri }} style={styles.image} />}
      {loading && <ActivityIndicator size="large" style={{ marginTop: 20 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  text: { fontSize: 18, marginBottom: 20 },
  image: { width: 200, height: 200, marginTop: 20, borderRadius: 8 },
});