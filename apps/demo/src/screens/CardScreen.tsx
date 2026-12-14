import { useState, type ReactNode } from 'react';
import { Image, View } from 'nitro-ui-renderer';
import {
  Card,
  CardContent,
  CardDescription,
  CardMedia,
  CardOverlay,
  CardTitle,
  type CardOverlayPosition,
  type CardProps,
} from '../lib/ui/card';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { IconButton } from '../lib/ui/icon-button';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import secretGarden from '../assets/images/secret-garden.jpg';
import treasureIsland from '../assets/images/treasure-island.jpg';
import {
  motion,
  radius,
  sizes,
  spacing,
  useTheme,
  type Theme,
} from '../lib/theme/theme';
import { toOptions } from '../utils/options';

/** Width of the card of the playground: about half of a phone screen. */
const CARD_WIDTH = sizes.hitTarget * 4;

const positions: readonly CardOverlayPosition[] = [
  'top-start',
  'top-end',
  'bottom-start',
  'bottom-end',
];
const positionOptions = toOptions(positions);

type Feedback = 'scale' | 'opacity' | 'smaller';
const feedbacks: readonly ChipOption<Feedback>[] = [
  { value: 'scale', label: 'Default' },
  { value: 'opacity', label: 'pressOpacity' },
  { value: 'smaller', label: 'pressScale={0.9}' },
];

/** The press props of each feedback, from Pressable. */
const feedbackProps: Record<
  Feedback,
  Pick<CardProps, 'pressScale' | 'pressOpacity'>
> = {
  scale: {},
  opacity: { pressScale: 1, pressOpacity: motion.pressOpacity },
  smaller: { pressScale: 0.9 },
};

/** A book cover in a CardMedia, 2:3. */
function Cover({
  image,
  children,
}: {
  image: typeof treasureIsland;
  children?: ReactNode;
}) {
  return (
    <CardMedia
      // The width gives the height, through the aspect ratio.
      layout={{ width: '100%', aspectRatio: 2 / 3 }}
      style={{ cornerRadius: radius.sm }}
    >
      <Image
        image={image}
        resizeMode="cover"
        layout={{ width: '100%', height: '100%' }}
      />
      {children}
    </CardMedia>
  );
}

/** A small label on a cover, for CardOverlay. */
function Badge({ label, theme }: { label: string; theme: Theme }) {
  return (
    <View
      layout={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs }}
      style={{ background: theme.background, cornerRadius: radius.sm }}
    >
      <Text variant="caption" color="primary">
        {label}
      </Text>
    </View>
  );
}

/** Two cards side by side, each half of the width. */
function Pair({ children }: { children: ReactNode }) {
  return (
    <View layout={{ flexDirection: 'row', gap: spacing.md }}>{children}</View>
  );
}

/** The Card screen: its parts, each CardOverlay position, the press props, a row of cards and a card without media. */
export function CardScreen() {
  const theme = useTheme();
  const [flags, setFlags] = useState({
    CardDescription: true,
    CardOverlay: true,
    onPress: true,
  });
  const [position, setPosition] = useState<CardOverlayPosition>('bottom-end');
  const [feedback, setFeedback] = useState<Feedback>('scale');
  const playground = usePressLog();
  const shelf = usePressLog();
  const overlay = usePressLog();
  const [saved, setSaved] = useState(false);

  return (
    <DemoScreen
      title="Card"
      description="Vertical tile built from Card parts: media, overlay, title and description. With onPress, it scales while pressed."
    >
      <Playground
        result={
          flags.onPress ? playground.result : 'No onPress: not pressable.'
        }
        controls={
          <>
            <Control label="Parts, and onPress">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="position of CardOverlay: bottom-end is the default">
              <ChipGroup
                options={positionOptions}
                value={position}
                onChange={setPosition}
              />
            </Control>
            <Control label="Press feedback, from Pressable">
              <ChipGroup
                options={feedbacks}
                value={feedback}
                onChange={setFeedback}
              />
            </Control>
          </>
        }
      >
        <Card
          layout={{ width: CARD_WIDTH }}
          {...feedbackProps[feedback]}
          onPress={flags.onPress ? playground.press('Card') : undefined}
        >
          <Cover image={treasureIsland}>
            {flags.CardOverlay && (
              <CardOverlay position={position}>
                <Badge label={position} theme={theme} />
              </CardOverlay>
            )}
          </Cover>
          <CardContent>
            <CardTitle>Treasure Island</CardTitle>
            {flags.CardDescription && (
              <CardDescription>Robert Louis Stevenson</CardDescription>
            )}
          </CardContent>
        </Card>
      </Playground>

      <Section
        title="In a row"
        description="Two cards with flex: 1. The first one has onPress, the second one does not."
      >
        <Preview result={shelf.result}>
          <Pair>
            <Card layout={{ flex: 1 }} onPress={shelf.press('Treasure Island')}>
              <Cover image={treasureIsland} />
              <CardContent>
                <CardTitle>Treasure Island</CardTitle>
                <CardDescription>Pressable</CardDescription>
              </CardContent>
            </Card>
            <Card layout={{ flex: 1 }}>
              <Cover image={secretGarden} />
              <CardContent>
                <CardTitle>The Secret Garden</CardTitle>
                <CardDescription>Not pressable</CardDescription>
              </CardContent>
            </Card>
          </Pair>
        </Preview>
      </Section>

      <Section
        title="Overlays"
        description="Several CardOverlays on one media, and an IconButton that takes its own press."
      >
        <Preview result={`${saved ? 'Saved' : 'Not saved'}. ${overlay.result}`}>
          <Pair>
            <Card layout={{ flex: 1 }}>
              <Cover image={treasureIsland}>
                <CardOverlay position="top-start">
                  <Badge label="top-start" theme={theme} />
                </CardOverlay>
                <CardOverlay>
                  <Badge label="bottom-end" theme={theme} />
                </CardOverlay>
              </Cover>
            </Card>
            <Card layout={{ flex: 1 }} onPress={overlay.press('Card')}>
              <Cover image={secretGarden}>
                <CardOverlay position="top-end">
                  <IconButton
                    icon={saved ? icons.heartFilled : icons.heart}
                    size="small"
                    background={theme.background}
                    color={saved ? theme.destructive : undefined}
                    onPress={() => setSaved((value) => !value)}
                  />
                </CardOverlay>
                <CardOverlay position="bottom-start">
                  <Badge label="bottom-start" theme={theme} />
                </CardOverlay>
              </Cover>
            </Card>
          </Pair>
        </Preview>
      </Section>

      <Section
        title="Without media"
        description="CardContent alone: a title, then a description that wraps."
      >
        <Preview align="start">
          <Card>
            <CardContent>
              <CardTitle>A card with no media</CardTitle>
              <CardDescription>
                The content column lays out the title and the description
              </CardDescription>
            </CardContent>
          </Card>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
