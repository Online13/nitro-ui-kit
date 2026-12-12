import { Button, ButtonText } from '../../../lib/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from '../../../lib/ui/empty-state';
import { spacing } from '../../../lib/theme/theme';
import { EmptyShelfIllustration } from './EmptyShelfIllustration';
import {
  type ActiveFilter,
  activeFilters,
  searchLanguageLabel,
} from '../utils/filters';
import type { SearchFilters } from '../../../types/search';

/** The remove actions, in display order, with their labels. */
const removeActions: readonly { key: ActiveFilter['key']; label: string }[] = [
  { key: 'language', label: 'Remove the language filter' },
  { key: 'subject', label: 'Remove the subject filter' },
  { key: 'years', label: 'Remove the year filter' },
];

/**
 * "Nothing matches “herbret dune” in French. Check the spelling or broaden your search." Without
 * text, the search ran on the filters only.
 */
function message(text: string, filters: SearchFilters): string {
  const language =
    filters.language === null
      ? ''
      : ` in ${searchLanguageLabel(filters.language)}`;
  if (text === '') {
    return `No book matches these filters${language}. Remove a filter to broaden your search.`;
  }
  return `Nothing matches “${text}”${language}. Check the spelling or broaden your search.`;
}

export interface NoResultsProps {
  /** The searched text, trimmed. Empty when the search ran on the filters only. */
  text: string;
  /** The applied filters. */
  filters: SearchFilters;
  /** Applies new filters: Search restarts. */
  onChangeFilters: (filters: SearchFilters) => void;
  /** Opens Explore. */
  onBrowseGenres: () => void;
}

/**
 * The No search results state: a successful search found zero books. One "Remove the … filter"
 * button per active filter, language first, as Search cannot tell which filter emptied the result.
 */
export function NoResults({
  text,
  filters,
  onChangeFilters,
  onBrowseGenres,
}: NoResultsProps) {
  const active = activeFilters(filters);
  const actions = removeActions.flatMap((action) => {
    const filter = active.find((item) => item.key === action.key);
    return filter === undefined ? [] : [{ ...action, without: filter.without }];
  });
  return (
    <EmptyState>
      <EmptyStateMedia>
        <EmptyShelfIllustration />
      </EmptyStateMedia>
      <EmptyStateTitle>No books found</EmptyStateTitle>
      <EmptyStateDescription>{message(text, filters)}</EmptyStateDescription>
      <EmptyStateActions>
        {actions.map((action) => (
          <Button
            key={action.key}
            onPress={() => onChangeFilters(action.without)}
            layout={{ paddingHorizontal: spacing.xl }}
          >
            <ButtonText>{action.label}</ButtonText>
          </Button>
        ))}
        <Button variant="link" color="accent" onPress={onBrowseGenres}>
          <ButtonText>Browse genres</ButtonText>
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
