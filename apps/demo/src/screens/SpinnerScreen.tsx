import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { Button, ButtonSpinner, ButtonText } from '../lib/ui/button';
import { ChipGroup } from '../lib/ui/chip-group';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Spinner } from '../lib/ui/spinner';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Specimens } from '../components/atoms/Specimens';
import { spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

/** Sizes shown, in points. 24 is the default. */
const sizes = ['16', '24', '32', '48'] as const;
type Size = (typeof sizes)[number];

/** Theme colors shown. `text` is the default. */
const colors = ['text', 'onMuted', 'accent', 'destructive'] as const;
type Color = (typeof colors)[number];

const sizeOptions = toOptions(sizes);
const colorOptions = toOptions(colors);

/** Rows above the loading footer of the list example. */
const rows = ['The Hobbit', 'Dune', 'Emma'];

/** The Spinner screen: its size and color, in a list that loads its next page, and in a Button. */
export function SpinnerScreen() {
  const theme = useTheme();
  const [size, setSize] = useState<Size>('24');
  const [color, setColor] = useState<Color>('text');

  return (
    <DemoScreen
      title="Spinner"
      description="Loading indicator: half a ring that turns."
    >
      <Playground
        controls={
          <>
            <Control label="size">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control label="color">
              <ChipGroup
                options={colorOptions}
                value={color}
                onChange={setColor}
              />
            </Control>
          </>
        }
      >
        <Spinner size={Number(size)} color={theme[color]} />
      </Playground>

      <Section title="Sizes" description="size, in points. 24 is the default.">
        <Preview>
          <Specimens>
            {sizes.map((name) => (
              <Specimen key={name} label={name}>
                <Spinner size={Number(name)} />
              </Specimen>
            ))}
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="Colors"
        description="color takes any color of the theme. The text color is the default."
      >
        <Preview>
          <Specimens>
            {colors.map((name) => (
              <Specimen key={name} label={name}>
                <Spinner color={theme[name]} />
              </Specimen>
            ))}
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="The footer of a list that loads its next page."
      >
        <Preview>
          {rows.map((title) => (
            <Text key={title}>{title}</Text>
          ))}
          <View layout={{ alignItems: 'center', paddingVertical: spacing.lg }}>
            <Spinner color={theme.onMuted} />
          </View>
        </Preview>
      </Section>

      <Section
        title="In a Button"
        description="ButtonSpinner is a Spinner with the icon size and the content color of its Button."
      >
        <Preview align="center">
          <Button disabled onPress={() => {}}>
            <ButtonSpinner />
            <ButtonText>Saving</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the ring, here alignSelf: 'flex-end'."
      >
        <Preview>
          <Spinner layout={{ alignSelf: 'flex-end' }} />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
