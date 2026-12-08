import type { ImageProps } from 'nitro-ui-renderer';

/**
 * An icon: a native image or a bundled image (`import icon from './icon.svg'`), or an SF Symbol.
 * SF Symbols exist on iOS only: pick one source per platform with `Platform.select` (`nitro-ui-core`).
 */
export type IconSource =
  | NonNullable<ImageProps['image']>
  | {
      /** The SF Symbol's name, for example `'magnifyingglass'`. iOS only. */
      sfSymbol: string;
    };

/**
 * `Omit` applied to each member of a union. NitroUI's `TextProps` is a union (the iOS renderer
 * decides the allowed `numberOfLines`), and a plain `Omit` would merge its members.
 */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;
