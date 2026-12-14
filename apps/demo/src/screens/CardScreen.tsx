import { useState, type ReactNode } from 'react';
import { Image, View } from 'nitro-ui-renderer';
import {
  Card,
  CardContent,
  CardDescription,
  CardMedia,
  CardOverlay,
  CardTitle,
} from '../lib/ui/card';
import { IconButton } from '../lib/ui/icon-button';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import secretGarden from '../assets/images/secret-garden.jpg';
import treasureIsland from '../assets/images/treasure-island.jpg';
import {
  motion,
  radius,
  spacing,
  useTheme,
  type Theme,
} from '../lib/theme/theme';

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
    <View
      layout={{ flexDirection: 'row', gap: spacing.md, alignSelf: 'stretch' }}
    >
      {children}
    </View>
  );
}

/** The Card screen: a pressable card, each CardOverlay position, the press props and CardContent. */
export function CardScreen() {
  const theme = useTheme();
  const cards = usePressLog();
  const feedback = usePressLog();
  const overlay = usePressLog();
  const [saved, setSaved] = useState(false);

  return (
    <DemoScreen
      title="Card"
      description="Vertical tile built from Card parts: media, overlay, title and description. With onPress, it scales while pressed."
    >
      <Example
        caption="onPress: the card scales while pressed. No onPress: not pressable."
        result={cards.result}
      >
        <Pair>
          <Card layout={{ flex: 1 }} onPress={cards.press('Treasure Island')}>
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
      </Example>

      <Example caption="CardOverlay position: top-start, top-end, bottom-start, bottom-end (the default)">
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
          <Card layout={{ flex: 1 }}>
            <Cover image={secretGarden}>
              <CardOverlay position="top-end">
                <Badge label="top-end" theme={theme} />
              </CardOverlay>
              <CardOverlay position="bottom-start">
                <Badge label="bottom-start" theme={theme} />
              </CardOverlay>
            </Cover>
          </Card>
        </Pair>
      </Example>

      <Example
        caption="An IconButton in a CardOverlay takes its own press"
        result={`${saved ? 'Saved' : 'Not saved'}. ${overlay.result}`}
      >
        <Pair>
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
            </Cover>
            <CardContent>
              <CardTitle>The Secret Garden</CardTitle>
              <CardDescription>Frances Hodgson Burnett</CardDescription>
            </CardContent>
          </Card>
          <View layout={{ flex: 1 }} />
        </Pair>
      </Example>

      <Example
        caption="pressScale and pressOpacity, from Pressable"
        result={feedback.result}
      >
        <Pair>
          <Card
            layout={{ flex: 1 }}
            pressScale={1}
            pressOpacity={motion.pressOpacity}
            onPress={feedback.press('pressOpacity')}
          >
            <Cover image={treasureIsland} />
            <CardContent>
              <CardTitle>pressOpacity</CardTitle>
              <CardDescription>{'pressScale={1}'}</CardDescription>
            </CardContent>
          </Card>
          <Card
            layout={{ flex: 1 }}
            pressScale={0.9}
            onPress={feedback.press('pressScale={0.9}')}
          >
            <Cover image={secretGarden} />
            <CardContent>
              <CardTitle>{'pressScale={0.9}'}</CardTitle>
            </CardContent>
          </Card>
        </Pair>
      </Example>

      <Example caption="CardContent without media: a title, then a description that wraps">
        <Card>
          <CardContent>
            <CardTitle>A card with no media</CardTitle>
            <CardDescription>
              The content column lays out the title and the description
            </CardDescription>
          </CardContent>
        </Card>
      </Example>
    </DemoScreen>
  );
}
