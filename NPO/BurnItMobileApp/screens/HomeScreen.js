import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Home Screen</Text>
      <Text>Welcome to BurnIt!</Text>
      <Button
        title="Go to Details."
        onPress={() => navigation.navigate('Details')} 
      />
      {/* Tukaj do lejko kasneje gumbi za Login/Register ali glavni meni */}
    </View>
  );
}

// Osnovni stili
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center', 
    justifyContent: 'center',
    padding: 20,
  },
  text: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
});

export default HomeScreen; // Izvozi komponento