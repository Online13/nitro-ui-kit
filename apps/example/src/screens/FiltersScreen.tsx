import { useState } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { AppBar, AppBarActions, AppBarTitle } from '../lib/ui/app-bar';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { Field, FieldError } from '../lib/ui/field';
import { IconButton } from '../lib/ui/icon-button';
import { Input } from '../lib/ui/input';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { filterSubjects } from '../utils/genres';
import { icons } from '../assets/icons';
import { spacing, useTheme } from '../lib/theme/theme';
import { FilterSection } from '../features/search/components/FilterSection';
import { FiltersFooter } from '../features/search/components/FiltersFooter';
import {
  isYearInput,
  parseYear,
  validateYears,
  yearText,
} from '../features/search/utils/years';
import {
  defaultSearchFilters,
  languageOptions,
  sortOptions,
} from '../features/search/utils/filters';
import type { RootScreenProps } from '../routes/types';
import { applySearchFilters } from '../features/search/utils/searchState';
import type { SearchFilters, SearchLanguage } from '../types/search';
import { routes } from '../routes/route-names';

/** "All" is the `null` language: any language. */
type LanguageChoice = SearchLanguage | 'all';

const subjectChips: readonly ChipOption<string>[] = filterSubjects.map(
  (genre) => ({ value: genre.subject, label: genre.label }),
);

const languageChips: readonly ChipOption<LanguageChoice>[] = [
  { value: 'all', label: 'All' },
  ...languageOptions,
];

/**
 * Filters and sort, pushed above Search. It edits a draft, a copy of the applied filters from the
 * route params. `X` closes without applying, `Reset` puts the defaults back in the draft, and
 * `Show results` applies the draft and goes back to Search, which restarts at page 1.
 */
export function FiltersScreen({
  route,
  navigation,
}: RootScreenProps<typeof routes.FILTERS>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  const initial = route.params.filters;

  // The year bounds are kept as the typed text; the other filters as their values.
  const [draft, setDraft] = useState<SearchFilters>(initial);
  const [fromText, setFromText] = useState(yearText(initial.yearFrom));
  const [toText, setToText] = useState(yearText(initial.yearTo));
  // The year errors show after a press on Show results with invalid years, then follow the edits.
  const [showErrors, setShowErrors] = useState(false);

  const errors = validateYears(fromText, toText);
  const invalid = errors.from !== undefined || errors.to !== undefined;

  const update = (change: Partial<SearchFilters>) =>
    setDraft((current) => ({ ...current, ...change }));

  const reset = () => {
    setDraft(defaultSearchFilters);
    setFromText('');
    setToText('');
    setShowErrors(false);
  };

  const apply = () => {
    if (invalid) {
      setShowErrors(true);
      return;
    }
    applySearchFilters({
      ...draft,
      yearFrom: parseYear(fromText),
      yearTo: parseYear(toText),
    });
    navigation.goBack();
  };

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar
        insetTop={insets.top}
        layout={{ paddingLeft: spacing.screen, paddingRight: spacing.md }}
      >
        <AppBarTitle size="medium">Filters and sort</AppBarTitle>
        <AppBarActions>
          <IconButton icon={icons.close} onPress={() => navigation.goBack()} />
        </AppBarActions>
      </AppBar>

      <ScrollView
        layout={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <ScrollViewContent
          layout={{
            gap: spacing.xl,
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.xl,
            paddingBottom: spacing.xl,
          }}
        >
          <FilterSection label="Sort by">
            <SegmentedControl
              options={sortOptions}
              value={draft.sort}
              onChange={(sort) => update({ sort })}
            />
          </FilterSection>

          <FilterSection label="Subject">
            <ChipGroup
              options={subjectChips}
              value={draft.subject}
              onChange={(subject) => update({ subject })}
              deselectable
              variant="filled"
              size="large"
            />
          </FilterSection>

          <FilterSection
            label="Edition language"
            helper="Keeps books that have an edition in this language."
          >
            <ChipGroup
              options={languageChips}
              value={draft.language ?? 'all'}
              // Pressing the selected language, or All, gives any language.
              onChange={(choice) =>
                update({
                  language: choice === null || choice === 'all' ? null : choice,
                })
              }
              deselectable
              variant="filled"
              size="large"
            />
          </FilterSection>

          <FilterSection label="First publication year">
            <View
              layout={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: spacing.md,
              }}
            >
              <Field layout={{ flex: 1 }}>
                <Input
                  variant="outline"
                  leading={<Text color="secondary">From</Text>}
                  placeholder="1900"
                  value={fromText}
                  // A rejected edit keeps the value: the Input puts the previous text back.
                  onChangeText={(text) => {
                    if (isYearInput(text)) setFromText(text);
                  }}
                  invalid={showErrors && errors.from !== undefined}
                />
                <FieldError>{showErrors ? errors.from : undefined}</FieldError>
              </Field>
              <Field layout={{ flex: 1 }}>
                <Input
                  variant="outline"
                  leading={<Text color="secondary">To</Text>}
                  placeholder="2026"
                  value={toText}
                  onChangeText={(text) => {
                    if (isYearInput(text)) setToText(text);
                  }}
                  invalid={showErrors && errors.to !== undefined}
                />
                <FieldError>{showErrors ? errors.to : undefined}</FieldError>
              </Field>
            </View>
          </FilterSection>
        </ScrollViewContent>
      </ScrollView>

      <FiltersFooter
        onReset={reset}
        onApply={apply}
        // Above the home indicator, and above the keyboard while a year field is focused.
        paddingBottom={Math.max(insets.bottom, spacing.lg) + keyboardInset}
      />
    </View>
  );
}
