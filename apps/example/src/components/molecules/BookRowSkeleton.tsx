import { View } from 'nitro-ui-renderer';
import { covers, radius, spacing, typography } from '../../lib/theme/theme';
import { Skeleton } from '../../lib/ui/skeleton';

export interface BookRowSkeletonProps {
  /** Number of rows. Default: 1. */
  count?: number;
}

/** One line of text: a pill as tall as the font size of that line. */
function Line({ height, width }: { height: number; width: `${number}%` }) {
  return (
    <Skeleton width={width} height={height} radius={radius.full(height)} />
  );
}

/**
 * Loading placeholder of `BookRow`: the same margins, gap and small cover, so the list keeps its
 * height when the rows arrive. Three lines stand for the title, the description and the metric.
 */
export function BookRowSkeleton({ count = 1 }: BookRowSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          layout={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.screen,
            paddingVertical: spacing.sm,
            gap: spacing.md + spacing.xxs,
          }}
        >
          <Skeleton
            width={covers.small.width}
            height={covers.small.height}
            radius={covers.radius}
          />
          <View layout={{ flexDirection: 'column', flex: 1, gap: spacing.sm }}>
            <Line height={typography.bodyStrong.fontSize} width="80%" />
            <Line height={typography.secondary.fontSize} width="55%" />
            <Line height={typography.caption.fontSize} width="35%" />
          </View>
        </View>
      ))}
    </>
  );
}
