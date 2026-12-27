import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../lib/theme/theme';
import { Button, ButtonText } from '../lib/ui/button';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/ui/tabs';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { toOptions } from '../utils/options';

type Shelf = 'reading' | 'to-read' | 'finished' | 'abandoned';
const shelves: readonly { value: Shelf; label: string; books: string }[] = [
  {
    value: 'reading',
    label: 'Reading',
    books: 'Treasure Island, The Secret Garden',
  },
  { value: 'to-read', label: 'To read', books: 'Moby-Dick, Middlemarch' },
  { value: 'finished', label: 'Finished', books: 'Emma, Dracula, Persuasion' },
  { value: 'abandoned', label: 'Abandoned', books: 'Ulysses' },
];

const countValues = ['2', '3', '4'] as const;
type Count = (typeof countValues)[number];
const countOptions = toOptions(countValues);

type BookSection = 'about' | 'chapters' | 'reviews';

/** A panel with a state of its own: it starts again at 0 each time its tab is selected. */
function CounterPanel() {
  const [count, setCount] = useState(0);
  return (
    <View layout={{ gap: spacing.sm, alignItems: 'flex-start' }}>
      <Text variant="secondary">{`Pressed ${count} times since this panel was mounted.`}</Text>
      <Button
        variant="outline"
        size="small"
        onPress={() => setCount((current) => current + 1)}
      >
        <ButtonText>Press</ButtonText>
      </Button>
    </View>
  );
}

/**
 * The Tabs screen: two to four tabs, a disabled tab, the states of the bar, a long label, and the
 * panels, of which only the selected one is mounted.
 */
export function TabsScreen() {
  const [shelf, setShelf] = useState<Shelf>('reading');
  const [count, setCount] = useState<Count>('3');
  const [flags, setFlags] = useState({ 'disabled (last tab)': false });
  const [section, setSection] = useState<BookSection>('about');
  const [long, setLong] = useState('short');
  const [mounted, setMounted] = useState('counter');

  const shown = shelves.slice(0, Number(count));
  const last = shown[shown.length - 1];
  const disableLast = flags['disabled (last tab)'];

  return (
    <DemoScreen
      title="Tabs"
      description="A bar of tabs that share its width, and the panel of the selected tab. The line under the selected tab slides to the next one."
    >
      <Playground
        align="stretch"
        result={`value: ${shelf}`}
        controls={
          <>
            <Control label="Number of TabsTrigger">
              <SegmentedControl
                options={countOptions}
                value={count}
                onChange={(next) => {
                  setCount(next);
                  // The selected tab stays one of the tabs shown.
                  const kept = shelves.slice(0, Number(next));
                  if (!kept.some((option) => option.value === shelf)) {
                    setShelf('reading');
                  }
                }}
              />
            </Control>
            <Control label="TabsTrigger">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Tabs value={shelf} onChange={setShelf} layout={{ gap: spacing.md }}>
          <TabsList>
            {shown.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                disabled={disableLast && option === last}
              >
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {shown.map((option) => (
            <TabsContent key={option.value} value={option.value}>
              <Text variant="secondary">{option.books}</Text>
            </TabsContent>
          ))}
        </Tabs>
      </Playground>

      <Section title="States">
        <Control label="First tab selected">
          <Preview>
            <Tabs value="about" onChange={() => {}}>
              <TabsList>
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="chapters">Chapters</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>
            </Tabs>
          </Preview>
        </Control>
        <Control label="Last tab disabled: dimmed, takes no press">
          <Preview>
            <Tabs value="about" onChange={() => {}}>
              <TabsList>
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="chapters">Chapters</TabsTrigger>
                <TabsTrigger value="reviews" disabled>
                  Reviews
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </Preview>
        </Control>
        <Control label="No TabsTrigger has the value: no line">
          <Preview>
            <Tabs value="none" onChange={() => {}}>
              <TabsList>
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="chapters">Chapters</TabsTrigger>
              </TabsList>
            </Tabs>
          </Preview>
        </Control>
      </Section>

      <Section
        title="Panels"
        description="TabsContent shows the panel of its value. Only the selected panel is mounted."
      >
        <Control label="A panel per tab">
          <Preview result={`value: ${section}`}>
            <Tabs
              value={section}
              onChange={setSection}
              layout={{ gap: spacing.md }}
            >
              <TabsList>
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="chapters">Chapters</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>
              <TabsContent value="about" layout={{ gap: spacing.xs }}>
                <Text variant="strong">Treasure Island</Text>
                <Text variant="secondary">
                  Robert Louis Stevenson, 1883. A boy, a map and a ship of
                  pirates.
                </Text>
              </TabsContent>
              <TabsContent value="chapters" layout={{ gap: spacing.xs }}>
                <Text>1. The Old Sea-dog at the Admiral Benbow</Text>
                <Text>2. Black Dog Appears and Disappears</Text>
                <Text>3. The Black Spot</Text>
              </TabsContent>
              <TabsContent value="reviews">
                <Text variant="secondary">No review yet.</Text>
              </TabsContent>
            </Tabs>
          </Preview>
        </Control>
        <Control label="Press the button, change tab and come back: the count starts again">
          <Preview>
            <Tabs
              value={mounted}
              onChange={setMounted}
              layout={{ gap: spacing.md }}
            >
              <TabsList>
                <TabsTrigger value="counter">Counter</TabsTrigger>
                <TabsTrigger value="other">Other</TabsTrigger>
              </TabsList>
              <TabsContent value="counter">
                <CounterPanel />
              </TabsContent>
              <TabsContent value="other">
                <Text variant="secondary">The counter panel is unmounted.</Text>
              </TabsContent>
            </Tabs>
          </Preview>
        </Control>
      </Section>

      <Section
        title="Edge cases"
        description="The tabs share the width of the bar, whatever their labels."
      >
        <Control label="A long label is cut">
          <Preview result={`value: ${long}`}>
            <Tabs value={long} onChange={setLong}>
              <TabsList>
                <TabsTrigger value="short">Short</TabsTrigger>
                <TabsTrigger value="long">
                  A label much too long for its tab
                </TabsTrigger>
                <TabsTrigger value="end">End</TabsTrigger>
              </TabsList>
            </Tabs>
          </Preview>
        </Control>
        <Control label="layout of a TabsTrigger, here height: 60 on the first one">
          <Preview>
            <Tabs value={long} onChange={setLong}>
              <TabsList layout={{ alignItems: 'flex-end' }}>
                <TabsTrigger value="short" layout={{ height: 60 }}>
                  Short
                </TabsTrigger>
                <TabsTrigger value="end">End</TabsTrigger>
              </TabsList>
            </Tabs>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
