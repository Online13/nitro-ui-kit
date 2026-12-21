import { useRef, useState } from 'react';
import { useNavigation } from 'nitro-ui-navigation';
import { Image } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Dialog,
  DialogActions,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
  type DialogRef,
} from '../lib/ui/dialog';
import { IconButton } from '../lib/ui/icon-button';
import { Input } from '../lib/ui/input';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../lib/ui/item';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { snackbar } from '../lib/ui/snackbar';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Result } from '../components/atoms/Result';
import { Row } from '../components/atoms/Row';
import { icons } from '../assets/icons';
import { appSnackbar } from '../features/snackbars/app-snackbar';
import { shelf, useShelf, type Book } from '../features/snackbars/shelf';
import { usePressLog } from '../hooks/usePressLog';
import { sizes } from '../lib/theme/theme';
import { routes } from '../routes/route-names';
import type { RootNavigation } from '../routes/types';
import { toOptions } from '../utils/options';

const durationOptions = toOptions([
  '1000',
  '4000',
  '8000',
  'Infinity',
] as const);
type Duration = (typeof durationOptions)[number]['value'];

const offsetOptions = toOptions(['0', '50', '200'] as const);
type Offset = (typeof offsetOptions)[number]['value'];

/** Removes a book at once. "Undo" puts it back. */
function removeBook(book: Book) {
  shelf.remove(book);
  snackbar.show({
    message: `${book.title} removed`,
    action: { label: 'Undo', onPress: () => shelf.restore(book) },
  });
}

