import { useState } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import type { ButtonColor } from '../lib/ui/button';
import { ChipGroup } from '../lib/ui/chip-group';
import { Fab, FabIcon, FabText, type FabProps } from '../lib/ui/fab';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Result } from '../components/atoms/Result';
import { Specimens } from '../components/atoms/Specimens';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const colors: readonly ButtonColor[] = [
  'primary',
  'secondary',
  'destructive',
  'accent',
];
const colorOptions = toOptions(colors);

/** Height of the frames: the views a Fab is placed in. */
const FRAME_HEIGHT = sizes.hitTarget * 3;

/** The `insetBottom` of the playground, in points: the bottom safe area of a phone without a button. */
const OFFSET = 34;

/** Height of the bar under the content, in the example of `insetBottom`. */
const BAR_HEIGHT = sizes.hitTarget;

/** Puts a Fab in the flow of its parent, so several are side by side in a row. */
const inFlow: FabProps['layout'] = {
  position: 'relative',
  right: 0,
  bottom: 0,
};

/** The Fab screen: the parts, each color, disabled, insetBottom, the place, and one over the screen. */
export function FabScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [color, setColor] = useState<ButtonColor>('primary');
  const [flags, setFlags] = useState({
    FabIcon: true,
    FabText: false,
    disabled: false,
    insetBottom: false,
  });
  const playground = usePressLog();
  const colored = usePressLog();
  const states = usePressLog();
  const placed = usePressLog();
  const screen = usePressLog();

  return (
    <View layout={{ flex: 1 }}>
      <DemoScreen
        title="Fab"
        description="A button that floats above the content, for the main action of a screen. The one at the bottom of this screen is a Fab too."
      >
        <Playground
          flush
          height={FRAME_HEIGHT}
          result={playground.result}
          controls={
            <>
              <Control label="color">
                <ChipGroup
                  options={colorOptions}
                  value={color}
                  onChange={setColor}
                />
              </Control>
              <Control label={`Parts, disabled, and insetBottom={${OFFSET}}`}>
                <FlagChips flags={flags} onChange={setFlags} />
              </Control>
            </>
          }
        >
          <Fab
            color={color}
            disabled={flags.disabled}
            insetBottom={flags.insetBottom ? OFFSET : 0}
            onPress={playground.press('Fab')}
          >
            {flags.FabIcon && <FabIcon source={icons.plus} />}
            {flags.FabText && <FabText>Add a book</FabText>}
          </Fab>
        </Playground>

        <Section
          title="On this screen"
          description="Written after the content, with insetBottom set to the bottom safe area. Scroll: the content goes under the button, and the button stays in place."
        >
          <Result>{screen.result}</Result>
        </Section>

        <Section
          title="Colors"
          description="The background, and its on color for the icon and the text."
        >
          <Preview result={colored.result}>
            <Specimens>
              {colors.map((name) => (
                <Specimen key={name} label={name}>
                  <Fab
                    color={name}
                    layout={inFlow}
                    onPress={colored.press(name)}
                  >
                    <FabIcon source={icons.plus} />
                  </Fab>
                </Specimen>
              ))}
            </Specimens>
          </Preview>
        </Section>

        <Section
          title="States"
          description="A disabled button is dimmed with its shadow, and takes no press."
        >
          <Preview result={states.result}>
            <Specimens>
              <Specimen label="Default">
                <Fab layout={inFlow} onPress={states.press('Default')}>
                  <FabIcon source={icons.edit} />
                  <FabText>Write</FabText>
                </Fab>
              </Specimen>
              <Specimen label="disabled">
                <Fab
                  disabled
                  layout={inFlow}
                  onPress={states.press('disabled')}
                >
                  <FabIcon source={icons.edit} />
                  <FabText>Write</FabText>
                </Fab>
              </Specimen>
            </Specimens>
            <Specimens>
              <Specimen label="Text alone">
                <Fab layout={inFlow} onPress={states.press('Text alone')}>
                  <FabText>Write</FabText>
                </Fab>
              </Specimen>
              <Specimen label="disabled, icon alone">
                <Fab
                  disabled
                  layout={inFlow}
                  onPress={states.press('disabled, icon alone')}
                >
                  <FabIcon source={icons.edit} />
                </Fab>
              </Specimen>
            </Specimens>
          </Preview>
        </Section>

        <Section
          title="Layout"
          description="At the bottom right of the view that contains it, unless layout gives another edge."
        >
          <Control label={`insetBottom={${BAR_HEIGHT}}, the height of the bar`}>
            <Preview flush height={FRAME_HEIGHT}>
              <View
                layout={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: BAR_HEIGHT,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                style={{ background: theme.muted }}
              >
                <Text variant="caption">A bar of the app</Text>
              </View>
              <Fab
                insetBottom={BAR_HEIGHT}
                onPress={placed.press('insetBottom')}
              >
                <FabIcon source={icons.plus} />
              </Fab>
            </Preview>
          </Control>
          <Control label="layout={{ left: spacing.screen }}">
            <Preview flush height={FRAME_HEIGHT}>
              <Fab
                layout={{ left: spacing.screen }}
                onPress={placed.press('left')}
              >
                <FabIcon source={icons.plus} />
                <FabText>Add a book</FabText>
              </Fab>
            </Preview>
          </Control>
          <Control label="layout={{ top: spacing.screen }}">
            <Preview flush height={FRAME_HEIGHT}>
              <Fab
                layout={{ top: spacing.screen }}
                onPress={placed.press('top')}
              >
                <FabIcon source={icons.plus} />
              </Fab>
            </Preview>
          </Control>
          <Control label="left and right together: as wide as the view">
            <Preview flush height={FRAME_HEIGHT} result={placed.result}>
              <Fab
                layout={{ left: spacing.screen, right: spacing.screen }}
                onPress={placed.press('left and right')}
              >
                <FabIcon source={icons.plus} />
                <FabText>Add a book</FabText>
              </Fab>
            </Preview>
          </Control>
        </Section>

        {/* Room under the last example, so it can scroll above the button of the screen. */}
        <View layout={{ height: sizes.hitTarget }} />
      </DemoScreen>

      <Fab insetBottom={insets.bottom} onPress={screen.press('Add a book')}>
        <FabIcon source={icons.plus} />
        <FabText>Add a book</FabText>
      </Fab>
    </View>
  );
}
