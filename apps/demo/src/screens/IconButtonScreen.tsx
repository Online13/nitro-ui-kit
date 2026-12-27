import { useState } from 'react';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import {
  IconButton,
  type IconButtonProps,
  type IconButtonSize,
} from '../lib/ui/icon-button';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Specimens } from '../components/atoms/Specimens';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { motion, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const sizes: readonly IconButtonSize[] = ['small', 'medium', 'large'];
const sizeOptions = toOptions(sizes);

type IconColor = 'text' | 'accent' | 'destructive';
const colorOptions: readonly ChipOption<IconColor>[] = [
  { value: 'text', label: 'Default' },
  { value: 'accent', label: 'accent' },
  { value: 'destructive', label: 'destructive' },
];

type Feedback = 'scale' | 'opacity' | 'smaller';
const feedbacks: readonly ChipOption<Feedback>[] = [
  { value: 'scale', label: 'Default' },
  { value: 'opacity', label: 'pressOpacity' },
  { value: 'smaller', label: 'pressScale={0.8}' },
];

/** The press props of each feedback, from Pressable. */
const feedbackProps: Record<
  Feedback,
  Pick<IconButtonProps, 'pressScale' | 'pressOpacity'>
> = {
  scale: {},
  opacity: { pressScale: 1, pressOpacity: motion.pressOpacity },
  smaller: { pressScale: 0.8 },
};

/** The IconButton screen: each size, the background, the icon color, the press props and disabled. */
export function IconButtonScreen() {
  const theme = useTheme();
  const [size, setSize] = useState<IconButtonSize>('medium');
  const [color, setColor] = useState<IconColor>('text');
  const [feedback, setFeedback] = useState<Feedback>('scale');
  const [flags, setFlags] = useState({ background: true, disabled: false });
  const playground = usePressLog();
  const sized = usePressLog();
  const colored = usePressLog();
  const [favorite, setFavorite] = useState(false);

  return (
    <DemoScreen
      title="IconButton"
      description="Tappable icon in a square, with an optional round background."
    >
      <Playground
        result={playground.result}
        controls={
          <>
            <Control label="size">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control label="color: the icon color">
              <ChipGroup
                options={colorOptions}
                value={color}
                onChange={setColor}
              />
            </Control>
            <Control label="Press feedback, from Pressable">
              <ChipGroup
                options={feedbacks}
                value={feedback}
                onChange={setFeedback}
              />
            </Control>
            <Control label="background is theme muted here">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <IconButton
          icon={icons.star}
          size={size}
          color={color === 'text' ? undefined : theme[color]}
          background={flags.background ? theme.muted : undefined}
          disabled={flags.disabled}
          {...feedbackProps[feedback]}
          onPress={playground.press('IconButton')}
        />
      </Playground>

      <Section
        title="Sizes"
        description="The square is 32, 44 and 52 points. medium is the default."
      >
        <Preview result={sized.result}>
          <Specimens>
            {sizes.map((name) => (
              <Specimen key={name} label={name}>
                <IconButton
                  icon={icons.search}
                  size={name}
                  background={theme.muted}
                  onPress={sized.press(name)}
                />
              </Specimen>
            ))}
          </Specimens>
          <Specimens>
            {sizes.map((name) => (
              <Specimen key={name} label="No background">
                <IconButton
                  icon={icons.search}
                  size={name}
                  onPress={sized.press(`${name}, no background`)}
                />
              </Specimen>
            ))}
          </Specimens>
        </Preview>
      </Section>

      <Section title="Colors" description="color and background together.">
        <Preview result={colored.result}>
          <Specimens>
            <Specimen label="accent">
              <IconButton
                icon={icons.star}
                color={theme.accent}
                onPress={colored.press('accent')}
              />
            </Specimen>
            <Specimen label="destructive">
              <IconButton
                icon={icons.heartFilled}
                color={theme.destructive}
                onPress={colored.press('destructive')}
              />
            </Specimen>
            <Specimen label="onAccent on accent">
              <IconButton
                icon={icons.heartFilled}
                color={theme.onAccent}
                background={theme.accent}
                onPress={colored.press('onAccent on accent')}
              />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="As a toggle"
        description="The screen swaps the icon and its color on each press."
      >
        <Preview
          align="center"
          result={favorite ? 'Favorite: on' : 'Favorite: off'}
        >
          <IconButton
            icon={favorite ? icons.heartFilled : icons.heart}
            color={favorite ? theme.destructive : undefined}
            onPress={() => setFavorite((value) => !value)}
          />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
