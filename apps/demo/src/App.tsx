import {
  createBottomTabNavigator,
  createStackNavigator,
  NavigationContainer,
} from 'nitro-ui-navigation';
import { tabIcons } from './icons';
import type { RootRoutes, TabRoutes } from './navigation';
import { AuthorProfileScreen } from './screens/AuthorProfileScreen';
import { BookDetailsScreen } from './screens/BookDetailsScreen';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { FiltersScreen } from './screens/FiltersScreen';
import { ListScreen } from './screens/ListScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { SearchScreen } from './screens/SearchScreen';
import { SplashScreen } from './screens/SplashScreen';
import { SubjectScreen } from './screens/SubjectScreen';

const Stack = createStackNavigator<RootRoutes>();
const Tab = createBottomTabNavigator<TabRoutes>();

/**
 * The four tabs, with the native tab bar. `TabNavigationOptions` has no `headerShown`: the tab
 * screens host no navigation bar, and each screen draws its own header.
 */
function Tabs() {
  return (
    <Tab.Navigator initialRouteName="Discover">
      <Tab.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ title: 'Discover', tabBarIcon: tabIcons.discover }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{ title: 'Explore', tabBarIcon: tabIcons.explore }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{ title: 'Search', tabBarIcon: tabIcons.search }}
      />
      <Tab.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{ title: 'Favorites', tabBarIcon: tabIcons.favorites }}
      />
    </Tab.Navigator>
  );
}

/**
 * Root stack: Splash, replaced by Onboarding (first launch) or the tabs; Onboarding, replaced by
 * the tabs; the tabs; and the screens stacked above the tabs, without the tab bar.
 */
export function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        // Each screen draws its own header.
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Subject" component={SubjectScreen} />
        <Stack.Screen name="List" component={ListScreen} />
        <Stack.Screen name="BookDetails" component={BookDetailsScreen} />
        <Stack.Screen name="AuthorProfile" component={AuthorProfileScreen} />
        <Stack.Screen name="Filters" component={FiltersScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
