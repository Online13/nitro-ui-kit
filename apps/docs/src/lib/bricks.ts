// The ASCII bricks of the landing page, `[=====]`: the wall under the hero (src/pages/index.astro)
// and the rows between its sections (src/components/home-sections.astro).

/** A generator of numbers from 0 to 1, the same at every build for one seed. */
export function sequence(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Empty bricks of several lengths, with a space between them, over exactly `width` characters. */
export function emptyBricks(width: number, next: () => number) {
  let text = '';
  while (width - text.length >= 6) {
    const left = width - text.length;
    // A brick is 5 to 13 characters. The last one takes what is left, when it is short enough.
    const size = left <= 14 ? left : 5 + Math.floor(next() * 9);
    // What a brick leaves must hold a space and another brick, or nothing.
    const fitted = left - size > 0 && left - size < 6 ? size - 6 : size;
    text += `[${'='.repeat(Math.max(fitted, 3) - 2)}]`;
    if (width - text.length > 0) text += ' ';
  }
  return text.padEnd(width);
}
