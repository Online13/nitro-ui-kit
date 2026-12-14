import { Fragment, useState } from 'react';
import { View, type ViewProps } from 'nitro-ui-renderer';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { Divider } from '../lib/ui/divider';
import { Icon } from '../lib/ui/icon';
import { Item, ItemContent, ItemMedia, ItemTitle } from '../lib/ui/item';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { icons } from '../assets/icons';
import { sizes, spacing } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

type Orientation = 'horizontal' | 'vertical';
const orientations = toOptions<Orientation>(['horizontal', 'vertical']);

type Spacing = 'none' | 'space' | 'inset';

/** The `layout` of the playground Divider, for each orientation. */
const layouts: Record<
  Orientation,
  Record<Spacing, { label: string; layout?: ViewProps['layout'] }>
> = {
  horizontal: {
    none: { label: 'None' },
    space: {
      label: 'marginVertical: spacing.lg',
      layout: { marginVertical: spacing.lg },
    },
    inset: {
      label: 'marginLeft: spacing.xl',
      layout: { marginLeft: spacing.xl },
    },
  },
  vertical: {
    none: { label: 'None' },
    space: {
      label: 'marginHorizontal: spacing.lg',
      layout: { marginHorizontal: spacing.lg },
    },
    inset: {
      label: 'marginVertical: spacing.sm',
      layout: { marginVertical: spacing.sm },
    },
  },
};

/** Inset of a list Divider: the Item padding, the `icon` media and the gap after it. */
const afterMedia = spacing.lg + (sizes.hitTarget - spacing.xs) + spacing.md;

const settings = ['Notifications', 'Downloads', 'Reading goals'];

const stats = [
  { value: '128', label: 'Books' },
  { value: '42', label: 'Authors' },
  { value: '7', label: 'Lists' },
];

/** A list of settings rows, with a Divider between them, inset by `marginLeft`. */
function SettingsList({ inset }: { inset?: number }) {
  return (
    <View>
      {settings.map((title, index) => (
        <Fragment key={title}>
          {index > 0 && (
            <Divider
              layout={inset === undefined ? undefined : { marginLeft: inset }}
            />
          )}
          <Item>
            <ItemMedia variant="icon">
              <Icon source={icons.star} />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{title}</ItemTitle>
            </ItemContent>
          </Item>
        </Fragment>
      ))}
    </View>
  );
}

/** The Divider screen: its orientation and layout, in a list with an inset, and in a row. */
export function DividerScreen() {
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  const [space, setSpace] = useState<Spacing>('none');
  const spaceOptions: readonly ChipOption<Spacing>[] = (
    ['none', 'space', 'inset'] as const
  ).map((value) => ({ value, label: layouts[orientation][value].label }));
  const { layout } = layouts[orientation][space];

  return (
    <DemoScreen
      title="Divider"
      description="Thin line between two blocks of content, in the border color. The space around it and an inset are margins of layout."
    >
      <Playground
        align="stretch"
        controls={
          <>
            <Control label="orientation">
              <SegmentedControl
                options={orientations}
                value={orientation}
                onChange={setOrientation}
              />
            </Control>
            <Control label="layout">
              <ChipGroup
                options={spaceOptions}
                value={space}
                onChange={setSpace}
              />
            </Control>
          </>
        }
      >
        {orientation === 'horizontal' ? (
          <View>
            <Text>Above the line</Text>
            <Divider layout={layout} />
            <Text>Below the line</Text>
          </View>
        ) : (
          <View
            layout={{
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'center',
              height: sizes.hitTarget,
            }}
          >
            <Text>Before</Text>
            <Divider orientation="vertical" layout={layout} />
            <Text>After</Text>
          </View>
        )}
      </Playground>

      <Section
        title="In a list"
        description="Between Item rows. The line spans the row, or starts after the media with marginLeft."
      >
        <Control label="Full width">
          <Preview flush>
            <SettingsList />
          </Preview>
        </Control>
        <Control label="marginLeft: after the ItemMedia">
          <Preview flush>
            <SettingsList inset={afterMedia} />
          </Preview>
        </Control>
      </Section>

      <Section
        title="In a row"
        description={`orientation="vertical" takes the height of the row.`}
      >
        <Preview>
          <View layout={{ flexDirection: 'row' }}>
            {stats.map((stat, index) => (
              <Fragment key={stat.label}>
                {index > 0 && <Divider orientation="vertical" />}
                <View layout={{ flex: 1, alignItems: 'center' }}>
                  <Title>{stat.value}</Title>
                  <Text variant="caption">{stat.label}</Text>
                </View>
              </Fragment>
            ))}
          </View>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
