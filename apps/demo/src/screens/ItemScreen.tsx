import { useState } from 'react';
import { Image } from 'nitro-ui-renderer';
import { Avatar } from '../lib/ui/avatar';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { Icon } from '../lib/ui/icon';
import { IconButton } from '../lib/ui/icon-button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  type ItemProps,
} from '../lib/ui/item';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Section } from '../components/molecules/Section';
import { Result } from '../components/atoms/Result';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import maya from '../assets/images/maya.png';
import treasureIsland from '../assets/images/treasure-island.jpg';
import { motion, sizes, useTheme } from '../lib/theme/theme';

type Media = 'none' | 'default' | 'icon' | 'image';
const medias: readonly ChipOption<Media>[] = [
  { value: 'none', label: 'None' },
  { value: 'default', label: 'default' },
  { value: 'icon', label: 'icon' },
  { value: 'image', label: 'image' },
];

type Feedback = 'highlight' | 'scale' | 'opacity';
const feedbacks: readonly ChipOption<Feedback>[] = [
  { value: 'highlight', label: 'Default' },
  { value: 'scale', label: 'pressScale' },
  { value: 'opacity', label: 'pressOpacity' },
];

/** The press props of each feedback. pressScale and pressOpacity replace the muted background. */
const feedbackProps: Record<
  Feedback,
  Pick<ItemProps, 'pressScale' | 'pressOpacity'>
> = {
  highlight: {},
  scale: { pressScale: motion.pressScale },
  opacity: { pressOpacity: motion.pressOpacity },
};

/** The picture of a row, in an ItemMedia variant="image". */
function Cover() {
  return (
    <Image
      image={treasureIsland}
      resizeMode="cover"
      layout={{ width: sizes.hitTarget, height: sizes.hitTarget }}
    />
  );
}

/** The Item screen: each ItemMedia variant, the content, the press look, ItemActions and ItemGroup. */
export function ItemScreen() {
  const theme = useTheme();
  const [media, setMedia] = useState<Media>('icon');
  const [feedback, setFeedback] = useState<Feedback>('highlight');
  const [flags, setFlags] = useState({
    ItemDescription: true,
    ItemActions: true,
    onPress: true,
  });
  const playground = usePressLog();
  const actions = usePressLog();

  return (
    <DemoScreen
      title="Item"
      description="Composable list row: media, title, description and actions. With onPress, a pressed row gets the muted background."
    >
      <Playground
        flush
        result={
          flags.onPress ? playground.result : 'No onPress: not pressable.'
        }
        controls={
          <>
            <Control label="variant of ItemMedia: any content, an icon on a muted square, an image clipped to a square">
              <ChipGroup options={medias} value={media} onChange={setMedia} />
            </Control>
            <Control label="Parts, and onPress">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="Press feedback: the muted background, or pressScale or pressOpacity in its place">
              <ChipGroup
                options={feedbacks}
                value={feedback}
                onChange={setFeedback}
              />
            </Control>
          </>
        }
      >
        <Item
          {...feedbackProps[feedback]}
          onPress={flags.onPress ? playground.press('Row') : undefined}
        >
          {media === 'default' && (
            <ItemMedia>
              <Avatar source={maya} />
            </ItemMedia>
          )}
          {media === 'icon' && (
            <ItemMedia variant="icon">
              <Icon source={icons.star} />
            </ItemMedia>
          )}
          {media === 'image' && (
            <ItemMedia variant="image">
              <Cover />
            </ItemMedia>
          )}
          <ItemContent>
            <ItemTitle>Treasure Island</ItemTitle>
            {flags.ItemDescription && (
              <ItemDescription>Robert Louis Stevenson</ItemDescription>
            )}
          </ItemContent>
          {flags.ItemActions && (
            <ItemActions>
              <Icon source={icons.chevronForward} color={theme.onMuted} />
            </ItemActions>
          )}
        </Item>
      </Playground>

      <Section
        title="In a group"
        description="ItemGroup draws the border and the separators. The rows show the three ItemMedia variants."
      >
        <ItemGroup>
          <Item>
            <ItemMedia>
              <Avatar source={maya} />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>variant="default"</ItemTitle>
              <ItemDescription>Any content, here an Avatar</ItemDescription>
            </ItemContent>
          </Item>
          <Item>
            <ItemMedia variant="icon">
              <Icon source={icons.star} />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>variant="icon"</ItemTitle>
              <ItemDescription>An icon on a muted square</ItemDescription>
            </ItemContent>
          </Item>
          <Item>
            <ItemMedia variant="image">
              <Cover />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>variant="image"</ItemTitle>
              <ItemDescription>An image clipped to a square</ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </Section>

      <Section
        title="Actions"
        description="ItemActions is a row at the end, here a text and an IconButton that takes its own press."
      >
        <ItemGroup>
          <Item onPress={actions.press('Row')}>
            <ItemMedia variant="icon">
              <Icon source={icons.heart} />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Favorites</ItemTitle>
              <ItemDescription>12 books</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Text variant="secondary">New</Text>
              <IconButton
                icon={icons.close}
                onPress={actions.press('IconButton')}
              />
            </ItemActions>
          </Item>
        </ItemGroup>
        <Result>{actions.result}</Result>
      </Section>

      <Section title="Edge cases">
        <Control label="A long description wraps">
          <ItemGroup>
            <Item>
              <ItemContent>
                <ItemTitle>Title</ItemTitle>
                <ItemDescription>
                  A description that is long enough to wrap on a second line of
                  the row
                </ItemDescription>
              </ItemContent>
            </Item>
          </ItemGroup>
        </Control>
        <Control label="Without ItemGroup: no border, no separator">
          <Item>
            <ItemContent>
              <ItemTitle>A row on its own</ItemTitle>
              <ItemDescription>Lays out the same parts</ItemDescription>
            </ItemContent>
          </Item>
        </Control>
      </Section>
    </DemoScreen>
  );
}
