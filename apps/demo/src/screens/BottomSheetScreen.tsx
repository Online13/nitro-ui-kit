import { useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import {
  BottomSheet,
  BottomSheetBackdrop,
  BottomSheetContent,
  BottomSheetFloating,
  BottomSheetHandle,
  BottomSheetPage,
  BottomSheetStack,
  useBottomSheet,
  useBottomSheetStack,
  type BottomSheetContentProps,
  type BottomSheetRef,
} from '../lib/ui/bottom-sheet';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Dialog,
  DialogActions,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  type DialogRef,
} from '../lib/ui/dialog';
import { Divider } from '../lib/ui/divider';
import { Field, FieldLabel } from '../lib/ui/field';
import { IconButton } from '../lib/ui/icon-button';
import { Input } from '../lib/ui/input';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '../lib/ui/item';
import { Radio } from '../lib/ui/radio';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Row } from '../components/atoms/Row';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { icons } from '../assets/icons';
import { radius, sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const backOptions = toOptions(['close', 'block'] as const);
type BackBehavior = (typeof backOptions)[number]['value'];

const heightOptions = toOptions(['content', '30%, 60%, 90%'] as const);
type Heights = (typeof heightOptions)[number]['value'];

const threeHeights = ['30%', '60%', '90%'];
const placeHeights = [120, '45%', '90%'];
const contentOrTall = ['content', '90%'];
const halfOrTall = ['50%', '90%'];

const keyboardBehaviors = ['interactive', 'extend', 'none'] as const;

/** Milliseconds before the sheet of an edge case closes, or opens again. */
const closeDelay = 3000;
const reopenDelay = 100;

const shelves = ['Reading', 'Want to read', 'Finished'];

const places = Array.from({ length: 30 }, (_, index) => `Library ${index + 1}`);

const terms = Array.from(
  { length: 20 },
  (_, index) =>
    `${index + 1}. The library lends each book for three weeks. A book can be kept for three more weeks when no other reader asked for it.`,
);

/** The content of a sheet with the screen padding: the panel has none of its own. */
function SheetBody({ children }: { children: ReactNode }) {
  return (
    <View
      layout={{
        gap: spacing.md,
        paddingHorizontal: spacing.screen,
        paddingBottom: spacing.lg,
      }}
    >
      {children}
    </View>
  );
}

/** Rows that scroll. As tall as them, and shorter when the sheet has less room. */
function ScrollingRows({ rows }: { rows: readonly string[] }) {
  return (
    <ScrollView
      layout={{ flex: 0, flexShrink: 1 }}
      contentInsetAdjustmentBehavior="never"
    >
      <ScrollViewContent>
        {rows.map((row, index) => (
          <Item key={row}>
            <ItemContent>
              <ItemTitle>{row}</ItemTitle>
              <ItemDescription>
                {index === rows.length - 1
                  ? 'The last row'
                  : `Row ${index + 1} of ${rows.length}`}
              </ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </ScrollViewContent>
    </ScrollView>
  );
}

/** Closes the sheet it is in, with `useBottomSheet()`. */
function CloseButton({ label = 'Close' }: { label?: string }) {
  const { close } = useBottomSheet();
  return (
    <Button variant="outline" onPress={close}>
      <ButtonText>{label}</ButtonText>
    </Button>
  );
}

/** A title fixed above the sheet, under the top safe area. */
function FixedTitle({ children }: { children: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{
        position: 'absolute',
        top: insets.top + spacing.md,
        left: spacing.screen,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      }}
      style={{ background: theme.surface, cornerRadius: radius.sm }}
    >
      <Title>{children}</Title>
    </View>
  );
}

/** A round close button, above the panel. */
function FloatingClose() {
  const theme = useTheme();
  const { close } = useBottomSheet();
  return (
    <BottomSheetFloating>
      <IconButton
        icon={icons.close}
        background={theme.surface}
        onPress={close}
      />
    </BottomSheetFloating>
  );
}

/** A form that holds its own state: a name that was not saved is lost. */
function RenameForm({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => void;
}) {
  const { close } = useBottomSheet();
  const [value, setValue] = useState(name);
  return (
    <SheetBody>
      <Title>Rename the list</Title>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input placeholder="Name" value={value} onChangeText={setValue} />
      </Field>
      <Button
        disabled={value.trim() === ''}
        onPress={() => {
          onRename(value.trim());
          close();
        }}
      >
        <ButtonText>Save</ButtonText>
      </Button>
    </SheetBody>
  );
}

/** One `keyboardBehavior`: a button, and a sheet with an input. */
function KeyboardCase({
  behavior,
  name,
  onRename,
}: {
  behavior: NonNullable<BottomSheetContentProps['keyboardBehavior']>;
  name: string;
  onRename: (name: string) => void;
}) {
  const sheet = useRef<BottomSheetRef>(null);
  return (
    <>
      <Button variant="outline" onPress={() => sheet.current?.open()}>
        <ButtonText>{`Rename, ${behavior}`}</ButtonText>
      </Button>
      <BottomSheet ref={sheet}>
        <BottomSheetBackdrop />
        <FloatingClose />
        <BottomSheetContent
          keyboardBehavior={behavior}
          snapPoints={contentOrTall}
        >
          <BottomSheetHandle />
          <RenameForm name={name} onRename={onRename} />
        </BottomSheetContent>
      </BottomSheet>
    </>
  );
}

/** The content of a sheet that changes its height while it is open. */
function GrowingList() {
  const [count, setCount] = useState(2);
  return (
    <SheetBody>
      <Title>{`${count} books`}</Title>
      <Row>
        <Button variant="outline" onPress={() => setCount(count + 1)}>
          <ButtonText>Add a book</ButtonText>
        </Button>
        <Button
          variant="outline"
          disabled={count === 0}
          onPress={() => setCount(count - 1)}
        >
          <ButtonText>Remove a book</ButtonText>
        </Button>
      </Row>
      {Array.from({ length: count }, (_, index) => (
        <Text key={index}>{`Book ${index + 1}`}</Text>
      ))}
    </SheetBody>
  );
}

/** The title of a page, and a button that goes back: they fade with the page. */
function PageHeader({ title }: { title: string }) {
  const { pop } = useBottomSheetStack();
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.screen,
        paddingBottom: spacing.sm,
      }}
    >
      <Button variant="outline" size="small" onPress={pop}>
        <ButtonText>Back</ButtonText>
      </Button>
      <Title>{title}</Title>
    </View>
  );
}

