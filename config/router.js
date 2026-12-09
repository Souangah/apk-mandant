import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Connexion from '../screens/users/connexion';
import BottomTab from './BottomTab'; 
import Begin from '../screens/users/begin';
import Versement from '../screens/revenus/versement';
import DetailMandat from '../screens/mandats/detail-mandat';
import NouvelleReclamation from '../screens/reclamations/nouvelle-reclamation';
import ListeNotification from '../service/liste-notification';

const Stack = createNativeStackNavigator();

export default function Router() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Begin"
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="BottomTab" component={BottomTab} />
        <Stack.Screen name="Connexion" component={Connexion} />
        <Stack.Screen name="Begin" component={Begin} />
        <Stack.Screen name="Versement" component={Versement} />
        <Stack.Screen name="DetailMandat" component={DetailMandat} />
        <Stack.Screen name="NouvelleReclamation" component={NouvelleReclamation} />
        <Stack.Screen name="ListeNotification" component={ListeNotification} />
        
      </Stack.Navigator>
    </NavigationContainer>
  );
}