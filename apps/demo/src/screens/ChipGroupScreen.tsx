import { useState } from 'react';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';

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

/** The ChipGroup screen: a required choice, deselectable, and the variant and size of the chips. */
export function ChipGroupScreen() {
  const [genre, setGenre] = useState<Genre>('all');
  const [filter, setFilter] = useState<Genre | null>(null);
  const [language, setLanguage] = useState<Language>('english');
  const [big, setBig] = useState<Language | null>('french');

  return (
    <DemoScreen
      title="ChipGroup"
      description="Single-choice group of chips, in a wrapping row."
    >
      <Example
        caption="A value is always selected: pressing the selected chip does nothing"
        result={`Selected: ${genre}`}
      >
        <ChipGroup options={genres} value={genre} onChange={setGenre} />
      </Example>

      <Example
        caption="deselectable: pressing the selected chip clears the choice"
        result={`Selected: ${filter ?? 'none (null)'}`}
      >
        <ChipGroup
          options={genres}
          value={filter}
          onChange={setFilter}
          deselectable
        />
      </Example>

      <Example
        caption={'variant="filled": every chip of the group'}
        result={`Selected: ${language}`}
      >
        <ChipGroup
          options={languages}
          value={language}
          onChange={setLanguage}
          variant="filled"
        />
      </Example>

      <Example
        caption={'size="big" variant="filled" deselectable'}
        result={`Selected: ${big ?? 'none (null)'}`}
      >
        <ChipGroup
          options={languages}
          value={big}
          onChange={setBig}
          size="big"
          variant="filled"
          deselectable
        />
      </Example>
    </DemoScreen>
  );
}