/** A page with an input: the keyboard opens in a stack. */
function RenamePage({
  title,
  onRename,
}: {
  title: string;
  onRename: (title: string) => void;
}) {
  const { pop } = useBottomSheetStack();
  const [value, setValue] = useState(title);
  return (
    <>
      <PageHeader title="Rename" />
      <SheetBody>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input placeholder="Title" value={value} onChangeText={setValue} />
        </Field>
        <Button
          disabled={value.trim() === ''}
          onPress={() => {
            onRename(value.trim());
            pop();
          }}
        >
          <ButtonText>Save the title</ButtonText>
        </Button>
      </SheetBody>
    </>
  );
}

/**
 * The first step: its choice is its own state, kept while the next page is shown. It also gives
 * it to the screen, for the next step.
 */
function ShelfStep({ onChoose }: { onChoose: (shelf: string) => void }) {
  const [chosen, setChosen] = useState<string>();
  return (
    <View layout={{ paddingBottom: spacing.lg }}>
      {shelves.map((label) => (
        <Item
          key={label}
          onPress={() => {
            setChosen(label);
            onChoose(label);
          }}
        >
          <ItemContent>
            <ItemTitle>{label}</ItemTitle>
          </ItemContent>
          <ItemActions>
            <Radio selected={chosen === label} />
          </ItemActions>
        </Item>
      ))}
    </View>
  );
}

/** Above the stack: it stays in place while the pages fade. */
function StepTitle() {
  const { page } = useBottomSheetStack();
  return (
    <View
      layout={{ paddingHorizontal: spacing.screen, paddingBottom: spacing.sm }}
    >
      <Title>{page === 'shelf' ? 'Step 1 of 2' : 'Step 2 of 2'}</Title>
    </View>
  );
}

/** In `BottomSheetFloating`: they move with the panel, and stay in place while the pages fade. */
function StepActions({ canGoOn }: { canGoOn: boolean }) {
  const { page, canGoBack, push, pop } = useBottomSheetStack();
  return (
    <View layout={{ flexDirection: 'row', gap: spacing.sm }}>
      {canGoBack && (
        <Button size="small" onPress={pop}>
          <ButtonText>Previous step</ButtonText>
        </Button>
      )}
      {page === 'shelf' && (
        <Button
          size="small"
          disabled={!canGoOn}
          onPress={() => push('confirm')}
        >
          <ButtonText>Next step</ButtonText>
        </Button>
      )}
    </View>
  );
}

