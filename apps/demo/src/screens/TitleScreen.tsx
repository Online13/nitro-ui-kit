import { Title } from '../lib/ui/title';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';

/** The Title screen: its three sizes, and the BaseText props it passes on. */
export function TitleScreen() {
  return (
    <DemoScreen
      title="Title"
      description="Headings, in three sizes. Built on BaseText: it takes its color and weight props."
    >
      <Example caption="size: large (largeTitle), medium (title), small (heading, the default)">
        <Title size="large">size="large"</Title>
        <Title size="medium">size="medium"</Title>
        <Title>size="small"</Title>
      </Example>

      <Example caption="color and weight, from BaseText">
        <Title color="secondary">color="secondary"</Title>
        <Title color="accent">color="accent"</Title>
        <Title weight="regular">weight="regular"</Title>
      </Example>

      <Example caption="numberOfLines={1}: a long title is cut">
        <Title numberOfLines={1}>
          A heading far too long to fit on one line of the screen
        </Title>
      </Example>
    </DemoScreen>
  );
}
