import type {
  StackNavigationProp,
  TabNavigationProp,
} from 'nitro-ui-navigation';
import type { Book } from '../types/book';
import type { RankingKind } from '../types/ranking';
import type { SearchFilters } from '../types/search';
import { routes } from './routes';

/**
 * Routes of the tabs. Discover, Explore, Search and Favorites take no params: Search reads its
 * filters and focus requests from `src/features/search/utils/searchState.ts`.
 */
export type TabRoutes = {
  [routes.DISCOVER]: undefined;
  [routes.EXPLORE]: undefined;
  [routes.SEARCH]: undefined;
  [routes.FAVORITES]: undefined;
};

/**
 * Routes of the root stack. Splash, then Onboarding or the tabs, which replace it. The other
 * screens are stacked above the tabs, without the tab bar.
 */
export type RootRoutes = {
  [routes.SPLASH]: undefined;
  [routes.ONBOARDING]: undefined;
  /** Opens a tab: `navigate(routes.TABS, { screen: routes.FAVORITES })`. */
  [routes.TABS]: { screen: keyof TabRoutes } | undefined;
  /** `label` is the title, `subject` the catalog term, for example "Science fiction" and `science fiction`. */
  [routes.SUBJECT]: { label: string; subject: string };
  /** `editions`: Most published. `rating`: Top rated. */
  [routes.LIST]: { kind: RankingKind };
  /** `snapshot` is what the previous screen knows of the book, shown at once. */
  [routes.BOOK_DETAILS]: { workId: string; snapshot: Book };
  /** `name`, when the previous screen knows it, is shown while the profile loads. */
  [routes.AUTHOR_PROFILE]: { authorId: string; name?: string };
  /** A copy of the applied filters: the draft. */
  [routes.FILTERS]: { filters: SearchFilters };
};

/** Navigation of the root stack: `push`, `replace`, `goBack`, `navigate`. */
export type RootNavigation = StackNavigationProp<RootRoutes>;

/** Navigation of the tabs: `jumpTo`, `navigate` between tabs. */
export type TabsNavigation = TabNavigationProp<TabRoutes>;

/** The `route` prop of a screen. `params` is optional when the route can take no params. */
export type ScreenRoute<Routes extends object, Name extends keyof Routes> = {
  key: string;
  name: Name;
} & (undefined extends Routes[Name]
  ? { params?: Routes[Name] }
  : { params: Routes[Name] });

/** Props of a root stack screen. */
export interface RootScreenProps<Name extends keyof RootRoutes> {
  route: ScreenRoute<RootRoutes, Name>;
  navigation: StackNavigationProp<RootRoutes, Name>;
}

/**
 * Props of a tab screen. To push a stacked screen from a tab, use `useRootNavigation()`: a tab
 * screen's navigation also has the root stack's actions (React Navigation hands the parent's
 * actions to nested screens).
 */
export interface TabScreenProps<Name extends keyof TabRoutes> {
  route: ScreenRoute<TabRoutes, Name>;
  navigation: TabNavigationProp<TabRoutes, Name>;
}
