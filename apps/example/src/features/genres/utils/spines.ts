import type { BookColorName } from '../../../lib/theme/theme';

/**
 * Geometry of the spine illustration of an Explore row, in points. The app theme has no token
 * for it, so it stays with the screen.
 */
export const spineGeometry = {
  width: 10,
  /** Space between two spines. */
  gap: 4,
  /** Corner radius of the top corners. */
  radius: 2,
  /** Clockwise rotation of the last spine, in degrees. */
  tilt: 12,
  /** Height of the tallest spine: the height of the illustration. */
  maxHeight: 44,
};

/** One spine: its book color and its height in points. */
export interface Spine {
  color: BookColorName;
  height: number;
}

/** The four spines of a genre, left to right. The last one is drawn tilted. */
export type SpineSet = readonly [Spine, Spine, Spine, Spine];

const fiction: SpineSet = [
  { color: 'blue', height: 44 },
  { color: 'ink', height: 34 },
  { color: 'pink', height: 40 },
  { color: 'yellow', height: 36 },
];

/** The spines of each genre, by catalog subject term, as in the mockup. */
const spinesBySubject: Record<string, SpineSet> = {
  fiction,
  fantasy: [
    { color: 'green', height: 36 },
    { color: 'yellow', height: 44 },
    { color: 'ink', height: 30 },
    { color: 'orange', height: 40 },
  ],
  romance: [
    { color: 'pink', height: 40 },
    { color: 'red', height: 32 },
    { color: 'plum', height: 44 },
    { color: 'lightBlue', height: 34 },
  ],
  history: [
    { color: 'wine', height: 44 },
    { color: 'stone', height: 40 },
    { color: 'indigo', height: 34 },
    { color: 'green', height: 38 },
  ],
  'science fiction': [
    { color: 'orange', height: 34 },
    { color: 'navy', height: 44 },
    { color: 'blue', height: 38 },
    { color: 'ink', height: 32 },
  ],
  mystery: [
    { color: 'ink', height: 42 },
    { color: 'yellow', height: 30 },
    { color: 'red', height: 38 },
    { color: 'indigo', height: 44 },
  ],
  poetry: [
    { color: 'lightBlue', height: 32 },
    { color: 'green', height: 40 },
    { color: 'pink', height: 44 },
    { color: 'wine', height: 36 },
  ],
  biography: [
    { color: 'indigo', height: 44 },
    { color: 'orange', height: 36 },
    { color: 'stone', height: 40 },
    { color: 'blue', height: 34 },
  ],
};

/** The spines of a subject. A subject without its own set gets the Fiction set. */
export function spinesOf(subject: string): SpineSet {
  return spinesBySubject[subject] ?? fiction;
}
