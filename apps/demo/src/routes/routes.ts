/**
 * The name of every route. Use these constants everywhere: the navigators, the route types and
 * the navigation calls. Never write a route name as a string.
 */
export const routes = {
  // Root stack
  SPLASH: 'Splash',
  ONBOARDING: 'Onboarding',
  TABS: 'Tabs',
  SUBJECT: 'Subject',
  LIST: 'List',
  BOOK_DETAILS: 'BookDetails',
  AUTHOR_PROFILE: 'AuthorProfile',
  FILTERS: 'Filters',
  // Tabs
  DISCOVER: 'Discover',
  EXPLORE: 'Explore',
  SEARCH: 'Search',
  FAVORITES: 'Favorites',
} as const;
