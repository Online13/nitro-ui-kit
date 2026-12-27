import { useEffect, useState } from 'react';
import { View } from 'nitro-ui-renderer';
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from '../lib/ui/button';
import { ChipGroup } from '../lib/ui/chip-group';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Row } from '../components/atoms/Row';
import { Specimens } from '../components/atoms/Specimens';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { spacing } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const variants: readonly ButtonVariant[] = [
  'filled',
  'outline',
  'ghost',
  'link',
];
const colors: readonly ButtonColor[] = [
  'primary',
  'secondary',
  'destructive',
  'accent',
];
const sizes: readonly ButtonSize[] = ['small', 'medium', 'large'];

const variantOptions = toOptions(variants);
const colorOptions = toOptions(colors);
const sizeOptions = toOptions(sizes);

/** Seconds the loading example stays loading after a press. */
const LOADING_SECONDS = 2;

/** The Button screen: each variant, color and size, ButtonIcon, ButtonSpinner, disabled and the layout prop. */
export function ButtonScreen() {
  const [variant, setVariant] = useState<ButtonVariant>('filled');
  const [color, setColor] = useState<ButtonColor>('primary');
  const [size, setSize] = useState<ButtonSize>('medium');
  const [flags, setFlags] = useState({
    ButtonIcon: true,
    ButtonSpinner: false,
    disabled: false,
  });
  const playground = usePressLog();
  const grid = usePressLog();
  const sized = usePressLog();
  const content = usePressLog();
  const stretch = usePressLog();
  const [loading, setLoading] = useState(false);
  const [saves, setSaves] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setLoading(false);
      setSaves((count) => count + 1);
    }, LOADING_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <DemoScreen
      title="Button"
      description="Action button with variants, colors and sizes. Its parts, ButtonText, ButtonIcon and ButtonSpinner, take their color and size from it."
    >
      <Playground
        result={playground.result}
        controls={
          <>
            <Control label="variant">
              <ChipGroup
                options={variantOptions}
                value={variant}
                onChange={setVariant}
              />
            </Control>
            <Control label="color">
              <ChipGroup
                options={colorOptions}
                value={color}
                onChange={setColor}
              />
            </Control>
            <Control label="size">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control label="Parts and state">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Button
          variant={variant}
          color={color}
          size={size}
          disabled={flags.disabled}
          onPress={playground.press('Save')}
        >
          {flags.ButtonSpinner && <ButtonSpinner />}
          {flags.ButtonIcon && <ButtonIcon source={icons.heart} />}
          <ButtonText>Save</ButtonText>
        </Button>
      </Playground>

      <Section
        title="Variants and colors"
        description="One row per variant, one column per color."
      >
        <Preview result={grid.result}>
          <View layout={{ flexDirection: 'row', gap: spacing.sm }}>
            {colors.map((name) => (
              <Text
                key={name}
                variant="caption"
                textAlign="center"
                layout={{ flex: 1 }}
              >
                {name}
              </Text>
            ))}
          </View>
          {variants.map((variantName) => (
            <View key={variantName} layout={{ gap: spacing.xs }}>
              <Text variant="caption">{variantName}</Text>
              <View
                layout={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}
              >
                {colors.map((colorName) => (
                  <View
                    key={colorName}
                    layout={{ flex: 1, alignItems: 'center' }}
                  >
                    <Button
                      variant={variantName}
                      color={colorName}
                      size="small"
                      onPress={grid.press(`${variantName} ${colorName}`)}
                    >
                      <ButtonText>Save</ButtonText>
                    </Button>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </Preview>
      </Section>

      <Section title="Sizes" description="medium is the default.">
        <Preview result={sized.result}>
          <Specimens>
            {sizes.map((name) => (
              <Specimen key={name} label={name}>
                <Button size={name} onPress={sized.press(name)}>
                  <ButtonText>Save</ButtonText>
                </Button>
              </Specimen>
            ))}
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="Content"
        description="ButtonIcon before or after the text, or alone, and ButtonSpinner."
      >
        <Preview result={content.result}>
          <Row>
            <Button onPress={content.press('Icon first')}>
              <ButtonIcon source={icons.heart} />
              <ButtonText>Save</ButtonText>
            </Button>
            <Button variant="outline" onPress={content.press('Icon last')}>
              <ButtonText>Next</ButtonText>
              <ButtonIcon source={icons.chevronForward} />
            </Button>
            <Button variant="ghost" onPress={content.press('Icon only')}>
              <ButtonIcon source={icons.search} />
            </Button>
          </Row>
          <Row>
            {sizes.map((name) => (
              <Button
                key={name}
                size={name}
                variant="outline"
                onPress={content.press(`Spinner ${name}`)}
              >
                <ButtonSpinner />
                <ButtonText>{name}</ButtonText>
              </Button>
            ))}
          </Row>
        </Preview>
      </Section>

      <Section
        title="Loading"
        description={`ButtonSpinner with disabled: press, it loads for ${LOADING_SECONDS} s.`}
      >
        <Preview
          align="start"
          result={
            loading
              ? 'Loading…'
              : `Saved ${saves} ${saves === 1 ? 'time' : 'times'}.`
          }
        >
          <Button disabled={loading} onPress={() => setLoading(true)}>
            {loading ? <ButtonSpinner /> : <ButtonIcon source={icons.heart} />}
            <ButtonText>{loading ? 'Saving' : 'Save'}</ButtonText>
          </Button>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout is merged into the button layout, here alignSelf: 'stretch'."
      >
        <Preview align="start" result={stretch.result}>
          <Button
            layout={{ alignSelf: 'stretch' }}
            onPress={stretch.press('Full width')}
          >
            <ButtonText>Full width</ButtonText>
          </Button>
        </Preview>
        <Control label="A long label stays on one line, and is cut">
          <Preview align="start" result={stretch.result}>
            <Button
              layout={{ width: 200 }}
              onPress={stretch.press('Long label')}
            >
              <ButtonText>Add this book to my favorites</ButtonText>
            </Button>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
