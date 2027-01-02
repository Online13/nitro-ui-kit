import {
  Select,
  SelectChevron,
  SelectItem,
  SelectItemCheck,
  SelectItemText,
  SelectMenu,
  SelectTrigger,
} from '../../../lib/ui/select';
import { Text } from '../../../lib/ui/text';
import { sizes, spacing, useTheme } from '../../../lib/theme/theme';
import { sortLabel, sortOptions } from '../utils/filters';
import type { SearchSort } from '../../../types/search';

/** Width of the menu: the trigger is narrower than the longest option. */
const menuWidth = sizes.hitTarget * 4; // 176

export interface SortSelectProps {
  value: SearchSort;
  /** Called with a sort that is not `value`. */
  onChange: (sort: SearchSort) => void;
}

/**
 * The sort of the results: "Sort: relevance" and a chevron, a light trigger with no field look,
 * that opens a menu of the sorts next to it.
 */
export function SortSelect({ value, onChange }: SortSelectProps) {
  const theme = useTheme();
  return (
    <Select value={value} onChange={onChange}>
      <SelectTrigger
        layout={{
          height: sizes.hitTarget,
          gap: spacing.xs,
          paddingHorizontal: 0,
          borderWidth: 0,
        }}
        // The colors of the screen: the text and the chevron alone.
        style={{ background: theme.background, borderColor: theme.background }}
      >
        <Text variant="secondary" numberOfLines={1} iosRenderer="core-text">
          {`Sort: ${sortLabel(value)}`}
        </Text>
        <SelectChevron />
      </SelectTrigger>
      <SelectMenu layout={{ width: menuWidth }}>
        {sortOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <SelectItemText>{option.label}</SelectItemText>
            <SelectItemCheck />
          </SelectItem>
        ))}
      </SelectMenu>
    </Select>
  );
}
