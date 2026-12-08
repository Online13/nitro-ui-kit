/**
 * `Omit` applied to each member of a union. NitroUI's `TextProps` is a union (the iOS renderer
 * decides the allowed `numberOfLines`), and a plain `Omit` would merge its members.
 */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;
