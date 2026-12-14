import { Title } from '../lib/ui/title';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';

/** The Title screen: its three sizes, and the BaseText props it passes on. */
export function TitleScreen() {
  return (
    <DemoScreen
      title="Title"
      description="Headings, in three sizes. Built on BaseText: it takes its color and weight props."
    >
      <Section
        title="Sizes"
        description="large (largeTitle), medium (title), small (heading, the default)."
      >
        <Preview>
          <Title size="large">Large title</Title>
          <Title size="medium">Medium title</Title>
          <Title>Small title</Title>
        </Preview>
      </Section>

      <Section title="From BaseText" description="color and weight.">
        <Preview>
          <Title color="secondary">color="secondary"</Title>
          <Title color="accent">color="accent"</Title>
          <Title weight="regular">weight="regular"</Title>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="A long title wraps">
          <Preview>
            <Title>
              A heading far too long to fit on one line of the screen
            </Title>
          </Preview>
        </Control>
        <Control label="numberOfLines={1}: it is cut">
          <Preview>
            <Title numberOfLines={1}>
              A heading far too long to fit on one line of the screen
            </Title>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
