/**
 * The options of a `ChipGroup` or a `SegmentedControl` from a list of values: the label of an
 * option is its value.
 */
export function toOptions<T extends string>(
  values: readonly T[],
): { value: T; label: T }[] {
  return values.map((value) => ({ value, label: value }));
}