/** The Snackbar screen: the options, an undo, types of snackbars, a replacement, the keyboard, above a dialog and a tab bar, and edge cases. */
export function SnackbarScreen() {
  const navigation = useNavigation<RootNavigation>();
  const [duration, setDuration] = useState<Duration>('4000');
  const [offset, setOffset] = useState<Offset>('0');
  const [flags, setFlags] = useState({ action: true, swipeToClose: true });
  const [count, setCount] = useState(0);
  const last = useRef<number>(undefined);
  const action = usePressLog();
  const longAction = usePressLog();
  const behind = usePressLog();
  const books = useShelf();
  const [note, setNote] = useState('');
  const dialog = useRef<DialogRef>(null);

  return (
    <DemoScreen
      title="Snackbar"
      description="A short message at the bottom of the screen, with an action on what just happened. Any code can show one with snackbar.show()."
    >
      <Playground
        result={action.result}
        controls={
          <>
            <Control label="duration, in milliseconds">
              <SegmentedControl
                options={durationOptions}
                value={duration}
                onChange={setDuration}
              />
            </Control>
            <Control label="offset, in points above the bottom safe area">
              <SegmentedControl
                options={offsetOptions}
                value={offset}
                onChange={setOffset}
              />
            </Control>
            <Control label="Swipe a snackbar down to close it">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Row>
          <Button
            onPress={() => {
              const next = count + 1;
              setCount(next);
              last.current = snackbar.show(
                {
                  message: `Message archived (${next})`,
                  action: flags.action
                    ? { label: 'Undo', onPress: action.press('Undo') }
                    : undefined,
                },
                {
                  duration: Number(duration),
                  offset: Number(offset),
                  swipeToClose: flags.swipeToClose,
                },
              );
            }}
          >
            <ButtonText>Show a snackbar</ButtonText>
          </Button>
          <Button
            variant="contained"
            onPress={() => {
              if (last.current !== undefined) snackbar.close(last.current);
            }}
          >
            <ButtonText>Close the last</ButtonText>
          </Button>
        </Row>
      </Playground>

      <Section
        title="Undo"
        description="The book is removed at once. The action is a function in the data of the snackbar, that puts it back."
      >
        {books.length > 0 && (
          <ItemGroup>
            {books.map((book) => (
              <Item key={book.title}>
                <ItemMedia variant="image">
                  <Image
                    image={book.cover}
                    resizeMode="cover"
                    layout={{ width: sizes.hitTarget, height: sizes.hitTarget }}
                  />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{book.title}</ItemTitle>
                  <ItemDescription>{book.author}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <IconButton
                    icon={icons.trash}
                    onPress={() => removeBook(book)}
                  />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        )}
        <Result>{`Books on the shelf: ${books.length}`}</Result>
        <Row>
          <Button variant="contained" onPress={shelf.restoreAll}>
            <ButtonText>Put all the books back</ButtonText>
          </Button>
        </Row>
      </Section>

      <Section
        title="Types"
        description="createSnackbar({ component }): one component of the app draws each snackbar, from the type key of its data."
      >
        <Preview align="center" result={`Books on the shelf: ${books.length}`}>
          <Button
            variant="contained"
            disabled={books.length === 0}
            onPress={() => {
              const book = books[0];
              if (book === undefined) return;
              shelf.remove(book);
              appSnackbar.show({
                type: 'removed',
                book,
                onUndo: () => shelf.restore(book),
              });
            }}
          >
            <ButtonText>Remove the first book</ButtonText>
          </Button>
          <Button
            variant="contained"
            onPress={() =>
              appSnackbar.show(
                { type: 'offline' },
                { duration: Infinity, swipeToClose: false },
              )
            }
          >
            <ButtonText>Go offline</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="Replacement"
        description="There is one snackbar at a time: a new one replaces the one on the screen."
      >
        <Preview align="center">
          <Button
            variant="contained"
            onPress={() => {
              snackbar.show({ message: 'First: it leaves after one second' });
              setTimeout(() => snackbar.show({ message: 'Second' }), 1000);
            }}
          >
            <ButtonText>Show two snackbars</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="Keyboard"
        description="The snackbar is above the keyboard, and follows it when it opens or closes."
      >
        <Preview>
          <Button
            variant="contained"
            onPress={() =>
              snackbar.show({ message: 'Note saved' }, { duration: 8000 })
            }
          >
            <ButtonText>Save the note</ButtonText>
          </Button>
          <Input placeholder="Note" value={note} onChangeText={setNote} />
        </Preview>
      </Section>

      <Section
        title="Above a dialog"
        description="A snackbar is above what is open when it comes."
      >
        <Preview align="center">
          <Button variant="contained" onPress={() => dialog.current?.open()}>
            <ButtonText>Open a dialog</ButtonText>
          </Button>
          <Button
            variant="contained"
            onPress={() => {
              snackbar.show({ message: 'Under the dialog' });
              // Once the snackbar is on the screen: in the same press, the dialog would open first.
              setTimeout(() => dialog.current?.open(), 500);
            }}
          >
            <ButtonText>Show one, then open it</ButtonText>
          </Button>
          <Dialog ref={dialog}>
            <DialogBackdrop />
            <DialogContent>
              <DialogTitle>Share the list</DialogTitle>
              <DialogDescription>
                Anyone with the link can read it.
              </DialogDescription>
              <DialogActions>
                <Button variant="ghost" onPress={() => dialog.current?.close()}>
                  <ButtonText>Done</ButtonText>
                </Button>
                <Button
                  onPress={() => snackbar.show({ message: 'Link copied' })}
                >
                  <ButtonText>Copy the link</ButtonText>
                </Button>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </Preview>
      </Section>

      <Section
        title="Above a tab bar"
        description="A screen with tabs gives the height of the bar in offset."
      >
        <Preview align="center">
          <Button
            variant="contained"
            onPress={() => navigation.push(routes.SNACKBAR_TABS)}
          >
            <ButtonText>Open the tabs</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="A long message wraps beside its action">
          <Preview align="center" result={longAction.result}>
            <Button
              variant="contained"
              onPress={() =>
                snackbar.show({
                  message:
                    'Twenty Thousand Leagues Under the Seas was removed from your two lists and from your favorites.',
                  action: {
                    label: 'Put it back',
                    onPress: longAction.press('Put it back'),
                  },
                })
              }
            >
              <ButtonText>Show a long message</ButtonText>
            </Button>
          </Preview>
        </Control>
        <Control label="The screen stays usable while a snackbar is shown">
          <Preview align="center" result={behind.result}>
            <Button variant="contained" onPress={behind.press('The button')}>
              <ButtonText>Press me</ButtonText>
            </Button>
          </Preview>
        </Control>
        <Control label="Undo still works on Home: come back to see the book">
          <Preview
            align="center"
            result={`Books on the shelf: ${books.length}`}
          >
            <Button
              variant="contained"
              disabled={books.length === 0}
              onPress={() => {
                const book = books[0];
                if (book === undefined) return;
                removeBook(book);
                navigation.goBack();
              }}
            >
              <ButtonText>Remove a book and go back</ButtonText>
            </Button>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
