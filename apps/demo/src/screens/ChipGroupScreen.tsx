import { useState } from 'react';
import type { ChipSize, ChipVariant } from '../lib/ui/chip';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { Field, FieldDescription, FieldLabel } from '../lib/ui/field';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { toOptions } from '../utils/options';

type Genre = 'all' | 'fiction' | 'poetry' | 'history' | 'science' | 'travel';

const genres: readonly ChipOption<Genre>[] = [
  { value: 'all', label: 'All' },
  { value: 'fiction', label: 'Fiction' },
  { value: 'poetry', label: 'Poetry' },
  { value: 'history', label: 'History' },
  { value: 'science', label: 'Science' },
  { value: 'travel', label: 'Travel' },
];

type Language = 'english' | 'french' | 'spanish';

const languages: readonly ChipOption<Language>[] = [
  { value: 'english', label: 'English' },
  { value: 'french', label: 'French' },
  { value: 'spanish', label: 'Spanish' },
];

const variantOptions = toOptions<ChipVariant>(['outline', 'filled']);
const sizeOptions = toOptions<ChipSize>(['medium', 'large']);

/** The ChipGroup screen: a required choice, deselectable, and the variant and size of the chips. */
export function ChipGroupScreen() {
  const [genre, setGenre] = useState<Genre | null>('all');
  const [variant, setVariant] = useState<ChipVariant>('outline');
  const [size, setSize] = useState<ChipSize>('medium');
  const [flags, setFlags] = useState({
    deselectable: false,
    disabled: false,
  });
  const [language, setLanguage] = useState<Language>('english');

  return (
    <DemoScreen
      title="ChipGroup"
      description="Single-choice group of chips, in a wrapping row."
    >
      <Playground
        align="stretch"
        result={`Selected: ${genre ?? 'none (null)'}`}
        controls={
          <>
            <Control label="variant: every chip of the group">
              <SegmentedControl
                options={variantOptions}
                value={variant}
                onChange={setVariant}
              />
            </Control>
            <Control label="size">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control
              label={
                flags.deselectable
                  ? 'Pressing the selected chip clears the choice'
                  : 'A value is always selected: pressing the selected chip does nothing'
              }
            >
              <FlagChips
                flags={flags}
                onChange={(next) => {
                  setFlags(next);
                  // A required choice has a value.
                  if (!next.deselectable) setGenre((value) => value ?? 'all');
                }}
              />
            </Control>
          </>
        }
      >
        {flags.deselectable ? (
          <ChipGroup
            options={genres}
            value={genre}
            onChange={setGenre}
            variant={variant}
            size={size}
            disabled={flags.disabled}
            deselectable
          />
        ) : (
          <ChipGroup
            options={genres}
            value={genre ?? 'all'}
            onChange={setGenre}
            variant={variant}
            size={size}
            disabled={flags.disabled}
          />
        )}
      </Playground>

      <Section
        title="In a form"
        description="In a Field, with a label and a description."
      >
        <Preview result={`Selected: ${language}`}>
          <Field>
            <FieldLabel>Language</FieldLabel>
            <ChipGroup
              options={languages}
              value={language}
              onChange={setLanguage}
              variant="filled"
            />
            <FieldDescription>The language you read in.</FieldDescription>
          </Field>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the row, here justifyContent: 'center'."
      >
        <Preview>
          <ChipGroup
            options={languages}
            value={language}
            onChange={setLanguage}
            layout={{ justifyContent: 'center' }}
          />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