/** The BottomSheet screen: heights, the parts, views outside the panel, the app behind, the keyboard and edge cases. */
export function BottomSheetScreen() {
  const theme = useTheme();
  const [backBehavior, setBackBehavior] = useState<BackBehavior>('close');
  const [heights, setHeights] = useState<Heights>('content');
  const [props, setProps] = useState({ detached: false });
  const [parts, setParts] = useState({
    BottomSheetBackdrop: true,
    BottomSheetFloating: false,
  });
  const [events, setEvents] = useState<readonly string[]>([]);
  const add = (event: string) => setEvents((current) => [...current, event]);
  const [action, setAction] = useState('Nothing chosen yet.');
  const [settled, setSettled] = useState('onIndexChange: not called yet.');
  const [index, setIndex] = useState(1);
  const [shelf, setShelf] = useState('Nothing chosen yet.');
  const [place, setPlace] = useState(0);
  const [presses, setPresses] = useState(0);
  const [answer, setAnswer] = useState('Nothing answered yet.');
  const [name, setName] = useState('Summer reading');
  const [book, setBook] = useState('Treasure Island');
  const [bookAction, setBookAction] = useState('Nothing chosen yet.');
  const [stepShelf, setStepShelf] = useState<string>();
  const [moved, setMoved] = useState('Not moved yet.');

  const playground = useRef<BottomSheetRef>(null);
  const actions = useRef<BottomSheetRef>(null);
  const three = useRef<BottomSheetRef>(null);
  const controlled = useRef<BottomSheetRef>(null);
  const mixed = useRef<BottomSheetRef>(null);
  const outside = useRef<BottomSheetRef>(null);
  const behind = useRef<BottomSheetRef>(null);
  const detached = useRef<BottomSheetRef>(null);
  const required = useRef<BottomSheetRef>(null);
  const long = useRef<BottomSheetRef>(null);
  const longThree = useRef<BottomSheetRef>(null);
  const growing = useRef<BottomSheetRef>(null);
  const styled = useRef<BottomSheetRef>(null);
  const timed = useRef<BottomSheetRef>(null);
  const reopened = useRef<BottomSheetRef>(null);
  const first = useRef<BottomSheetRef>(null);
  const second = useRef<BottomSheetRef>(null);
  const dialog = useRef<DialogRef>(null);
  const options = useRef<BottomSheetRef>(null);
  const steps = useRef<BottomSheetRef>(null);

  return (
    <DemoScreen
      title="BottomSheet"
      description="Panel that slides up from the bottom of the screen, above the whole app. A drag on its handle closes it or takes it to another height."
    >
      <Playground
        result={events.length === 0 ? 'No event yet.' : events.join(' → ')}
        controls={
          <>
            <Control label="snapPoints">
              <SegmentedControl
                options={heightOptions}
                value={heights}
                onChange={setHeights}
              />
            </Control>
            <Control label="backBehavior, for a drag down, a press on the backdrop and the back action">
              <SegmentedControl
                options={backOptions}
                value={backBehavior}
                onChange={setBackBehavior}
              />
            </Control>
            <Control label="Props of BottomSheetContent">
              <FlagChips flags={props} onChange={setProps} />
            </Control>
            <Control label="Parts beside BottomSheetContent">
              <FlagChips flags={parts} onChange={setParts} />
            </Control>
          </>
        }
      >
        <Button
          onPress={() => {
            setEvents(['open()']);
            playground.current?.open();
          }}
        >
          <ButtonText>Open the sheet</ButtonText>
        </Button>
        <BottomSheet
          ref={playground}
          backBehavior={backBehavior}
          onShow={() => add('onShow')}
          onDismiss={() => add('onDismiss')}
        >
          {parts.BottomSheetBackdrop && <BottomSheetBackdrop />}
          {parts.BottomSheetFloating && <FloatingClose />}
          <BottomSheetContent
            snapPoints={heights === 'content' ? undefined : threeHeights}
            detached={props.detached}
            onIndexChange={(next) => add(`onIndexChange(${next})`)}
          >
            <BottomSheetHandle />
            <SheetBody>
              <Title>Treasure Island</Title>
              <Text variant="secondary">
                Robert Louis Stevenson, 1883. On the shelf: Reading.
              </Text>
              <CloseButton />
            </SheetBody>
          </BottomSheetContent>
        </BottomSheet>
      </Playground>

      <Section
        title="Heights"
        description="snapPoints gives the heights the sheet rests at. A drag past the last one slows down."
      >
        <Control label="snapPoints not set: the height of the content">
          <Preview align="center" result={action}>
            <Button variant="outline" onPress={() => actions.current?.open()}>
              <ButtonText>Open the actions</ButtonText>
            </Button>
            <BottomSheet ref={actions}>
              <BottomSheetBackdrop />
              <BottomSheetContent>
                <BottomSheetHandle />
                {['Share', 'Rename', 'Delete'].map((label) => (
                  <Item
                    key={label}
                    onPress={() => {
                      setAction(`${label}.`);
                      actions.current?.close();
                    }}
                  >
                    <ItemContent>
                      <ItemTitle>{label}</ItemTitle>
                    </ItemContent>
                  </Item>
                ))}
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="snapPoints={['30%', '60%', '90%']}, and onIndexChange">
          <Preview align="center" result={settled}>
            <Button variant="outline" onPress={() => three.current?.open()}>
              <ButtonText>Open three heights</ButtonText>
            </Button>
            <BottomSheet ref={three}>
              <BottomSheetBackdrop />
              <BottomSheetContent
                snapPoints={threeHeights}
                onIndexChange={(next) => setSettled(`onIndexChange(${next})`)}
              >
                <BottomSheetHandle />
                <SheetBody>
                  <Title>{settled}</Title>
                  <CloseButton />
                </SheetBody>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="index={index} and onIndexChange={setIndex}: the buttons and the drag set the same value">
          <Preview align="center" result={`index: ${index}`}>
            <Button
              variant="outline"
              onPress={() => controlled.current?.open()}
            >
              <ButtonText>Open with an index</ButtonText>
            </Button>
            <BottomSheet ref={controlled}>
              <BottomSheetBackdrop />
              <BottomSheetContent
                snapPoints={threeHeights}
                index={index}
                onIndexChange={setIndex}
              >
                <BottomSheetHandle />
                <SheetBody>
                  <Title>{`index: ${index}`}</Title>
                  <Row>
                    {threeHeights.map((height, next) => (
                      <Button
                        key={height}
                        variant="outline"
                        onPress={() => setIndex(next)}
                      >
                        <ButtonText>{`Go to ${next}`}</ButtonText>
                      </Button>
                    ))}
                  </Row>
                </SheetBody>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="snapPoints={['content', '90%']}">
          <Preview align="center">
            <Button variant="outline" onPress={() => mixed.current?.open()}>
              <ButtonText>Open content and 90%</ButtonText>
            </Button>
            <BottomSheet ref={mixed}>
              <BottomSheetBackdrop />
              <BottomSheetContent snapPoints={contentOrTall}>
                <BottomSheetHandle />
                <GrowingList />
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
      </Section>

      <Section
        title="Pages"
        description="BottomSheetStack: a press goes to another page, in the same sheet. The content fades, and the height of the sheet moves to the one of the new page."
      >
        <Control label="sheet.current?.push(name) from the first page, pop() of useBottomSheetStack from the others. Details has snapPoints={['50%', '90%']}">
          <Preview align="center" result={`${book}. ${bookAction}`}>
            <Button variant="outline" onPress={() => options.current?.open()}>
              <ButtonText>Open the book options</ButtonText>
            </Button>
            <BottomSheet ref={options}>
              <BottomSheetBackdrop />
              <BottomSheetContent>
                <BottomSheetHandle />
                <BottomSheetStack initialPage="options">
                  <BottomSheetPage name="options">
                    <View
                      layout={{
                        paddingHorizontal: spacing.screen,
                        paddingBottom: spacing.sm,
                      }}
                    >
                      <Title>{book}</Title>
                    </View>
                    {[
                      { page: 'move', label: 'Move to a shelf' },
                      { page: 'rename', label: 'Rename the book' },
                      { page: 'details', label: 'Read the details' },
                    ].map(({ page, label }) => (
                      <Item
                        key={page}
                        onPress={() => options.current?.push(page)}
                      >
                        <ItemContent>
                          <ItemTitle>{label}</ItemTitle>
                        </ItemContent>
                      </Item>
                    ))}
                    <View layout={{ height: spacing.lg }} />
                  </BottomSheetPage>
                  <BottomSheetPage name="move">
                    <PageHeader title="Move to" />
                    {shelves.map((label) => (
                      <Item
                        key={label}
                        onPress={() => {
                          setBookAction(`Moved to ${label}.`);
                          options.current?.close();
                        }}
                      >
                        <ItemContent>
                          <ItemTitle>{label}</ItemTitle>
                        </ItemContent>
                      </Item>
                    ))}
                    <View layout={{ height: spacing.lg }} />
                  </BottomSheetPage>
                  <BottomSheetPage name="rename">
                    <RenamePage
                      title={book}
                      onRename={(title) => {
                        setBook(title);
                        setBookAction('Renamed.');
                      }}
                    />
                  </BottomSheetPage>
                  <BottomSheetPage name="details" snapPoints={halfOrTall}>
                    <PageHeader title="Details" />
                    <ScrollView
                      layout={{ flex: 0, flexShrink: 1 }}
                      contentInsetAdjustmentBehavior="never"
                    >
                      <ScrollViewContent
                        layout={{
                          gap: spacing.md,
                          paddingHorizontal: spacing.screen,
                          paddingBottom: spacing.lg,
                        }}
                      >
                        {terms.map((term) => (
                          <Text key={term} variant="secondary">
                            {term}
                          </Text>
                        ))}
                      </ScrollViewContent>
                    </ScrollView>
                  </BottomSheetPage>
                </BottomSheetStack>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="detached, the actions in BottomSheetFloating and a title above BottomSheetStack: they stay in place while the pages fade">
          <Preview align="center" result={moved}>
            <Button
              variant="outline"
              onPress={() => {
                setStepShelf(undefined);
                steps.current?.open();
              }}
            >
              <ButtonText>Move in two steps</ButtonText>
            </Button>
            <BottomSheet ref={steps}>
              <BottomSheetBackdrop />
              <BottomSheetFloating>
                <StepActions canGoOn={stepShelf !== undefined} />
              </BottomSheetFloating>
              <BottomSheetContent detached>
                <BottomSheetHandle />
                <StepTitle />
                <BottomSheetStack initialPage="shelf">
                  <BottomSheetPage name="shelf">
                    <ShelfStep onChoose={setStepShelf} />
                  </BottomSheetPage>
                  <BottomSheetPage name="confirm">
                    <SheetBody>
                      <Text variant="secondary">
                        {`Treasure Island goes to ${stepShelf ?? 'no shelf'}.`}
                      </Text>
                      <Button
                        onPress={() => {
                          setMoved(`Moved to ${stepShelf}.`);
                          steps.current?.close();
                        }}
                      >
                        <ButtonText>Move the book</ButtonText>
                      </Button>
                    </SheetBody>
                  </BottomSheetPage>
                </BottomSheetStack>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
      </Section>

      <Section
        title="Outside the panel"
        description="The title is a child of BottomSheet: it stays in place. The button is in BottomSheetFloating: it moves with the panel."
      >
        <Preview align="center" result={shelf}>
          <Button variant="outline" onPress={() => outside.current?.open()}>
            <ButtonText>Choose a shelf</ButtonText>
          </Button>
          <BottomSheet ref={outside}>
            <BottomSheetBackdrop />
            <FixedTitle>Choose a shelf</FixedTitle>
            <FloatingClose />
            <BottomSheetContent snapPoints={contentOrTall}>
              <BottomSheetHandle />
              {shelves.map((label) => (
                <Item
                  key={label}
                  onPress={() => {
                    setShelf(`On the shelf: ${label}`);
                    outside.current?.close();
                  }}
                >
                  <ItemContent>
                    <ItemTitle>{label}</ItemTitle>
                  </ItemContent>
                </Item>
              ))}
            </BottomSheetContent>
          </BottomSheet>
        </Preview>
      </Section>

      <Section
        title="App behind"
        description="No BottomSheetBackdrop: this screen scrolls and its buttons work while the sheet is open."
      >
        <Preview align="center" result={`Pressed ${presses} times`}>
          <Button variant="outline" onPress={() => behind.current?.open()}>
            <ButtonText>Open the places</ButtonText>
          </Button>
          <Button variant="outline" onPress={() => setPresses(presses + 1)}>
            <ButtonText>Press behind the sheet</ButtonText>
          </Button>
          <BottomSheet ref={behind} backBehavior="block">
            <BottomSheetContent
              snapPoints={placeHeights}
              index={place}
              onIndexChange={setPlace}
              layout={{ borderWidth: sizes.hairline }}
              style={{ borderColor: theme.border }}
            >
              <BottomSheetHandle>
                <View
                  layout={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: spacing.screen,
                    paddingBottom: spacing.sm,
                  }}
                >
                  <Title>30 places</Title>
                  <IconButton
                    icon={icons.close}
                    onPress={() => behind.current?.close()}
                  />
                </View>
              </BottomSheetHandle>
              <ScrollingRows rows={places} />
            </BottomSheetContent>
          </BottomSheet>
        </Preview>
      </Section>

      <Section
        title="Detached"
        description="detached: the panel floats above the bottom edge, with its four corners rounded."
      >
        <Preview align="center">
          <Button variant="outline" onPress={() => detached.current?.open()}>
            <ButtonText>Open a detached sheet</ButtonText>
          </Button>
          <BottomSheet ref={detached}>
            <BottomSheetBackdrop />
            <BottomSheetContent detached>
              <BottomSheetHandle />
              <SheetBody>
                <Title>Book returned</Title>
                <Text variant="secondary">
                  Treasure Island is back on its shelf.
                </Text>
                <CloseButton label="OK" />
              </SheetBody>
            </BottomSheetContent>
          </BottomSheet>
        </Preview>
      </Section>

      <Section
        title="Needs an answer"
        description='backBehavior="block": only the buttons close it. A drag down slows down, and the sheet goes back.'
      >
        <Preview align="center" result={answer}>
          <Button variant="outline" onPress={() => required.current?.open()}>
            <ButtonText>Ask the question</ButtonText>
          </Button>
          <BottomSheet ref={required} backBehavior="block">
            <BottomSheetBackdrop />
            <BottomSheetContent>
              <BottomSheetHandle />
              <SheetBody>
                <Title>Which copy do you keep?</Title>
                <Row>
                  {['This device', 'Other device'].map((label) => (
                    <Button
                      key={label}
                      variant="outline"
                      onPress={() => {
                        setAnswer(`Kept: ${label}.`);
                        required.current?.close();
                      }}
                    >
                      <ButtonText>{label}</ButtonText>
                    </Button>
                  ))}
                </Row>
              </SheetBody>
            </BottomSheetContent>
          </BottomSheet>
        </Preview>
      </Section>

      <Section
        title="Long content"
        description="In a ScrollView. Its last row can be reached at each height."
      >
        <Control label="snapPoints not set: the sheet stops at the top safe area">
          <Preview align="center">
            <Button variant="outline" onPress={() => long.current?.open()}>
              <ButtonText>Open the terms</ButtonText>
            </Button>
            <BottomSheet ref={long}>
              <BottomSheetBackdrop />
              <BottomSheetContent>
                <BottomSheetHandle />
                <ScrollView
                  layout={{ flex: 0, flexShrink: 1 }}
                  contentInsetAdjustmentBehavior="never"
                >
                  <ScrollViewContent
                    layout={{
                      gap: spacing.md,
                      paddingHorizontal: spacing.screen,
                      paddingBottom: spacing.lg,
                    }}
                  >
                    <Title>Terms of the library</Title>
                    {terms.map((term) => (
                      <Text key={term} variant="secondary">
                        {term}
                      </Text>
                    ))}
                    <CloseButton label="Agree" />
                  </ScrollViewContent>
                </ScrollView>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="snapPoints={['30%', '60%', '90%']}">
          <Preview align="center">
            <Button variant="outline" onPress={() => longThree.current?.open()}>
              <ButtonText>Open a long list</ButtonText>
            </Button>
            <BottomSheet ref={longThree}>
              <BottomSheetBackdrop />
              <BottomSheetContent snapPoints={threeHeights}>
                <BottomSheetHandle />
                <ScrollingRows rows={places} />
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
      </Section>

      <Section
        title="With the keyboard"
        description="keyboardBehavior, on a sheet with snapPoints={['content', '90%']}. The sheet goes back to its place when the keyboard closes."
      >
        <Preview align="center" result={`List: ${name}`}>
          {keyboardBehaviors.map((behavior) => (
            <KeyboardCase
              key={behavior}
              behavior={behavior}
              name={name}
              onRename={setName}
            />
          ))}
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="Content that changes its height while the sheet is open">
          <Preview align="center">
            <Button variant="outline" onPress={() => growing.current?.open()}>
              <ButtonText>Open a growing list</ButtonText>
            </Button>
            <BottomSheet ref={growing}>
              <BottomSheetBackdrop />
              <FloatingClose />
              <BottomSheetContent>
                <BottomSheetHandle />
                <GrowingList />
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="layout and style on BottomSheetContent, and BottomSheetBackdrop color">
          <Preview align="center">
            <Button variant="outline" onPress={() => styled.current?.open()}>
              <ButtonText>Open with a style</ButtonText>
            </Button>
            <BottomSheet ref={styled}>
              <BottomSheetBackdrop color={theme.accent} />
              <BottomSheetContent
                layout={{
                  gap: spacing.md,
                  paddingHorizontal: spacing.xl,
                  paddingBottom: spacing.xl,
                  borderWidth: sizes.hairline,
                }}
                style={{
                  background: theme.background,
                  borderColor: theme.accent,
                  cornerRadius: radius.sm,
                }}
              >
                <BottomSheetHandle />
                <Title>Another panel</Title>
                <CloseButton />
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="close() after 3 seconds: hold the handle until then">
          <Preview align="center">
            <Button
              variant="outline"
              onPress={() => {
                timed.current?.open();
                setTimeout(() => timed.current?.close(), closeDelay);
              }}
            >
              <ButtonText>Close during a drag</ButtonText>
            </Button>
            <BottomSheet ref={timed}>
              <BottomSheetBackdrop />
              <BottomSheetContent snapPoints={threeHeights}>
                <BottomSheetHandle />
                <SheetBody>
                  <Title>It closes by itself</Title>
                </SheetBody>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="open() during the exit">
          <Preview align="center">
            <Button variant="outline" onPress={() => reopened.current?.open()}>
              <ButtonText>Open and reopen</ButtonText>
            </Button>
            <BottomSheet ref={reopened}>
              <BottomSheetBackdrop />
              <FloatingClose />
              <BottomSheetContent>
                <BottomSheetHandle />
                <SheetBody>
                  <Title>It comes back from where it is</Title>
                  <Button
                    variant="outline"
                    onPress={() => {
                      reopened.current?.close();
                      setTimeout(() => reopened.current?.open(), reopenDelay);
                    }}
                  >
                    <ButtonText>Close, then open again</ButtonText>
                  </Button>
                </SheetBody>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
        <Control label="A second sheet and a dialog, opened from a sheet">
          <Preview align="center">
            <Button variant="outline" onPress={() => first.current?.open()}>
              <ButtonText>Open two sheets</ButtonText>
            </Button>
            <BottomSheet ref={first}>
              <BottomSheetBackdrop />
              <BottomSheetContent snapPoints={['60%']}>
                <BottomSheetHandle />
                <SheetBody>
                  <Title>Filters</Title>
                  <Divider />
                  <Button
                    variant="outline"
                    onPress={() => second.current?.open()}
                  >
                    <ButtonText>Sort by</ButtonText>
                  </Button>
                  <Button
                    variant="outline"
                    onPress={() => dialog.current?.open()}
                  >
                    <ButtonText>Reset the filters</ButtonText>
                  </Button>
                </SheetBody>
                <BottomSheet ref={second}>
                  <BottomSheetBackdrop />
                  <BottomSheetContent>
                    <BottomSheetHandle />
                    <SheetBody>
                      <Title>Sort by</Title>
                      <CloseButton label="Back to the filters" />
                    </SheetBody>
                  </BottomSheetContent>
                </BottomSheet>
                <Dialog ref={dialog}>
                  <DialogBackdrop />
                  <DialogContent>
                    <DialogTitle>Reset the filters?</DialogTitle>
                    <DialogActions>
                      <Button onPress={() => dialog.current?.close()}>
                        <ButtonText>Reset</ButtonText>
                      </Button>
                    </DialogActions>
                  </DialogContent>
                </Dialog>
              </BottomSheetContent>
            </BottomSheet>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
