import { View } from 'nitro-ui-renderer';
import { Skeleton } from '../lib/ui/skeleton';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Specimens } from '../components/atoms/Specimens';
import { radius, sizes, spacing } from '../lib/theme/theme';

/** Side of the squares of the radius examples. */
const SQUARE = sizes.hitTarget + spacing.lg;

/** A loading list row: a round picture and two lines. */
function LoadingRow() {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
      }}
    >
      <Skeleton
        width={sizes.hitTarget}
        height={sizes.hitTarget}
        radius={radius.full(sizes.hitTarget)}
      />
      <View layout={{ flex: 1, gap: spacing.sm }}>
        <Skeleton width="70%" height={16} radius={radius.sm} />
        <Skeleton width="40%" height={12} radius={radius.sm} />
      </View>
    </View>
  );
}

/** The Skeleton screen: a loading list made of skeletons, then its width, height and radius. */
export function SkeletonScreen() {
  return (
    <DemoScreen
      title="Skeleton"
      description="Loading placeholder: a muted block whose opacity pulses."
    >
      <Section
        title="A loading list"
        description="Rows made of skeletons, laid out by the screen."
      >
        <Preview>
          <View layout={{ gap: spacing.lg }}>
            <LoadingRow />
            <LoadingRow />
            <LoadingRow />
          </View>
        </Preview>
      </Section>

      <Section title="Size">
        <Control label="width and height in points: 200 and 120 wide, 20 high">
          <Preview align="start">
            <Skeleton width={200} height={20} />
            <Skeleton width={120} height={20} />
          </Preview>
        </Control>
        <Control label="width as a percentage: 100%, 60%">
          <Preview>
            <Skeleton width="100%" height={16} />
            <Skeleton width="60%" height={16} />
          </Preview>
        </Control>
      </Section>

      <Section title="Radius" description="radius.md is the default.">
        <Preview>
          <Specimens>
            <Specimen label="radius.md">
              <Skeleton width={SQUARE} height={SQUARE} />
            </Specimen>
            <Specimen label="0">
              <Skeleton width={SQUARE} height={SQUARE} radius={0} />
            </Specimen>
            <Specimen label="A circle">
              <Skeleton
                width={SQUARE}
                height={SQUARE}
                radius={radius.full(SQUARE)}
              />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
