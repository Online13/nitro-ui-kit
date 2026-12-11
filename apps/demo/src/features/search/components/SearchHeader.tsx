import type { Ref } from 'react';
import { View, type ViewProps } from 'nitro-ui-renderer';
import { icons } from '../../../assets/icons';
import { spacing, useTheme } from '../../../lib/theme/theme';
import { Chip } from '../../../lib/ui/chip';
import { Icon } from '../../../lib/ui/icon';
import { IconButton } from '../../../lib/ui/icon-button';
import { Input, type InputHandle } from '../../../lib/ui/input';
import { activeFilters } from '../utils/filters';
import type { SearchFilters } from '../../../types/search';

export interface SearchHeaderProps {
  /** The field's handle: `focus()`, `blur()`. */
  inputRef?: Ref<InputHandle>;
  query: string;
  onChangeQuery: (text: string) => void;
  /** The applied filters: one removable chip per active filter (subject, language, years). */
  filters: SearchFilters;
  /** Called with the filters without the removed chip's filter. */
  onChangeFilters: (filters: SearchFilters) => void;
  /** The round filters button: opens Filters and sort. */
  onPressFilters: () => void;
  /** Default: 'Title or author'. */
  placeholder?: string;
  /** Merged into the header layout. It has the screen margin on both sides. */
  layout?: ViewProps['layout'];
}

/**
 * The top of Search: the pill search field with its search icon, the round filters button, and the
 * active filters as chips with a close icon.
 */
export function SearchHeader({
  inputRef,
  query,
  onChangeQuery,
  filters,
  onChangeFilters,
  onPressFilters,
  placeholder = 'Title or author',
  layout,
}: SearchHeaderProps) {
  const theme = useTheme();
  const chips = activeFilters(filters);
  return (
    <View
      layout={{
        flexDirection: 'column',
        gap: spacing.md,
        paddingHorizontal: spacing.screen,
        ...layout,
      }}
    >
      <View
        layout={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
      >
        <View layout={{ flex: 1 }}>
          <Input
            ref={inputRef}
            variant="outline"
            leading={<Icon source={icons.search} color={theme.text} />}
            placeholder={placeholder}
            value={query}
            onChangeText={onChangeQuery}
          />
        </View>
        <IconButton
          icon={icons.sliders}
          onPress={onPressFilters}
          size="big"
          color={theme.onPrimary}
          background={theme.primary}
        />
      </View>
      {chips.length > 0 && (
        <View
          layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
        >
          {chips.map((chip) => (
            <Chip
              key={chip.key}
              label={chip.label}
              variant="filled"
              removeIcon={icons.close}
              onRemove={() => onChangeFilters(chip.without)}
            />
          ))}
        </View>
      )}
    </View>
  );
}
