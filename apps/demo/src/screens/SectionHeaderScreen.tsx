import { Button, ButtonText } from '../lib/ui/button';
import { IconButton } from '../lib/ui/icon-button';
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '../lib/ui/section-header';
import { Example } from '../components/molecules/Example';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';

/** The header fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The SectionHeader screen: a title, a description and an action. */
export function SectionHeaderScreen() {
  const seeAll = usePressLog();
  const icon = usePressLog();

  return (
    <DemoScreen
      title="SectionHeader"
      description="Header of a content section: a title, an optional description, and an action aligned with the last line."
    >
      <Example caption="SectionHeaderTitle alone" layout={fill}>
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle>Top rated</SectionHeaderTitle>
          </SectionHeaderContent>
        </SectionHeader>
      </Example>

      <Example caption="With SectionHeaderDescription" layout={fill}>
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle>Top rated</SectionHeaderTitle>
            <SectionHeaderDescription>
              Based on available ratings
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </Example>

      <Example
        caption={'SectionHeaderAction: a Button variant="link"'}
        result={seeAll.result}
        layout={fill}
      >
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
      </Example>

      <Example
        caption="SectionHeaderAction: an IconButton, and a long title that wraps"
        result={icon.result}
        layout={fill}
      >
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle>
              A section title long enough to wrap on two lines
            </SectionHeaderTitle>
          </SectionHeaderContent>
          <SectionHeaderAction>
            <IconButton icon={icons.search} onPress={icon.press('Search')} />
          </SectionHeaderAction>
        </SectionHeader>
      </Example>
    </DemoScreen>
  );
}
