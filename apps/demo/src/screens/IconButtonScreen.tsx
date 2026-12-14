import { useState } from 'react';
import { IconButton, type IconButtonSize } from '../lib/ui/icon-button';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { motion, useTheme } from '../lib/theme/theme';

const sizes: readonly IconButtonSize[] = ['small', 'normal', 'big'];

/** The IconButton screen: each size, the background, the icon color, the press props and disabled. */
export function IconButtonScreen() {
  const theme = useTheme();
  const size = usePressLog();
  const background = usePressLog();
  const color = usePressLog();
  const feedback = usePressLog();
  const disabled = usePressLog();
  const [favorite, setFavorite] = useState(false);

  return (
    <DemoScreen
      title="IconButton"
      description="Tappable icon in a square, with an optional round background."
    >
      <Example
        caption="size: small, normal (the default), big"
        result={size.result}
      >
        <Row>
          {sizes.map((name) => (
            <IconButton
              key={name}
              icon={icons.star}
              size={name}
              onPress={size.press(name)}
            />
          ))}
        </Row>
      </Example>

      <Example
        caption="background: a round background, here theme muted"
        result={background.result}
      >
        <Row>
          {sizes.map((name) => (
            <IconButton
              key={name}
              icon={icons.search}
              size={name}
              background={theme.muted}
              onPress={background.press(name)}
            />
          ))}
        </Row>
      </Example>

      <Example
        caption="color: the icon color, here accent and destructive"
        result={color.result}
      >
        <Row>
          <IconButton
            icon={icons.star}
            color={theme.accent}
            onPress={color.press('accent')}
          />
          <IconButton
            icon={icons.heartFilled}
            color={theme.destructive}
            onPress={color.press('destructive')}
          />
          <IconButton
            icon={icons.heartFilled}
            color={theme.onAccent}
            background={theme.accent}
            onPress={color.press('onAccent on accent')}
          />
        </Row>
      </Example>

      <Example
        caption="A toggle: the screen swaps the icon on each press"
        result={favorite ? 'Favorite: on' : 'Favorite: off'}
      >
        <IconButton
          icon={favorite ? icons.heartFilled : icons.heart}
          color={favorite ? theme.destructive : undefined}
          onPress={() => setFavorite((value) => !value)}
        />
      </Example>

      <Example
        caption="pressScale and pressOpacity, from Pressable"
        result={feedback.result}
      >
        <Row>
          <IconButton
            icon={icons.star}
            background={theme.muted}
            pressScale={1}
            pressOpacity={motion.pressOpacity}
            onPress={feedback.press('pressOpacity')}
          />
          <IconButton
            icon={icons.star}
            background={theme.muted}
            pressScale={0.8}
            onPress={feedback.press('pressScale={0.8}')}
          />
        </Row>
      </Example>

      <Example
        caption="disabled: dimmed, onPress never runs"
        result={disabled.result}
      >
        <Row>
          <IconButton
            icon={icons.star}
            disabled
            onPress={disabled.press('Star')}
          />
          <IconButton
            icon={icons.search}
            background={theme.muted}
            disabled
            onPress={disabled.press('Search')}
          />
        </Row>
      </Example>
    </DemoScreen>
  );
}
