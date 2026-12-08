import type { StackNavigationProp } from 'nitro-ui-navigation';

/** Routes of the demo stack: Library (home screen) to Detail. */
export type Routes = {
  Library: undefined;
  Detail: { bookId: string };
};

export type Navigation = StackNavigationProp<Routes>;
