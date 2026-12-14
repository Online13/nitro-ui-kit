import { useState, type ReactNode } from 'react';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { Pressable, type PressableProps } from '../lib/ui/pressable';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { usePressLog } from '../hooks/usePressLog';
import { motion, radius, spacing, useTheme } from '../lib/theme/theme';

type Feedback = 'scale' | 'opacity' | 'none';
const feedbacks: readonly ChipOption<Feedback>[] = [
  { value: 'scale', label: 'Default' },
  { value: 'opacity', label: 'pressOpacity' },
  { value: 'none', label: 'pressScale={1}' },
];

/** The press props of each feedback. */
const feedbackProps: Record<
  Feedback,
  Pick<PressableProps, 'pressScale' | 'pressOpacity'>
> = {
  scale: {},
  opacity: { pressScale: 1, pressOpacity: motion.pressOpacity },
  none: { pressScale: 1 },
};

const feedbackNotes: Record<Feedback, string> = {
  scale: 'Scales to motion.pressScale.',
  opacity: 'pressScale={1} pressOpacity={motion.pressOpacity}: dims, no scale.',
  none: 'No feedback, onPress still runs.',
};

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
  const [feedback, setFeedback] = useState<Feedback>('scale');
  const [flags, setFlags] = useState({ disabled: false });
  const tile = usePressLog();
  const nested = usePressLog();
  const [pressed, setPressed] = useState(false);

  return (
    <DemoScreen
      title="Pressable"
      description="Base for anything tappable: press feedback, then onPress. It has no look of its own: the tiles here are styled by the screen."
    >
      <Playground
        align="stretch"
        result={
          flags.disabled
            ? `disabled: no press handling, onPress never runs. ${tile.result}`
            : `${feedbackNotes[feedback]} ${tile.result}`
        }
        controls={
          <>
            <Control label="Press feedback">
              <ChipGroup
                options={feedbacks}
                value={feedback}
                onChange={setFeedback}
              />
            </Control>
            <Control label="State">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Tile
          label={flags.disabled ? 'Disabled' : 'Press me'}
          {...feedbackProps[feedback]}
          disabled={flags.disabled}
          onPress={tile.press('Tile')}
        />
      </Playground>

      <Section
        title="Pressed state"
        description="onPressedChange: true on press-in, false on release."
      >
        <Preview result={pressed ? 'Pressed: true' : 'Pressed: false'}>
          <Tile label="Hold me" onPressedChange={setPressed} />
        </Preview>
      </Section>

      <Section
        title="Nested"
        description="A Pressable inside another one takes the press."
      >
        <Preview result={nested.result}>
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
        </Preview>
      </Section>
    </DemoScreen>
  );
}
