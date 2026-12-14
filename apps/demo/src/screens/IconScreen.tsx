import { Platform } from 'nitro-ui-core';
import { Icon } from '../lib/ui/icon';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import { icons, svgIcons } from '../assets/icons';
import { useTheme } from '../lib/theme/theme';

/** The Icon screen: its sizes, its color, and the two kinds of source. */
export function IconScreen() {
  const theme = useTheme();
  return (
    <DemoScreen
      title="Icon"
      description="Icon from an image, or an SF Symbol on iOS. Every visible pixel takes the color."
    >
      <Example caption="size: 16, 24 (the default, sizes.icon), 32, 48">
        <Row>
          <Icon source={icons.star} size={16} />
          <Icon source={icons.star} />
          <Icon source={icons.star} size={32} />
          <Icon source={icons.star} size={48} />
        </Row>
      </Example>

      <Example caption="color: theme text (the default), accent, destructive, onMuted">
        <Row>
          <Icon source={icons.heartFilled} />
          <Icon source={icons.heartFilled} color={theme.accent} />
          <Icon source={icons.heartFilled} color={theme.destructive} />
          <Icon source={icons.heartFilled} color={theme.onMuted} />
        </Row>
      </Example>

      <Example
        caption={
          Platform.OS === 'ios'
            ? 'source: an SF Symbol, then a bundled SVG'
            : 'source: a bundled SVG (SF Symbols exist on iOS only)'
        }
      >
        <Row>
          <Icon source={icons.heart} size={32} />
          <Icon source={svgIcons.heart} size={32} />
          <Icon source={icons.star} size={32} />
          <Icon source={svgIcons.star} size={32} />
        </Row>
      </Example>
    </DemoScreen>
  );
}
