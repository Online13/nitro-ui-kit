import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation';
import type { Routes } from './navigation';
import { DetailScreen } from './screens/DetailScreen';
import { LibraryScreen } from './screens/LibraryScreen';

const Stack = createStackNavigator<Routes>();

export function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Library">
        <Stack.Screen
          name="Library"
          component={LibraryScreen}
          // The screen draws its own bar with the kit AppBar.
          options={{ headerShown: false }}
        />
        <Stack.Screen name="Detail" component={DetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
