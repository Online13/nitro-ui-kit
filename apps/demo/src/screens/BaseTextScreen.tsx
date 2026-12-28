import { useState, type ReactNode } from 'react';
import { View, type ColorValue, type FontWeight } from 'nitro-ui-renderer';
import { BaseText, type TextColor } from '../lib/ui/base-text';
import { ChipGroup } from '../lib/ui/chip-group';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import {
  radius,
  spacing,
  useTheme,
  type Theme,
  type TypographyVariant,
} from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const tokens: readonly TypographyVariant[] = [
  'largeTitle',
  'title',
  'heading',
  'body',
  'bodyStrong',
  'secondary',
  'caption',
];
const textColors: readonly TextColor[] = [
  'primary',
  'secondary',
  'accent',
  'onAccent',
  'onPrimary',
  'inverse',
  'destructive',
];
const weights: readonly FontWeight[] = [
  'regular',
  'medium',
  'semibold',
  'bold',
];

const tokenOptions = toOptions(tokens);
const colorOptions = toOptions(textColors);
const weightOptions = toOptions(weights);

/** The background a color is made for. The other colors go on the screen background. */
function backgroundOf(color: TextColor, theme: Theme): ColorValue | undefined {
  if (color === 'onAccent') return theme.accent;
  if (color === 'onPrimary') return theme.primary;
  if (color === 'inverse') return theme.text;
  return undefined;
}

/** A small box behind a text, for the colors made for a filled background. */
function OnBackground({
  background,
  children,
}: {
  background?: ColorValue;
  children: ReactNode;
}) {
  return (
    <View
      layout={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xs }}
      style={{
        background,
        cornerRadius: radius.sm,
        cornerCurve: 'continuous',
      }}
    >
      {children}
    </View>
  );
}

/** The BaseText screen: every typography token, every theme color and a weight override. */
export function BaseTextScreen() {
  const theme = useTheme();
  const [token, setToken] = useState<TypographyVariant>('body');
  const [color, setColor] = useState<TextColor>('primary');
  const [weight, setWeight] = useState<FontWeight | null>(null);

  return (
    <DemoScreen
      title="BaseText"
      description="Typography base: font, size, line height and weight from a token, color from the theme. Title and Text are built on it."
    >
      <Playground
        controls={
          <>
            <Control label="token">
              <ChipGroup
                options={tokenOptions}
                value={token}
                onChange={setToken}
              />
            </Control>
            <Control label="color">
              <ChipGroup
                options={colorOptions}
                value={color}
                onChange={setColor}
              />
            </Control>
            <Control label="weight: overrides the weight of the token. None selected: the weight of the token.">
              <ChipGroup
                options={weightOptions}
                value={weight}
                onChange={setWeight}
                deselectable
              />
            </Control>
          </>
        }
      >
        <OnBackground background={backgroundOf(color, theme)}>
          <BaseText
            token={token}
            color={color}
            weight={weight ?? undefined}
            textAlign="center"
          >
            Treasure Island
          </BaseText>
        </OnBackground>
      </Playground>

      <Section title="Tokens" description="Every typography variant.">
        <Preview align="start">
          {tokens.map((name) => (
            <BaseText key={name} token={name}>
              {name}
            </BaseText>
          ))}
        </Preview>
      </Section>

      <Section
        title="Colors"
        description="Every theme color. onAccent, onPrimary and inverse are on the background they are made for."
      >
        <Preview align="start">
          {textColors.map((name) => (
            <OnBackground key={name} background={backgroundOf(name, theme)}>
              <BaseText token="body" color={name}>
                {name}
              </BaseText>
            </OnBackground>
          ))}
        </Preview>
      </Section>
    </DemoScreen>
  );
}
