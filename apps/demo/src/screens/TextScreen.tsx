import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';

/** The Text screen: its four variants, a color override, and wrapping. */
export function TextScreen() {
  return (
    <DemoScreen
      title="Text"
      description="Body text, in four variants. Each variant has a default color, and color replaces it."
    >
      <Section
        title="Variants"
        description="body is the default. secondary and caption are in the secondary color."
      >
        <Preview>
          <Text>variant="body"</Text>
          <Text variant="strong">variant="strong"</Text>
          <Text variant="secondary">variant="secondary"</Text>
          <Text variant="caption">variant="caption"</Text>
        </Preview>
      </Section>

      <Section
        title="Color"
        description="color replaces the color of the variant."
      >
        <Preview>
          <Text color="accent">color="accent"</Text>
          <Text variant="caption" color="primary">
            variant="caption" color="primary"
          </Text>
          <Text variant="strong" color="secondary">
            variant="strong" color="secondary"
          </Text>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="A long text wraps">
          <Preview>
            <Text>
              Body text wraps on as many lines as it needs. This paragraph is
              long enough to take three or four lines on a phone.
            </Text>
          </Preview>
        </Control>
        <Control label="numberOfLines={2}: it is cut after two lines">
          <Preview>
            <Text numberOfLines={2}>
              With numberOfLines, the same paragraph stops after two lines. This
              paragraph is long enough to take three or four lines on a phone.
            </Text>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
