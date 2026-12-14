import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../lib/ui/button';
import { ChipGroup, type ChipOption } from '../lib/ui/chip-group';
import { IconButton } from '../lib/ui/icon-button';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '../lib/ui/item';
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '../lib/ui/section-header';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { spacing } from '../lib/theme/theme';

type Action = 'none' | 'link' | 'icon';
const actions: readonly ChipOption<Action>[] = [
  { value: 'none', label: 'None' },
  { value: 'link', label: 'Button variant="link"' },
  { value: 'icon', label: 'IconButton' },
];

/** The SectionHeader screen: a title, a description and an action, alone and above a list. */
export function SectionHeaderScreen() {
  const [action, setAction] = useState<Action>('link');
  const [flags, setFlags] = useState({
    SectionHeaderDescription: true,
    'Long title': false,
  });
  const playground = usePressLog();
  const seeAll = usePressLog();

  return (
    <DemoScreen
      title="SectionHeader"
      description="Header of a content section: a title, an optional description, and an action aligned with the last line."
    >
      <Playground
        align="stretch"
        result={action === 'none' ? undefined : playground.result}
        controls={
          <>
            <Control label="SectionHeaderAction">
              <ChipGroup
                options={actions}
                value={action}
                onChange={setAction}
              />
            </Control>
            <Control label="A long title wraps">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle>
              {flags['Long title']
                ? 'A section title long enough to wrap on two lines'
                : 'Top rated'}
            </SectionHeaderTitle>
            {flags.SectionHeaderDescription && (
              <SectionHeaderDescription>
                Based on available ratings
              </SectionHeaderDescription>
            )}
          </SectionHeaderContent>
          {action === 'link' && (
            <SectionHeaderAction>
              <Button variant="link" onPress={playground.press('See all')}>
                <ButtonText>See all</ButtonText>
              </Button>
            </SectionHeaderAction>
          )}
          {action === 'icon' && (
            <SectionHeaderAction>
              <IconButton
                icon={icons.search}
                onPress={playground.press('Search')}
              />
            </SectionHeaderAction>
          )}
        </SectionHeader>
      </Playground>

      <Section
        title="Above a list"
        description="The header, then the content of its section, spacing.sm under it."
      >
        <Preview result={seeAll.result}>
          <View layout={{ gap: spacing.sm }}>
            <SectionHeader>
              <SectionHeaderContent>
                <SectionHeaderTitle>Most published</SectionHeaderTitle>
                <SectionHeaderDescription>
                  Books with the most editions
                </SectionHeaderDescription>
              </SectionHeaderContent>
              <SectionHeaderAction>
                <Button variant="link" onPress={seeAll.press('See all')}>
                  <ButtonText>See all</ButtonText>
                </Button>
              </SectionHeaderAction>
            </SectionHeader>
            <ItemGroup>
              <Item>
                <ItemContent>
                  <ItemTitle>Treasure Island</ItemTitle>
                  <ItemDescription>Robert Louis Stevenson</ItemDescription>
                </ItemContent>
              </Item>
              <Item>
                <ItemContent>
                  <ItemTitle>The Secret Garden</ItemTitle>
                  <ItemDescription>Frances Hodgson Burnett</ItemDescription>
                </ItemContent>
              </Item>
            </ItemGroup>
          </View>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
