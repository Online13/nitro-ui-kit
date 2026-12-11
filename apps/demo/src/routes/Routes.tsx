import {
  createBottomTabNavigator,
  createStackNavigator,
  NavigationContainer,
} from 'nitro-ui-navigation';
import { tabIcons } from './tab-icons';
import { AuthorProfileScreen } from '../screens/AuthorProfileScreen';
import { BookDetailsScreen } from '../screens/BookDetailsScreen';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { FiltersScreen } from '../screens/FiltersScreen';
import { ListScreen } from '../screens/ListScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { SubjectScreen } from '../screens/SubjectScreen';
import type { RootRoutes, TabRoutes } from './types';
import { routes } from './routes';

const Stack = createStackNavigator<RootRoutes>();
const Tab = createBottomTabNavigator<TabRoutes>();

/**
 * The four tabs, with the native tab bar. `TabNavigationOptions` has no `headerShown`: the tab
 * screens host no navigation bar, and each screen draws its own header.
 */
function Tabs() {
  return (
    <Tab.Navigator initialRouteName={routes.DISCOVER}>
      <Tab.Screen
        name={routes.DISCOVER}
        component={DiscoverScreen}
        options={{ title: 'Discover', tabBarIcon: tabIcons.discover }}
      />
      <Tab.Screen
        name={routes.EXPLORE}
        component={ExploreScreen}
        options={{ title: 'Explore', tabBarIcon: tabIcons.explore }}
      />
      <Tab.Screen
        name={routes.SEARCH}
        component={SearchScreen}
        options={{ title: 'Search', tabBarIcon: tabIcons.search }}
      />
      <Tab.Screen
        name={routes.FAVORITES}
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
export function Routes() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={routes.SPLASH}
        // Each screen draws its own header.
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name={routes.SPLASH} component={SplashScreen} />
        <Stack.Screen name={routes.ONBOARDING} component={OnboardingScreen} />
        <Stack.Screen name={routes.TABS} component={Tabs} />
        <Stack.Screen name={routes.SUBJECT} component={SubjectScreen} />
        <Stack.Screen name={routes.LIST} component={ListScreen} />
        <Stack.Screen
          name={routes.BOOK_DETAILS}
          component={BookDetailsScreen}
        />
        <Stack.Screen
          name={routes.AUTHOR_PROFILE}
          component={AuthorProfileScreen}
        />
        <Stack.Screen name={routes.FILTERS} component={FiltersScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
