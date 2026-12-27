import { Platform } from 'nitro-ui-core';
import { Icon } from '../lib/ui/icon';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Specimens } from '../components/atoms/Specimens';
import { icons, svgIcons } from '../assets/icons';
import { useTheme } from '../lib/theme/theme';

/** The label of an icon of `icons`: an SF Symbol on iOS, a bundled SVG on Android. */
const platformSource = Platform.OS === 'ios' ? 'SF Symbol' : 'SVG';

/** The Icon screen: its sizes, its color, and the two kinds of source. */
export function IconScreen() {
  const theme = useTheme();
  return (
    <DemoScreen
      title="Icon"
      description="Icon from an image, or an SF Symbol on iOS. Every visible pixel takes the color."
    >
      <Section title="Sizes" description="size, in points. 24 is the default.">
        <Preview>
          <Specimens>
            <Specimen label="16">
              <Icon source={icons.star} size={16} />
            </Specimen>
            <Specimen label="24">
              <Icon source={icons.star} />
            </Specimen>
            <Specimen label="32">
              <Icon source={icons.star} size={32} />
            </Specimen>
            <Specimen label="48">
              <Icon source={icons.star} size={48} />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="Colors"
        description="color takes any color of the theme. The text color is the default."
      >
        <Preview>
          <Specimens>
            <Specimen label="text">
              <Icon source={icons.heartFilled} />
            </Specimen>
            <Specimen label="accent">
              <Icon source={icons.heartFilled} color={theme.accent} />
            </Specimen>
            <Specimen label="destructive">
              <Icon source={icons.heartFilled} color={theme.destructive} />
            </Specimen>
            <Specimen label="onMuted">
              <Icon source={icons.heartFilled} color={theme.onMuted} />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="Source"
        description={
          Platform.OS === 'ios'
            ? 'An SF Symbol, then the same icon as a bundled SVG.'
            : 'A bundled SVG. SF Symbols exist on iOS only.'
        }
      >
        <Preview>
          <Specimens>
            <Specimen label={platformSource}>
              <Icon source={icons.heart} size={32} />
            </Specimen>
            <Specimen label="SVG">
              <Icon source={svgIcons.heart} size={32} />
            </Specimen>
            <Specimen label={platformSource}>
              <Icon source={icons.star} size={32} />
            </Specimen>
            <Specimen label="SVG">
              <Icon source={svgIcons.star} size={32} />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the image, here alignSelf: 'flex-end'."
      >
        <Preview>
          <Icon source={icons.star} layout={{ alignSelf: 'flex-end' }} />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
