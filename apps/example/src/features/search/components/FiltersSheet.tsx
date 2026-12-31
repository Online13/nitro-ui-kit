import { useState, type Ref } from 'react';
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer';
import {
  BottomSheet,
  BottomSheetBackdrop,
  BottomSheetContent,
  BottomSheetHandle,
  useBottomSheet,
  type BottomSheetRef,
} from '../../../lib/ui/bottom-sheet';
import { ChipGroup, type ChipOption } from '../../../lib/ui/chip-group';
import { IconButton } from '../../../lib/ui/icon-button';
import { RangeSlider } from '../../../lib/ui/range-slider';
import { Title } from '../../../lib/ui/title';
import { filterSubjects } from '../../../utils/genres';
import { icons } from '../../../assets/icons';
import { spacing } from '../../../lib/theme/theme';
import { FilterSection } from './FilterSection';
import { FiltersFooter } from './FiltersFooter';
import {
  YEAR_MAX,
  YEAR_MIN,
  yearBounds,
  yearRange,
  yearRangeLabel,
} from '../utils/years';
import { defaultSearchFilters, languageOptions } from '../utils/filters';
import { applySearchFilters, getSearchFilters } from '../utils/searchState';
import type { SearchFilters, SearchLanguage } from '../../../types/search';

/** "All" is the `null` language: any language. */
type LanguageChoice = SearchLanguage | 'all';

const subjectChips: readonly ChipOption<string>[] = filterSubjects.map(
  (genre) => ({ value: genre.subject, label: genre.label }),
);

const languageChips: readonly ChipOption<LanguageChoice>[] = [
  { value: 'all', label: 'All' },
  ...languageOptions,
];

export interface FiltersSheetProps {
  /** `open()` and `close()`. */
  ref?: Ref<BottomSheetRef>;
}

/**
 * The filters of Search, in a BottomSheet above it: subject, edition language and first
 * publication year. The sort is in the summary of the results.
 */
export function FiltersSheet({ ref }: FiltersSheetProps) {
  return (
    <BottomSheet ref={ref}>
      <BottomSheetBackdrop />
      <BottomSheetContent>
        <FiltersForm />
      </BottomSheetContent>
    </BottomSheet>
  );
}

/**
 * The content of the sheet. It edits a draft, a copy of the applied filters: the sheet mounts it on
 * each opening, so the draft starts from them each time. `X` and a drag down close without
 * applying, `Reset` puts the default filters back in the draft, and `Show results` applies the
 * draft and closes the sheet. Search then restarts at page 1.
 */
function FiltersForm() {
  const { close } = useBottomSheet();
  const [draft, setDraft] = useState<SearchFilters>(getSearchFilters);

  const update = (change: Partial<SearchFilters>) =>
    setDraft((current) => ({ ...current, ...change }));

  const apply = () => {
    applySearchFilters(draft);
    close();
  };

  return (
    <>
      {/* The title is in the handle: a drag on it moves the sheet too. */}
      <BottomSheetHandle>
        <View
          layout={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            paddingLeft: spacing.screen,
            paddingRight: spacing.md,
          }}
        >
          <Title>Filters</Title>
          <IconButton icon={icons.close} onPress={close} />
        </View>
      </BottomSheetHandle>

      {/* As tall as the filters, and scrolls when the sheet has less room. */}
      <ScrollView
        layout={{ flex: 0, flexShrink: 1 }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <ScrollViewContent
          layout={{
            gap: spacing.xl,
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.md,
            paddingBottom: spacing.lg,
          }}
        >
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

          <FilterSection
            label="First publication year"
            value={yearRangeLabel(draft.yearFrom, draft.yearTo)}
          >
            {/* A thumb at an end is an open bound. */}
            <RangeSlider
              min={YEAR_MIN}
              max={YEAR_MAX}
              step={1}
              value={yearRange(draft.yearFrom, draft.yearTo)}
              onChange={(range) => update(yearBounds(range))}
            />
          </FilterSection>
        </ScrollViewContent>
      </ScrollView>

      <FiltersFooter
        // The sort is not in the sheet: Reset keeps it.
        onReset={() => update({ ...defaultSearchFilters, sort: draft.sort })}
        onApply={apply}
      />
    </>
  );
}
