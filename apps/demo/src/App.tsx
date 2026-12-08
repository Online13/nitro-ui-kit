import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation';
import type { Routes } from './navigation';
import { DetailScreen } from './screens/DetailScreen';
import { LibraryScreen } from './screens/LibraryScreen';

const Stack = createStackNavigator<Routes>();

export function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Library"
        // Each screen draws its own bar with the kit AppBar.
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Library" component={LibraryScreen} />
        <Stack.Screen name="Detail" component={DetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
