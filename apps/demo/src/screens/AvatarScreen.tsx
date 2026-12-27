import { useState } from 'react';
import { Avatar, type AvatarSize } from '../lib/ui/avatar';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../lib/ui/item';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Specimens } from '../components/atoms/Specimens';
import maya from '../assets/images/maya.png';
import { toOptions } from '../utils/options';

const sizeOptions = toOptions<AvatarSize>(['medium', 'large']);

/** What the Avatar draws, from the props that are set. */
function shown(source: boolean, fallback: boolean): string {
  if (source && fallback) return 'source and fallback: the source wins.';
  if (source) return 'source: a picture.';
  if (fallback) return 'fallback: initials on a muted circle.';
  return 'No source and no fallback: an empty circle.';
}

/** The Avatar screen: a picture and the fallback, in both sizes. */
export function AvatarScreen() {
  const [size, setSize] = useState<AvatarSize>('large');
  const [flags, setFlags] = useState({ source: true, fallback: true });

  return (
    <DemoScreen
      title="Avatar"
      description="Round picture of a person. Without a source, it shows the fallback on a muted circle."
    >
      <Playground
        result={shown(flags.source, flags.fallback)}
        controls={
          <>
            <Control label="size">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control label="Props that are set">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Avatar
          source={flags.source ? maya : undefined}
          fallback={flags.fallback ? 'MA' : undefined}
          size={size}
        />
      </Playground>

      <Section
        title="Sizes"
        description="medium (the default) and large, with a picture and with the fallback."
      >
        <Preview>
          <Specimens>
            <Specimen label="medium">
              <Avatar source={maya} />
            </Specimen>
            <Specimen label="large">
              <Avatar source={maya} size="large" />
            </Specimen>
            <Specimen label="medium">
              <Avatar fallback="MA" />
            </Specimen>
            <Specimen label="large">
              <Avatar fallback="MA" size="large" />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section title="In a list" description="In the ItemMedia of an Item.">
        <ItemGroup>
          <Item>
            <ItemMedia>
              <Avatar source={maya} />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Maya</ItemTitle>
              <ItemDescription>With a picture</ItemDescription>
            </ItemContent>
          </Item>
          <Item>
            <ItemMedia>
              <Avatar fallback="JH" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Jim Hawkins</ItemTitle>
              <ItemDescription>With the fallback</ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the circle, here alignSelf: 'flex-end'."
      >
        <Preview>
          <Avatar source={maya} layout={{ alignSelf: 'flex-end' }} />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
