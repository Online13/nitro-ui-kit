import { View } from 'nitro-ui-renderer';
import { Skeleton } from '../lib/ui/skeleton';
import { Example } from '../components/molecules/Example';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { radius, sizes, spacing } from '../lib/theme/theme';

/** The skeletons fill the width of their example. */
const fill = { alignItems: 'stretch' } as const;

/** The Skeleton screen: its width, height and radius, and a row of skeletons. */
export function SkeletonScreen() {
  return (
    <DemoScreen
      title="Skeleton"
      description="Loading placeholder: a muted block whose opacity pulses."
    >
      <Example caption="width and height in points">
        <Skeleton width={200} height={20} />
        <Skeleton width={120} height={20} />
      </Example>

      <Example caption="width as a percentage: 100%, 60%" layout={fill}>
        <Skeleton width="100%" height={16} />
        <Skeleton width="60%" height={16} />
      </Example>

      <Example caption="radius: radius.md (the default), 0, a circle">
        <View layout={{ flexDirection: 'row', gap: spacing.md }}>
          <Skeleton width={64} height={64} />
          <Skeleton width={64} height={64} radius={0} />
          <Skeleton
            width={sizes.avatar}
            height={sizes.avatar}
            radius={radius.full(sizes.avatar)}
          />
        </View>
      </Example>

      <Example
        caption="A row, made of skeletons in the screen layout"
        layout={fill}
      >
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
      </Example>
    </DemoScreen>
  );
}
