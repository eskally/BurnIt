import React, { useState, useEffect } from 'react';
import { View, Text, Button, Image, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { verifyFaceWithORV, confirm2FASession } from '../../services/api';

export default function FaceVerifyScreen({ route, navigation }) {
  const { sessionToken } = route.params;
  const { userToken } = useAuth();
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);

  useEffect(() => {
    (async () => {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
      if (status !== 'granted') {
        Alert.alert("Napaka", "Dostop do kamere ni bil odobren.");
      }
    })();
  }, []);

  const pickImage = async () => {
    console.log("Klik na gumb za zajem slike");
    if (!hasPermission) {
      Alert.alert("Napaka", "Dostop do kamere ni bil odobren.");
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        allowsEditing: false,
        quality: 1,
      });
      console.log("Rezultat kamere:", result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
        verifyFace(result.assets[0]);
      } else if (result.canceled) {
        Alert.alert("Napaka", "Zajem slike preklican.");
      } else {
        Alert.alert("Napaka", "Kamera ni bila odprta ali ni slike.");
      }
    } catch (err) {
      Alert.alert("Napaka", "Napaka pri odpiranju kamere.");
      console.error(err);
    }
  };

  const verifyFace = async (image) => {
    setLoading(true);
    try {
      const res = await verifyFaceWithORV(image);
      if (res.success) {
        await confirm2FASession(sessionToken, true);
        Alert.alert("Uspeh", "2FA potrjena!");
        navigation.navigate("HomePage");
      } else {
        await confirm2FASession(sessionToken, false);
        Alert.alert("Napaka", "Obraz ni prepoznan.");
      }
    } catch (err) {
      Alert.alert("Napaka", "Napaka pri verifikaciji.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Potrdite svojo identiteto z obrazom</Text>
      <Button title="Zajemi sliko" onPress={pickImage} />
      {imageUri && <Image source={{ uri: imageUri }} style={styles.image} />}
      {loading && <ActivityIndicator size="large" />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 18, marginBottom: 20 },
  image: { width: 200, height: 200, marginTop: 20 },
});