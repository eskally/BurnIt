import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Zasloni
import HomeScreen from './screens/HomeScreen';
import DetailsScreen from './screens/DetailsScreen';


// Ustvari instanco Stack navigatorja
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      {/* Stack.Navigator definira skupino zaslonov */}
      <Stack.Navigator
         initialRouteName="Home" // Določi začetni zaslon
         screenOptions={{ 
           headerStyle: { backgroundColor: '#1AA7EC' }, 
           headerTintColor: '#fff', 
           headerTitleStyle: { fontWeight: 'bold' },
         }}
      >
        <Stack.Screen
          name="Home" 
          component={HomeScreen} // Komponenta, ki se prikaže
          options={{ title: 'BurnIt Home Page' }} 
        />
        <Stack.Screen
          name="Details"
          component={DetailsScreen}
          options={{ title: 'Details' }}
        />
        {/* Tukaj boš kasneje dodala zaslone za prijavo, registracijo, glavno aplikacijo itd. */}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

