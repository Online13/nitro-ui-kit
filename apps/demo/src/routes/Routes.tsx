import { useState } from 'react';
import {
  createBottomTabNavigator,
  createStackNavigator,
  NavigationContainer,
} from 'nitro-ui-navigation';
import { tabIcons } from './tab-icons';
import { onboardingStore } from '../services/onboarding/onboarding-store';
import { AuthorProfileScreen } from '../screens/AuthorProfileScreen';
import { BookDetailsScreen } from '../screens/BookDetailsScreen';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { FiltersScreen } from '../screens/FiltersScreen';
import { ListScreen } from '../screens/ListScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SubjectScreen } from '../screens/SubjectScreen';
import type { RootRoutes, TabRoutes } from './types';
import { routes } from './route-names';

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
 * Root stack. Every screen is always in it:
 *
 * - Onboarding, the first route until the onboarding is marked as done (first launch). "Start
 *   exploring" pushes the tabs, then removes it from the stack, so nothing goes back to it.
 * - The tabs, the first route once the onboarding is done, and the screens stacked above them,
 *   without the tab bar.
 */
export function Routes() {
  // Read once: the first route does not change while the app runs.
  const [initialRoute] = useState(() =>
    onboardingStore.isDone() ? routes.TABS : routes.ONBOARDING,
  );
  return (
    <NavigationContainer>
      {/* Each screen draws its own header. */}
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false }}
      >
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
