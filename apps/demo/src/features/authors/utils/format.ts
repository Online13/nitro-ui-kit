import { yearOf } from '../../../utils/format';

/**
 * Initials of a name, for the `Avatar` fallback: the first letter of the first and last words.
 * "Frank Herbert" gives "FH", "J. R. R. Tolkien" gives "JT", "Homer" gives "H".
 */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((word) => word !== '');
  const first = words[0];
  if (first === undefined) return '';
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return [first, last]
    .filter((word): word is string => word !== undefined)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

/**
 * The years of an author's life, from the free-text dates: "1920 – 1986", "Born 1920" when there
 * is no death year, "Died 1986" when there is no birth year, `undefined` when there is no year.
 */
export function lifeYears(
  birthDate: string | undefined,
  deathDate: string | undefined,
): string | undefined {
  const born = yearOf(birthDate);
  const died = yearOf(deathDate);
  if (born !== undefined && died !== undefined) return `${born} – ${died}`;
  if (born !== undefined) return `Born ${born}`;
  if (died !== undefined) return `Died ${died}`;
  return undefined;
}
