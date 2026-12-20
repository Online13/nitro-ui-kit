import { useRef, useState } from 'react';
import { useNavigation } from 'nitro-ui-navigation';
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
import { SegmentedControl } from '../lib/ui/segmented-control';
import { toast } from '../lib/ui/toast';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Row } from '../components/atoms/Row';
import { appToast } from '../features/toasts/app-toast';
import { usePressLog } from '../hooks/usePressLog';
import type { RootNavigation } from '../routes/types';
import { toOptions } from '../utils/options';

const durationOptions = toOptions([
  '1000',
  '3000',
  '6000',
  'Infinity',
] as const);
type Duration = (typeof durationOptions)[number]['value'];

/** Not a component: it shows a toast when its work is done, wherever the user is then. */
async function saveBook() {
  await new Promise<void>((resolve) => setTimeout(resolve, 1000));
  toast.show({ message: 'Book saved' });
}

/** The Toast screen: the options, types of toasts, several at once, a toast from a function, above a dialog, and edge cases. */
export function ToastScreen() {
  const navigation = useNavigation<RootNavigation>();
  const [duration, setDuration] = useState<Duration>('3000');
  const [flags, setFlags] = useState({ swipeToClose: true });
  const [count, setCount] = useState(0);
  const last = useRef<number>(undefined);
  const behind = usePressLog();
  const [upload, setUpload] = useState('Nothing sent yet.');
  const dialog = useRef<DialogRef>(null);

  return (
    <DemoScreen
      title="Toast"
      description="A short message above the app, that leaves by itself. Any code can show one with toast.show()."
    >
      <Playground
        controls={
          <>
            <Control label="duration, in milliseconds">
              <SegmentedControl
                options={durationOptions}
                value={duration}
                onChange={setDuration}
              />
            </Control>
            <Control label="Swipe a toast up to close it">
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
              last.current = toast.show(
                { message: `Link copied (${next})` },
                { duration: Number(duration), ...flags },
              );
            }}
          >
            <ButtonText>Show a toast</ButtonText>
          </Button>
          <Button
            variant="contained"
            onPress={() => {
              if (last.current !== undefined) toast.close(last.current);
            }}
          >
            <ButtonText>Close the last</ButtonText>
          </Button>
        </Row>
      </Playground>

      <Section
        title="Types"
        description="createToast({ component }): one component of the app draws each toast, from the type key of its data."
      >
        <Preview align="center" result={upload}>
          <Button
            variant="contained"
            onPress={() =>
              appToast.show({ type: 'favorite', title: 'Treasure Island' })
            }
          >
            <ButtonText>Add to favorites</ButtonText>
          </Button>
          <Button
            variant="contained"
            onPress={() =>
              appToast.show({
                type: 'message',
                from: 'Ada',
                text: 'The last chapter is the best one.',
              })
            }
          >
            <ButtonText>Receive a message</ButtonText>
          </Button>
          <Button
            variant="contained"
            onPress={() => {
              setUpload('Sending.');
              appToast.show(
                {
                  type: 'upload',
                  fileName: 'book.pdf',
                  onCancel: () => setUpload('Canceled.'),
                },
                { duration: Infinity, swipeToClose: false },
              );
            }}
          >
            <ButtonText>Send a file</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="Several"
        description="The newest one is at the top. There are three at most: a fourth one closes the oldest."
      >
        <Preview align="center">
          <Button
            variant="contained"
            onPress={() => {
              toast.show({ message: 'First: the oldest, it leaves' });
              toast.show({ message: 'Second' });
              toast.show({ message: 'Third' });
              setTimeout(() => toast.show({ message: 'Fourth' }), 1000);
            }}
          >
            <ButtonText>Show four toasts</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="From a function"
        description="show() needs no hook and no component: here, a function that saves for one second."
      >
        <Preview align="center">
          <Button variant="contained" onPress={saveBook}>
            <ButtonText>Save the book</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="Above a dialog"
        description="The toasts are above what is open when they come."
      >
        <Preview align="center">
          <Button variant="contained" onPress={() => dialog.current?.open()}>
            <ButtonText>Open a dialog</ButtonText>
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
                <Button onPress={() => toast.show({ message: 'Link copied' })}>
                  <ButtonText>Copy the link</ButtonText>
                </Button>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="A long message wraps">
          <Preview align="center">
            <Button
              variant="contained"
              onPress={() =>
                toast.show({
                  message:
                    'Twenty Thousand Leagues Under the Seas is already in two of your lists, so it was not added again.',
                })
              }
            >
              <ButtonText>Show a long message</ButtonText>
            </Button>
          </Preview>
        </Control>
        <Control label="The screen stays usable while a toast is shown">
          <Preview align="center" result={behind.result}>
            <Button variant="contained" onPress={behind.press('The button')}>
              <ButtonText>Press me</ButtonText>
            </Button>
          </Preview>
        </Control>
        <Control label="The toast stays when the screen is left">
          <Preview align="center">
            <Button
              variant="contained"
              onPress={() => {
                toast.show({ message: 'Still here, on Home' });
                navigation.goBack();
              }}
            >
              <ButtonText>Show it and go back</ButtonText>
            </Button>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
