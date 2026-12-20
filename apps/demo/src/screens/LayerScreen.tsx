import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  AnimationCurve,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
  type ViewRef,
} from 'nitro-ui-renderer';
import {
  Backdrop,
  Layer,
  useLayer,
  useLayerExit,
  type LayerBackBehavior,
  type LayerRef,
} from 'nitro-ui-layer';
import { Button, ButtonText } from '../lib/ui/button';
import { ChipGroup } from '../lib/ui/chip-group';
import { Input } from '../lib/ui/input';
import { Pressable } from '../lib/ui/pressable';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { usePressLog } from '../hooks/usePressLog';
import { motion, radius, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const backBehaviors = ['close', 'block', 'ignore'] as const;
const backOptions = toOptions(backBehaviors);

const backdrops = [
  'default',
  'color',
  'custom',
  'transparent',
  'none',
] as const;
type BackdropKind = (typeof backdrops)[number];
const backdropOptions = toOptions(backdrops);
/** The `color` of a `Backdrop`: black at 80%. */
const darkBackdrop = '#000000cc';
const fadeOptions = toOptions(['0', '0.2', '1'] as const);
type FadeDuration = (typeof fadeOptions)[number]['value'];
/** What the playground layer says for each backdrop. */
const backdropTexts: Record<BackdropKind, string> = {
  default:
    '<Backdrop />: a press beside this panel closes the layer, except with "block".',
  color:
    '<Backdrop color="#000000cc" />: darker than the default one, with the same fade.',
  custom:
    '<Backdrop> with children: it draws them, and takes the press the same way.',
  transparent:
    '<Backdrop transparent />: it draws nothing, and still takes the press.',
  none: 'No Backdrop: the screen behind scrolls, and its buttons work.',
};

/** What it says when the chosen backdrop is not shown. */
const ignoredBackdropText =
  '"ignore": the Backdrop is not shown, and a warning says so in development. The screen behind works.';

const listBackdrops = ['Backdrop', 'No Backdrop'] as const;
type ListBackdrop = (typeof listBackdrops)[number];
const listBackdropOptions = toOptions(listBackdrops);
const rows = ['Row 1', 'Row 2', 'Row 3', 'Row 4', 'Row 5'] as const;

/** Distance the bottom panel slides, in points: more than its height. */
const slide = 400;
/** Duration of the slide, in seconds: longer than the fade of the backdrop, so the wait shows. */
const slideDuration = motion.press * 4;

/** A card, as the content of a layer. The layer itself has no look. */
function Panel({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      layout={{
        alignSelf: 'stretch',
        gap: spacing.md,
        padding: spacing.xl,
        borderWidth: 1,
      }}
      style={{
        background: theme.background,
        borderColor: theme.border,
        cornerRadius: radius.lg,
        cornerCurve: 'continuous',
      }}
    >
      <Title>{title}</Title>
      {children}
    </View>
  );
}

/** What a custom `Backdrop` draws. It fades out with the layer, with `useLayerExit()`. */
function AccentBackdrop() {
  const theme = useTheme();
  const { isOpen, onExited } = useLayerExit();
  const tint = useRef<ViewRef>(null);

  useLayoutEffect(() => {
    const view = tint.current;
    if (view === null) return;
    if (isOpen) {
      view.opacity = 0.5;
      return;
    }
    view
      .animate(motion.press, AnimationCurve.EaseOut, () => {
        view.opacity = 0;
      })
      .startAnimation();
    const exit = setTimeout(onExited, motion.press * 1000);
    return () => clearTimeout(exit);
  }, [isOpen, onExited]);

  return (
    <View
      ref={tint}
      layout={{ flex: 1 }}
      style={{ background: theme.accent }}
    />
  );
}

/** The backdrop chosen in the playground. */
function PlaygroundBackdrop({
  kind,
  fadeDuration,
}: {
  kind: BackdropKind;
  fadeDuration: number;
}) {
  switch (kind) {
    case 'default':
      return <Backdrop fadeDuration={fadeDuration} />;
    case 'color':
      return <Backdrop color={darkBackdrop} fadeDuration={fadeDuration} />;
    case 'custom':
      return (
        <Backdrop>
          <AccentBackdrop />
        </Backdrop>
      );
    case 'transparent':
      return <Backdrop transparent />;
    case 'none':
      return null;
  }
}

/** Places a panel in the middle of the screen, above the keyboard. Its empty areas let the backdrop take the press. */
function Centered({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  return (
    <View
      layout={{
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingTop: insets.top,
        paddingBottom: insets.bottom + keyboardInset,
      }}
    >
      {children}
    </View>
  );
}

/** A button that closes the layer around it, with `useLayer()`. */
function CloseButton({ label = 'Close' }: { label?: string }) {
  const { close } = useLayer();
  return (
    <Button onPress={close}>
      <ButtonText>{label}</ButtonText>
    </Button>
  );
}

/** A panel that slides from the bottom, and back when the layer closes, with `useLayerExit()`. */
function SlidingPanel({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isOpen, onExited } = useLayerExit();
  const panel = useRef<ViewRef>(null);
  const isFirst = useRef(true);

  useLayoutEffect(() => {
    const view = panel.current;
    if (view === null) return;
    if (isFirst.current) view.setTranslation(0, slide, 0);
    isFirst.current = false;
    view
      .animate(slideDuration, AnimationCurve.EaseOut, () => {
        view.setTranslation(0, isOpen ? 0 : slide, 0);
      })
      .startAnimation();
    if (isOpen) return;
    const exit = setTimeout(onExited, slideDuration * 1000);
    return () => clearTimeout(exit);
  }, [isOpen, onExited]);

  return (
    <View layout={{ flex: 1, justifyContent: 'flex-end' }}>
      <View
        ref={panel}
        layout={{
          gap: spacing.md,
          padding: spacing.xl,
          paddingBottom: insets.bottom + spacing.xl,
        }}
        style={{
          background: theme.background,
          cornerRadius: radius.lg,
          cornerCurve: 'continuous',
          maskedCorners: ['topLeft', 'topRight'],
        }}
      >
        {children}
      </View>
    </View>
  );
}

/** A layer that opens the next one, up to three. */
function StackedLayer({ level }: { level: number }) {
  const next = useRef<LayerRef>(null);
  return (
    <Centered>
      <View layout={{ paddingTop: level * spacing.xxl }}>
        <Panel title={`Layer ${level}`}>
          {level < 3 && (
            <Button variant="contained" onPress={() => next.current?.open()}>
              <ButtonText>{`Open layer ${level + 1}`}</ButtonText>
            </Button>
          )}
          <CloseButton label={`Close layer ${level}`} />
        </Panel>
      </View>
      {level < 3 && (
        <Layer ref={next}>
          <Backdrop />
          <StackedLayer level={level + 1} />
        </Layer>
      )}
    </Centered>
  );
}

/** The Layer screen: backBehavior, the backdrops, a message with none, a long press in a list, stacked layers, an exit animation and the keyboard. */
export function LayerScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [backdrop, setBackdrop] = useState<BackdropKind>('default');
  const [fade, setFade] = useState<FadeDuration>('0.2');
  const [backBehavior, setBackBehavior] = useState<LayerBackBehavior>('close');
  const [events, setEvents] = useState<readonly string[]>([]);
  const add = (event: string) => setEvents((current) => [...current, event]);
  const [count, setCount] = useState(0);
  const [exitEvent, setExitEvent] = useState('Not opened yet.');
  const [name, setName] = useState('');
  const behind = usePressLog();
  const [listBackdrop, setListBackdrop] = useState<ListBackdrop>('Backdrop');
  const [heldRow, setHeldRow] = useState('');
  const list = usePressLog();

  const playground = useRef<LayerRef>(null);
  const toast = useRef<LayerRef>(null);
  const held = useRef<LayerRef>(null);
  const stacked = useRef<LayerRef>(null);
  const sliding = useRef<LayerRef>(null);
  const counter = useRef<LayerRef>(null);
  const form = useRef<LayerRef>(null);

  return (
    <DemoScreen
      title="Layer"
      description="nitro-ui-layer: content above the whole app, for dialogs, menus and bottom sheets. It has no look of its own: the panels here are drawn by the screen."
    >
      <Playground
        result={events.length === 0 ? 'No event yet.' : events.join(' → ')}
        controls={
          <>
            <Control label="Backdrop">
              <ChipGroup
                options={backdropOptions}
                value={backdrop}
                onChange={setBackdrop}
              />
            </Control>
            <Control label="fadeDuration in seconds, for default and color">
              <SegmentedControl
                options={fadeOptions}
                value={fade}
                onChange={setFade}
              />
            </Control>
            <Control label="backBehavior, for the back action">
              <SegmentedControl
                options={backOptions}
                value={backBehavior}
                onChange={setBackBehavior}
              />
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
          <ButtonText>Open a layer</ButtonText>
        </Button>
        <Layer
          ref={playground}
          backBehavior={backBehavior}
          onShow={() => add('onShow')}
          onDismiss={() => add('onDismiss')}
        >
          <PlaygroundBackdrop kind={backdrop} fadeDuration={Number(fade)} />
          <Centered>
            <Panel title="A layer">
              <Text>
                {backBehavior === 'ignore' && backdrop !== 'none'
                  ? ignoredBackdropText
                  : backdropTexts[backdrop]}
              </Text>
              <Text variant="secondary">{`backBehavior="${backBehavior}"`}</Text>
              <CloseButton />
            </Panel>
          </Centered>
        </Layer>
      </Playground>

      <Section
        title="State"
        description="The children stay in the React tree of the screen: they read and set its state."
      >
        <Preview align="center" result={`Count on the screen: ${count}`}>
          <Button variant="contained" onPress={() => counter.current?.open()}>
            <ButtonText>Open the counter</ButtonText>
          </Button>
          <Layer ref={counter}>
            <Backdrop />
            <Centered>
              <Panel title={`Count: ${count}`}>
                <Button onPress={() => setCount((value) => value + 1)}>
                  <ButtonText>Add one</ButtonText>
                </Button>
                <CloseButton />
              </Panel>
            </Centered>
          </Layer>
        </Preview>
      </Section>

      <Section
        title="Message"
        description="A layer with no Backdrop: the screen scrolls and its buttons work beside the message. The message keeps its own touches."
      >
        <Preview align="center" result={behind.result}>
          <Button variant="contained" onPress={() => toast.current?.open()}>
            <ButtonText>Show a message</ButtonText>
          </Button>
          <Button variant="ghost" onPress={behind.press('Button behind')}>
            <ButtonText>Press me behind it</ButtonText>
          </Button>
          <Layer ref={toast} backBehavior="ignore">
            <View
              layout={{
                flex: 1,
                justifyContent: 'flex-end',
                paddingHorizontal: spacing.lg,
                paddingBottom: insets.bottom + spacing.lg,
              }}
            >
              <View
                layout={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: spacing.lg,
                }}
                style={{
                  background: theme.muted,
                  cornerRadius: radius.md,
                  cornerCurve: 'continuous',
                }}
              >
                <Text>Message sent</Text>
                <CloseButton label="Hide" />
              </View>
            </View>
          </Layer>
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="Hold a row, then move without lifting. The Backdrop ends the touch: the screen does not scroll. Without one, it scrolls."
      >
        <SegmentedControl
          options={listBackdropOptions}
          value={listBackdrop}
          onChange={setListBackdrop}
        />
        <Preview result={list.result}>
          {rows.map((row) => (
            <Pressable
              key={row}
              onPress={list.press(row)}
              onLongPress={() => {
                setHeldRow(row);
                held.current?.open();
              }}
              layout={{ padding: spacing.lg }}
              style={{
                background: theme.muted,
                cornerRadius: radius.md,
                cornerCurve: 'continuous',
              }}
            >
              <Text>{row}</Text>
            </Pressable>
          ))}
          <Layer ref={held}>
            {listBackdrop === 'Backdrop' && <Backdrop />}
            <Centered>
              <Panel title={`${heldRow} was held`}>
                <CloseButton />
              </Panel>
            </Centered>
          </Layer>
        </Preview>
      </Section>

      <Section
        title="Stacked"
        description="The last layer opened is above, and takes the back action first."
      >
        <Preview align="center">
          <Button variant="contained" onPress={() => stacked.current?.open()}>
            <ButtonText>Open layer 1</ButtonText>
          </Button>
          <Layer ref={stacked}>
            <Backdrop />
            <StackedLayer level={1} />
          </Layer>
        </Preview>
      </Section>

      <Section
        title="Exit animation"
        description="useLayerExit(): the layer waits for the panel to slide out, then calls onDismiss."
      >
        <Preview align="center" result={exitEvent}>
          <Button variant="contained" onPress={() => sliding.current?.open()}>
            <ButtonText>Open from the bottom</ButtonText>
          </Button>
          <Layer
            ref={sliding}
            onShow={() => setExitEvent('onShow')}
            onDismiss={() => setExitEvent('onDismiss, after the slide')}
          >
            <Backdrop />
            <SlidingPanel>
              <Title>From the bottom</Title>
              <Text>Close it, and open it again while it slides.</Text>
              <CloseButton />
            </SlidingPanel>
          </Layer>
        </Preview>
      </Section>

      <Section
        title="Keyboard"
        description="useSafeAreaInsets and useKeyboardInset give the insets of the layer."
      >
        <Preview align="center" result={`Name: ${name === '' ? 'none' : name}`}>
          <Button variant="contained" onPress={() => form.current?.open()}>
            <ButtonText>Open a form</ButtonText>
          </Button>
          <Layer ref={form}>
            <Backdrop />
            <Centered>
              <Panel title="Your name">
                <Input placeholder="Name" value={name} onChangeText={setName} />
                <CloseButton label="Done" />
              </Panel>
            </Centered>
          </Layer>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
