import type { StackNavigationProp } from 'nitro-ui-navigation';
import { routes, snackbarTabs } from './route-names';

/** The name of a component screen: every route but Home, and the tabs the Snackbar screen opens. */
export type ComponentRoute = Exclude<
  (typeof routes)[keyof typeof routes],
  typeof routes.HOME | typeof routes.SNACKBAR_TABS
>;

/**
 * Routes of the root stack. Home lists the components, and each component screen is pushed above
 * it. The Snackbar screen opens the tabs. No route takes params.
 */
export type RootRoutes = {
  [routes.HOME]: undefined;
  [routes.SNACKBAR_TABS]: undefined;
} & {
  [Name in ComponentRoute]: undefined;
};

/** The tabs of the screen that checks a snackbar above a tab bar. */
export type SnackbarTabRoutes = {
  [Name in (typeof snackbarTabs)[keyof typeof snackbarTabs]]: undefined;
};

/** Navigation of the root stack: `push`, `goBack`, `navigate`. */
export type RootNavigation = StackNavigationProp<RootRoutes>;
