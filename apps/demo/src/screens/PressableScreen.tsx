import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps } from '../lib/ui/pressable';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { usePressLog } from '../hooks/usePressLog';
import { motion, radius, spacing, useTheme } from '../lib/theme/theme';

/** A Pressable drawn as a card, so the press feedback shows. Pressable itself has no look. */
function Tile({
  label,
  children,
  ...props
}: PressableProps & { label: string; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      layout={{
        alignSelf: 'stretch',
        gap: spacing.md,
        padding: spacing.lg,
      }}
      style={{
        background: theme.surface,
        cornerRadius: radius.md,
        cornerCurve: 'continuous',
      }}
    >
      <Text variant="strong">{label}</Text>
      {children}
    </Pressable>
  );
}

/** The Pressable screen: its press feedback, pressScale and pressOpacity, disabled, onPressedChange and a nested Pressable. */
export function PressableScreen() {
  const theme = useTheme();
  const scale = usePressLog();
  const dim = usePressLog();
  const none = usePressLog();
  const disabled = usePressLog();
  const nested = usePressLog();
  const [pressed, setPressed] = useState(false);

  return (
    <DemoScreen
      title="Pressable"
      description="Base for anything tappable: press feedback, then onPress. It has no look of its own: the tiles here are styled by the screen."
    >
      <Example
        caption="Default: scales to motion.pressScale"
        result={scale.result}
      >
        <Tile label="Press me" onPress={scale.press('Tile')} />
      </Example>

      <Example
        caption={`pressScale={1} pressOpacity={motion.pressOpacity}: dims, no scale`}
        result={dim.result}
      >
        <Tile
          label="Press me"
          pressScale={1}
          pressOpacity={motion.pressOpacity}
          onPress={dim.press('Tile')}
        />
      </Example>

      <Example
        caption="pressScale={1}: no feedback, onPress still runs"
        result={none.result}
      >
        <Tile label="Press me" pressScale={1} onPress={none.press('Tile')} />
      </Example>

      <Example
        caption="disabled: no press handling, onPress never runs"
        result={disabled.result}
      >
        <Tile label="Disabled" disabled onPress={disabled.press('Tile')} />
      </Example>

      <Example
        caption="onPressedChange: true on press-in, false on release"
        result={pressed ? 'Pressed: true' : 'Pressed: false'}
      >
        <Tile label="Hold me" onPressedChange={setPressed} />
      </Example>

      <Example
        caption="A Pressable inside another one takes the press"
        result={nested.result}
      >
        <Tile label="Outer" onPress={nested.press('Outer')}>
          <Pressable
            onPress={nested.press('Inner')}
            layout={{ padding: spacing.md }}
            style={{
              background: theme.muted,
              cornerRadius: radius.sm,
              cornerCurve: 'continuous',
            }}
          >
            <Text>Inner</Text>
          </Pressable>
        </Tile>
      </Example>
    </DemoScreen>
  );
}
