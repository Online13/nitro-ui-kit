import { useState } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import type { ButtonColor } from '../lib/ui/button';
import { ChipGroup } from '../lib/ui/chip-group';
import { FabIcon, FabText } from '../lib/ui/fab';
import {
  FabGroup,
  FabGroupContent,
  FabGroupItem,
  FabGroupItemIcon,
  FabGroupItemText,
  FabGroupTrigger,
  useFabGroup,
  type FabGroupItemProps,
  type FabGroupTriggerProps,
} from '../lib/ui/fab-group';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Result } from '../components/atoms/Result';
import { usePressLog, type PressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import type { IconSource } from '../lib/theme/types';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const colors: readonly ButtonColor[] = [
  'primary',
  'secondary',
  'destructive',
  'accent',
];
const colorOptions = toOptions(colors);

const counts = ['2', '3', '4', '5'] as const;
type Count = (typeof counts)[number];
const countOptions = toOptions(counts);

/** The actions of the examples, the first one next to the button. */
const actions: readonly { label: string; icon: IconSource }[] = [
  { label: 'Add by hand', icon: icons.edit },
  { label: 'Search online', icon: icons.search },
  { label: 'Share the list', icon: icons.share },
  { label: 'Rate a book', icon: icons.star },
  { label: 'Add to favorites', icon: icons.heart },
];

/** Height of the frames: the views a FabGroup is placed in. */
const FRAME_HEIGHT = sizes.hitTarget * 3;

/** The `insetBottom` of the playground, in points: the bottom safe area of a phone without a button. */
const OFFSET = 34;

/** The icon of the button: `closed`, or `open` while the actions are open. */
function ButtonIcon({
  closed,
  open,
}: {
  closed: IconSource;
  open: IconSource;
}) {
  const { isOpen } = useFabGroup();
  return <FabIcon source={isOpen ? open : closed} />;
}

/** The first `count` actions, each one logged in `log`. */
function Actions({
  count,
  log,
  style,
}: {
  count: number;
  log: PressLog;
  style?: FabGroupItemProps['style'];
}) {
  return (
    <FabGroupContent>
      {actions.slice(0, count).map(({ label, icon }) => (
        <FabGroupItem key={label} onPress={log.press(label)} style={style}>
          <FabGroupItemText>{label}</FabGroupItemText>
          <FabGroupItemIcon source={icon} />
        </FabGroupItem>
      ))}
    </FabGroupContent>
  );
}

/** A FabGroup with a plus that becomes a cross, and `count` actions. */
function Example({
  count = 3,
  log,
  trigger,
  style,
}: {
  count?: number;
  log: PressLog;
  trigger?: Omit<FabGroupTriggerProps, 'children'>;
  style?: FabGroupItemProps['style'];
}) {
  return (
    <FabGroup>
      <FabGroupTrigger {...trigger}>
        <ButtonIcon closed={icons.plus} open={icons.close} />
      </FabGroupTrigger>
      <Actions count={count} log={log} style={style} />
    </FabGroup>
  );
}

/** The FabGroup screen: the button, the number of actions, the icon, the colors, the place, and one over the screen. */
export function FabGroupScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [color, setColor] = useState<ButtonColor>('primary');
  const [count, setCount] = useState<Count>('3');
  const [flags, setFlags] = useState({
    FabText: false,
    disabled: false,
    insetBottom: false,
  });
  const playground = usePressLog();
  const icon = usePressLog();
  const colored = usePressLog();
  const placed = usePressLog();
  const screen = usePressLog();

  return (
    <View layout={{ flex: 1 }}>
      <DemoScreen
        title="FabGroup"
        description="A Fab that opens a few actions above it, over the dimmed screen. The one at the bottom of this screen is a FabGroup too."
      >
        <Playground
          flush
          height={FRAME_HEIGHT}
          result={playground.result}
          controls={
            <>
              <Control label="color, of FabGroupTrigger">
                <ChipGroup
                  options={colorOptions}
                  value={color}
                  onChange={setColor}
                />
              </Control>
              <Control label="FabGroupItems">
                <ChipGroup
                  options={countOptions}
                  value={count}
                  onChange={setCount}
                />
              </Control>
              <Control label={`FabText, disabled, and insetBottom={${OFFSET}}`}>
                <FlagChips flags={flags} onChange={setFlags} />
              </Control>
            </>
          }
        >
          <FabGroup>
            <FabGroupTrigger
              color={color}
              disabled={flags.disabled}
              insetBottom={flags.insetBottom ? OFFSET : 0}
            >
              <ButtonIcon closed={icons.plus} open={icons.close} />
              {flags.FabText && <FabText>Add a book</FabText>}
            </FabGroupTrigger>
            <Actions count={Number(count)} log={playground} />
          </FabGroup>
        </Playground>

        <Section
          title="On this screen"
          description="Written after the content, with insetBottom set to the bottom safe area. A press on an action closes the group, then calls its onPress."
        >
          <Result>{screen.result}</Result>
        </Section>

        <Section
          title="Icon"
          description="useFabGroup().isOpen gives the source of the FabIcon. When it changes, the old icon fades out and the new one fades in."
        >
          <Control label="isOpen ? icons.close : icons.plus">
            <Preview flush height={FRAME_HEIGHT}>
              <Example log={icon} />
            </Preview>
          </Control>
          <Control label="isOpen ? icons.close : icons.edit">
            <Preview flush height={FRAME_HEIGHT}>
              <FabGroup>
                <FabGroupTrigger>
                  <ButtonIcon closed={icons.edit} open={icons.close} />
                </FabGroupTrigger>
                <Actions count={2} log={icon} />
              </FabGroup>
            </Preview>
          </Control>
          <Control label="One source: the icon stays">
            <Preview flush height={FRAME_HEIGHT} result={icon.result}>
              <FabGroup>
                <FabGroupTrigger>
                  <FabIcon source={icons.more} />
                </FabGroupTrigger>
                <Actions count={2} log={icon} />
              </FabGroup>
            </Preview>
          </Control>
        </Section>

        <Section
          title="Colors"
          description="The actions are surface by default. style.background of FabGroupItem sets another color, for its button and its text."
        >
          <Control label="style={{ background: theme.muted }}">
            <Preview flush height={FRAME_HEIGHT} result={colored.result}>
              <Example log={colored} style={{ background: theme.muted }} />
            </Preview>
          </Control>
        </Section>

        <Section
          title="Layout"
          description="On the left half of the screen, the actions are aligned on the left, and their text is on the right."
        >
          <Control label="layout={{ left: spacing.screen }}">
            <Preview flush height={FRAME_HEIGHT} result={placed.result}>
              <Example
                log={placed}
                trigger={{ layout: { left: spacing.screen } }}
              />
            </Preview>
          </Control>
        </Section>

        {/* Room under the last example, so it can scroll above the button of the screen. */}
        <View layout={{ height: sizes.hitTarget }} />
      </DemoScreen>

      <FabGroup>
        <FabGroupTrigger insetBottom={insets.bottom}>
          <ButtonIcon closed={icons.plus} open={icons.close} />
          <FabText>Add a book</FabText>
        </FabGroupTrigger>
        <Actions count={3} log={screen} />
      </FabGroup>
    </View>
  );
}
