import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';

/** The Text screen: its four variants, a color override, and wrapping. */
export function TextScreen() {
  return (
    <DemoScreen
      title="Text"
      description="Body text, in four variants. Each variant has a default color, and color replaces it."
    >
      <Example caption="variant: body (the default), strong, secondary, caption">
        <Text>variant="body"</Text>
        <Text variant="strong">variant="strong"</Text>
        <Text variant="secondary">variant="secondary"</Text>
        <Text variant="caption">variant="caption"</Text>
      </Example>

      <Example caption="color replaces the color of the variant">
        <Text color="accent">color="accent"</Text>
        <Text variant="caption" color="primary">
          variant="caption" color="primary"
        </Text>
        <Text variant="strong" color="secondary">
          variant="strong" color="secondary"
        </Text>
      </Example>

      <Example caption="A long text wraps, and numberOfLines={2} cuts it">
        <Text>
          Body text wraps on as many lines as it needs. This paragraph is long
          enough to take three or four lines on a phone.
        </Text>
        <Text numberOfLines={2}>
          With numberOfLines, the same paragraph stops after two lines. This
          paragraph is long enough to take three or four lines on a phone.
        </Text>
      </Example>
    </DemoScreen>
  );
}
