import type { StackNavigationProp } from 'nitro-ui-navigation';
import { routes } from './route-names';

/** The name of a component screen: every route but Home. */
export type ComponentRoute = Exclude<
  (typeof routes)[keyof typeof routes],
  typeof routes.HOME
>;

/**
 * Routes of the root stack. Home lists the components, and each component screen is pushed above
 * it. No route takes params.
 */
export type RootRoutes = { [routes.HOME]: undefined } & {
  [Name in ComponentRoute]: undefined;
};

/** Navigation of the root stack: `push`, `goBack`, `navigate`. */
export type RootNavigation = StackNavigationProp<RootRoutes>;
