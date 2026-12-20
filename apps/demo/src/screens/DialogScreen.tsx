import { useRef, useState } from 'react';
import { Image, View } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Dialog,
  DialogActions,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useDialog,
  type DialogRef,
} from '../lib/ui/dialog';
import { Field, FieldLabel } from '../lib/ui/field';
import { Input } from '../lib/ui/input';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import treasureIsland from '../assets/images/treasure-island.jpg';
import { radius, sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const backOptions = toOptions(['close', 'block'] as const);
type BackBehavior = (typeof backOptions)[number]['value'];

/** Narrower than the default `maxWidth` of the panel. */
const narrowWidth = sizes.hitTarget * 6;

/** Height of the picture of a dialog. */
const pictureHeight = sizes.hitTarget * 4;

const terms = Array.from(
  { length: 14 },
  (_, index) =>
    `${index + 1}. The library lends each book for three weeks. A book can be kept for three more weeks when no other reader asked for it.`,
);

/** A form as the content of a dialog: it holds its own state, and closes the dialog with `useDialog()`. */
function RenameForm({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => void;
}) {
  const { close } = useDialog();
  const [value, setValue] = useState(name);
  return (
    <>
      <DialogTitle>Rename the list</DialogTitle>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input placeholder="Name" value={value} onChangeText={setValue} />
      </Field>
      <DialogActions>
        <Button variant="ghost" onPress={close}>
          <ButtonText>Cancel</ButtonText>
        </Button>
        <Button
          disabled={value.trim() === ''}
          onPress={() => {
            onRename(value.trim());
            close();
          }}
        >
          <ButtonText>Save</ButtonText>
        </Button>
      </DialogActions>
    </>
  );
}

/** The Dialog screen: backBehavior and the parts, a confirmation, a form, an answer to give, long content and edge cases. */
export function DialogScreen() {
  const theme = useTheme();
  const [backBehavior, setBackBehavior] = useState<BackBehavior>('close');
  const [flags, setFlags] = useState({
    DialogTitle: true,
    DialogDescription: true,
  });
  const [events, setEvents] = useState<readonly string[]>([]);
  const add = (event: string) => setEvents((current) => [...current, event]);
  const [deleted, setDeleted] = useState('Nothing answered yet.');
  const [name, setName] = useState('Summer reading');
  const [answer, setAnswer] = useState('Nothing answered yet.');

  const playground = useRef<DialogRef>(null);
  const confirmation = useRef<DialogRef>(null);
  const form = useRef<DialogRef>(null);
  const required = useRef<DialogRef>(null);
  const styled = useRef<DialogRef>(null);
  const picture = useRef<DialogRef>(null);
  const own = useRef<DialogRef>(null);
  const long = useRef<DialogRef>(null);
  const labels = useRef<DialogRef>(null);
  const narrow = useRef<DialogRef>(null);
  const first = useRef<DialogRef>(null);
  const second = useRef<DialogRef>(null);

  return (
    <DemoScreen
      title="Dialog"
      description="Panel above the whole app that asks for an answer or a short input. A ref opens and closes it."
    >
      <Playground
        result={events.length === 0 ? 'No event yet.' : events.join(' → ')}
        controls={
          <>
            <Control label="backBehavior, for the back action and a press beside the dialog">
              <SegmentedControl
                options={backOptions}
                value={backBehavior}
                onChange={setBackBehavior}
              />
            </Control>
            <Control label="Parts above DialogActions">
              <FlagChips flags={flags} onChange={setFlags} />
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
          <ButtonText>Open the dialog</ButtonText>
        </Button>
        <Dialog
          ref={playground}
          backBehavior={backBehavior}
          onShow={() => add('onShow')}
          onDismiss={() => add('onDismiss')}
        >
          <DialogBackdrop />
          <DialogContent>
            {flags.DialogTitle && (
              <DialogTitle>Keep the book longer?</DialogTitle>
            )}
            {flags.DialogDescription && (
              <DialogDescription>
                You can keep it for three more weeks. The new date is January
                14.
              </DialogDescription>
            )}
            <DialogActions>
              <Button
                variant="ghost"
                onPress={() => {
                  add('Not now');
                  playground.current?.close();
                }}
              >
                <ButtonText>Not now</ButtonText>
              </Button>
              <Button
                onPress={() => {
                  add('Keep it');
                  playground.current?.close();
                }}
              >
                <ButtonText>Keep it</ButtonText>
              </Button>
            </DialogActions>
          </DialogContent>
        </Dialog>
      </Playground>

      <Section
        title="Confirmation"
        description="A title, a description, and a destructive action next to the way out."
      >
        <Preview align="center" result={deleted}>
          <Button
            variant="contained"
            color="destructive"
            onPress={() => confirmation.current?.open()}
          >
            <ButtonText>Delete the list</ButtonText>
          </Button>
          <Dialog ref={confirmation}>
            <DialogBackdrop />
            <DialogContent>
              <DialogTitle>Delete this list?</DialogTitle>
              <DialogDescription>
                The 12 books in it stay in your library.
              </DialogDescription>
              <DialogActions>
                <Button
                  variant="ghost"
                  onPress={() => {
                    setDeleted('Canceled.');
                    confirmation.current?.close();
                  }}
                >
                  <ButtonText>Cancel</ButtonText>
                </Button>
                <Button
                  color="destructive"
                  onPress={() => {
                    setDeleted('Deleted.');
                    confirmation.current?.close();
                  }}
                >
                  <ButtonText>Delete</ButtonText>
                </Button>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </Preview>
      </Section>

      <Section
        title="In a form"
        description="The dialog stays above the keyboard. The form holds its state and closes the dialog with useDialog(): a name that was not saved is lost."
      >
        <Preview align="center" result={`List: ${name}`}>
          <Button variant="contained" onPress={() => form.current?.open()}>
            <ButtonText>Rename the list</ButtonText>
          </Button>
          <Dialog ref={form}>
            <DialogBackdrop />
            <DialogContent>
              <RenameForm name={name} onRename={setName} />
            </DialogContent>
          </Dialog>
        </Preview>
      </Section>

      <Section
        title="Needs an answer"
        description='backBehavior="block": only the buttons close it.'
      >
        <Preview align="center" result={answer}>
          <Button variant="contained" onPress={() => required.current?.open()}>
            <ButtonText>Open</ButtonText>
          </Button>
          <Dialog ref={required} backBehavior="block">
            <DialogBackdrop />
            <DialogContent>
              <DialogTitle>Which copy do you keep?</DialogTitle>
              <DialogDescription>
                This list was changed on two devices.
              </DialogDescription>
              <DialogActions>
                <Button
                  variant="contained"
                  onPress={() => {
                    setAnswer('Kept: the other device.');
                    required.current?.close();
                  }}
                >
                  <ButtonText>Other device</ButtonText>
                </Button>
                <Button
                  onPress={() => {
                    setAnswer('Kept: this device.');
                    required.current?.close();
                  }}
                >
                  <ButtonText>This device</ButtonText>
                </Button>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </Preview>
      </Section>

      <Section
        title="Look"
        description="DialogContent takes the style and the layout of the panel, and DialogBackdrop sets what covers the screen."
      >
        <Control label="style on DialogContent, and DialogBackdrop transparent">
          <Preview align="center">
            <Button variant="contained" onPress={() => styled.current?.open()}>
              <ButtonText>Open with a style</ButtonText>
            </Button>
            <Dialog ref={styled}>
              <DialogBackdrop transparent />
              <DialogContent
                layout={{ padding: spacing.lg, borderWidth: sizes.hairline }}
                style={{
                  background: theme.background,
                  borderColor: theme.accent,
                  cornerRadius: radius.sm,
                }}
              >
                <DialogTitle>Another panel</DialogTitle>
                <DialogActions>
                  <Button onPress={() => styled.current?.close()}>
                    <ButtonText>Close it</ButtonText>
                  </Button>
                </DialogActions>
              </DialogContent>
            </Dialog>
          </Preview>
        </Control>
        <Control label="layout={{ padding: 0 }}: a picture up to the edges">
          <Preview align="center">
            <Button variant="contained" onPress={() => picture.current?.open()}>
              <ButtonText>Open with a picture</ButtonText>
            </Button>
            <Dialog ref={picture}>
              <DialogBackdrop />
              <DialogContent layout={{ padding: 0, gap: 0 }}>
                {/* The frame cuts what the picture has above and below its height. */}
                <View layout={{ height: pictureHeight, overflow: 'hidden' }}>
                  <Image
                    image={treasureIsland}
                    resizeMode="cover"
                    layout={{ width: '100%', height: '100%' }}
                  />
                </View>
                <View layout={{ gap: spacing.md, padding: spacing.xl }}>
                  <DialogTitle>Treasure Island</DialogTitle>
                  <DialogActions>
                    <Button onPress={() => picture.current?.close()}>
                      <ButtonText>Close it</ButtonText>
                    </Button>
                  </DialogActions>
                </View>
              </DialogContent>
            </Dialog>
          </Preview>
        </Control>
        <Control label="A view of your own in place of DialogContent, and DialogBackdrop color">
          <Preview align="center">
            <Button variant="contained" onPress={() => own.current?.open()}>
              <ButtonText>Open your own view</ButtonText>
            </Button>
            <Dialog ref={own}>
              <DialogBackdrop color={theme.accent} />
              <View
                layout={{
                  flex: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: spacing.lg,
                }}
              >
                <Text color="onAccent">No panel, and a full color behind</Text>
                <Button onPress={() => own.current?.close()}>
                  <ButtonText>Close it</ButtonText>
                </Button>
              </View>
            </Dialog>
          </Preview>
        </Control>
      </Section>

      <Section title="Edge cases">
        <Control label="Content taller than the screen: it scrolls, the actions at its end">
          <Preview align="center">
            <Button variant="contained" onPress={() => long.current?.open()}>
              <ButtonText>Open the terms</ButtonText>
            </Button>
            <Dialog ref={long}>
              <DialogBackdrop />
              <DialogContent>
                <DialogTitle>Terms of the library</DialogTitle>
                {terms.map((term) => (
                  <Text key={term} variant="secondary">
                    {term}
                  </Text>
                ))}
                <DialogActions>
                  <Button onPress={() => long.current?.close()}>
                    <ButtonText>Agree</ButtonText>
                  </Button>
                </DialogActions>
              </DialogContent>
            </Dialog>
          </Preview>
        </Control>
        <Control label="Labels too long for one row: DialogActions wraps">
          <Preview align="center">
            <Button variant="contained" onPress={() => labels.current?.open()}>
              <ButtonText>Open with long labels</ButtonText>
            </Button>
            <Dialog ref={labels}>
              <DialogBackdrop />
              <DialogContent>
                <DialogTitle>
                  Twenty Thousand Leagues Under the Seas is already in two lists
                </DialogTitle>
                <DialogActions>
                  <Button
                    variant="ghost"
                    onPress={() => labels.current?.close()}
                  >
                    <ButtonText>Leave it where it is</ButtonText>
                  </Button>
                  <Button onPress={() => labels.current?.close()}>
                    <ButtonText>Add it to this list too</ButtonText>
                  </Button>
                </DialogActions>
              </DialogContent>
            </Dialog>
          </Preview>
        </Control>
        <Control label="layout={{ maxWidth: 264 }} on DialogContent: a narrower panel">
          <Preview align="center">
            <Button variant="contained" onPress={() => narrow.current?.open()}>
              <ButtonText>Open a narrow dialog</ButtonText>
            </Button>
            <Dialog ref={narrow}>
              <DialogBackdrop />
              <DialogContent layout={{ maxWidth: narrowWidth }}>
                <DialogTitle>Book returned</DialogTitle>
                <DialogActions>
                  <Button onPress={() => narrow.current?.close()}>
                    <ButtonText>OK</ButtonText>
                  </Button>
                </DialogActions>
              </DialogContent>
            </Dialog>
          </Preview>
        </Control>
        <Control label="A dialog opened from another one">
          <Preview align="center">
            <Button variant="contained" onPress={() => first.current?.open()}>
              <ButtonText>Open two dialogs</ButtonText>
            </Button>
            <Dialog ref={first}>
              <DialogBackdrop />
              <DialogContent>
                <DialogTitle>Edit the list</DialogTitle>
                <DialogDescription>
                  The button “Delete it” opens a second dialog above this one.
                </DialogDescription>
                <DialogActions>
                  <Button
                    variant="ghost"
                    onPress={() => first.current?.close()}
                  >
                    <ButtonText>Close</ButtonText>
                  </Button>
                  <Button
                    color="destructive"
                    onPress={() => second.current?.open()}
                  >
                    <ButtonText>Delete it</ButtonText>
                  </Button>
                </DialogActions>
                <Dialog ref={second}>
                  <DialogBackdrop />
                  <DialogContent>
                    <DialogTitle>Delete this list?</DialogTitle>
                    <DialogActions>
                      <Button onPress={() => second.current?.close()}>
                        <ButtonText>Back to the first one</ButtonText>
                      </Button>
                    </DialogActions>
                  </DialogContent>
                </Dialog>
              </DialogContent>
            </Dialog>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
