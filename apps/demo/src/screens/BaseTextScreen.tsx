import type { ReactNode } from 'react';
import { View, type ColorValue } from 'nitro-ui-renderer';
import { BaseText, type TextColor } from '../lib/ui/base-text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import {
  radius,
  spacing,
  useTheme,
  type TypographyVariant,
} from '../lib/theme/theme';

const tokens: readonly TypographyVariant[] = [
  'largeTitle',
  'title',
  'heading',
  'body',
  'bodyStrong',
  'secondary',
  'caption',
];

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
  const colors: { color: TextColor; background?: ColorValue }[] = [
    { color: 'primary' },
    { color: 'secondary' },
    { color: 'accent' },
    { color: 'onAccent', background: theme.accent },
    { color: 'onPrimary', background: theme.primary },
    { color: 'inverse', background: theme.text },
    { color: 'destructive' },
  ];

  return (
    <DemoScreen
      title="BaseText"
      description="Typography base: font size, line height and weight from a token, color from the theme. Title and Text are built on it."
    >
      <Example caption="token: every typography variant">
        {tokens.map((token) => (
          <BaseText key={token} token={token}>
            {`token="${token}"`}
          </BaseText>
        ))}
      </Example>

      <Example caption="color: every theme color">
        {colors.map(({ color, background }) => (
          <OnBackground key={color} background={background}>
            <BaseText token="body" color={color}>
              {`color="${color}"`}
            </BaseText>
          </OnBackground>
        ))}
      </Example>

      <Example caption="weight: overrides the weight of the token">
        <BaseText token="body">token="body"</BaseText>
        <BaseText token="body" weight="bold">
          token="body" weight="bold"
        </BaseText>
        <BaseText token="largeTitle" weight="regular">
          weight="regular"
        </BaseText>
      </Example>
    </DemoScreen>
  );
}
