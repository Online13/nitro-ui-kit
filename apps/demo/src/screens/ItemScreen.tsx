import { Image } from 'nitro-ui-renderer';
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
} from '../lib/ui/item';
import { Avatar } from '../lib/ui/avatar';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import maya from '../assets/images/maya.png';
import treasureIsland from '../assets/images/treasure-island.jpg';
import { motion, sizes, useTheme } from '../lib/theme/theme';

/** The ItemGroup fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The Item screen: each ItemMedia variant, the content, the press look, ItemActions and ItemGroup. */
export function ItemScreen() {
  const theme = useTheme();
  const rows = usePressLog();
  const feedback = usePressLog();
  const actions = usePressLog();

  return (
    <DemoScreen
      title="Item"
      description="Composable list row: media, title, description and actions. With onPress, a pressed row gets the muted background."
    >
      <Example caption="ItemMedia: default, icon, image" layout={fill}>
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
              <Image
                image={treasureIsland}
                resizeMode="cover"
                layout={{ width: sizes.hitTarget, height: sizes.hitTarget }}
              />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>variant="image"</ItemTitle>
              <ItemDescription>An image clipped to a square</ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </Example>

      <Example
        caption="ItemContent: a title alone, or with a description"
        layout={fill}
      >
        <ItemGroup>
          <Item>
            <ItemContent>
              <ItemTitle>Title only</ItemTitle>
            </ItemContent>
          </Item>
          <Item>
            <ItemContent>
              <ItemTitle>Title</ItemTitle>
              <ItemDescription>
                A description that is long enough to wrap on a second line
              </ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </Example>

      <Example
        caption="onPress: pressed, the row gets the muted background. No onPress: not pressable."
        result={rows.result}
        layout={fill}
      >
        <ItemGroup>
          <Item onPress={rows.press('First row')}>
            <ItemContent>
              <ItemTitle>Pressable</ItemTitle>
            </ItemContent>
            <ItemActions>
              <Icon source={icons.chevronForward} color={theme.onMuted} />
            </ItemActions>
          </Item>
          <Item onPress={rows.press('Second row')}>
            <ItemContent>
              <ItemTitle>Pressable too</ItemTitle>
            </ItemContent>
            <ItemActions>
              <Icon source={icons.chevronForward} color={theme.onMuted} />
            </ItemActions>
          </Item>
          <Item>
            <ItemContent>
              <ItemTitle>Not pressable</ItemTitle>
            </ItemContent>
          </Item>
        </ItemGroup>
      </Example>

      <Example
        caption="pressScale and pressOpacity replace the muted background"
        result={feedback.result}
        layout={fill}
      >
        <ItemGroup>
          <Item
            pressScale={motion.pressScale}
            onPress={feedback.press('pressScale')}
          >
            <ItemContent>
              <ItemTitle>{'pressScale={motion.pressScale}'}</ItemTitle>
            </ItemContent>
          </Item>
          <Item
            pressOpacity={motion.pressOpacity}
            onPress={feedback.press('pressOpacity')}
          >
            <ItemContent>
              <ItemTitle>{'pressOpacity={motion.pressOpacity}'}</ItemTitle>
            </ItemContent>
          </Item>
        </ItemGroup>
      </Example>

      <Example
        caption="ItemActions: a row at the end, here a text and an IconButton that takes its own press"
        result={actions.result}
        layout={fill}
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
      </Example>

      <Example
        caption="Item without ItemGroup: no border, no separator"
        layout={fill}
      >
        <Item>
          <ItemContent>
            <ItemTitle>A row on its own</ItemTitle>
            <ItemDescription>Lays out the same parts</ItemDescription>
          </ItemContent>
        </Item>
      </Example>
    </DemoScreen>
  );
}
