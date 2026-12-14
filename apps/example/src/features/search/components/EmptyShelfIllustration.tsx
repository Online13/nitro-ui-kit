import { View } from 'nitro-ui-renderer';
import { Shelf } from '../../../components/atoms/Shelf';
import { covers, sizes, spacing, useTheme } from '../../../lib/theme/theme';

/** Thickness of a dash. */
const STROKE = spacing.xxs;
/** Length of a dash. */
const DASH = spacing.xs;
/** Space between two dashes. */
const DASH_GAP = spacing.xxs;
/** Width of a book outline. */
const BOOK_WIDTH = spacing.md + spacing.xxs;
/** Heights of the three book outlines, left to right. */
const BOOK_HEIGHTS = [
  sizes.hitTarget + spacing.sm,
  sizes.hitTarget + spacing.xl,
  sizes.hitTarget,
];
/** Width of the shelf under the books. */
const SHELF_WIDTH = covers.small.width + spacing.lg;

/** Number of dashes that fit in `length`, at least one. */
function dashCount(length: number): number {
  return Math.max(1, Math.floor((length + DASH_GAP) / (DASH + DASH_GAP)));
}

/** A dashed line: dashes along `length`, `STROKE` thick. */
function DashedLine({
  length,
  vertical,
  spread,
}: {
  length: number;
  vertical: boolean;
  /** True: first and last dashes at the ends. False: the dashes are centered. */
  spread: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      layout={{
        flexDirection: vertical ? 'column' : 'row',
        justifyContent: spread ? 'space-between' : 'center',
        gap: spread ? undefined : DASH_GAP,
        width: vertical ? STROKE : length,
        height: vertical ? length : STROKE,
      }}
    >
      {Array.from({ length: dashCount(length) }, (_, index) => (
        <View
          key={index}
          layout={{
            width: vertical ? STROKE : DASH,
            height: vertical ? DASH : STROKE,
          }}
          style={{ background: theme.onMuted }}
        />
      ))}
    </View>
  );
}

/** A dashed book outline: the two sides run the full height, the top and bottom sit between them. */
function DashedBook({ height }: { height: number }) {
  const inner = BOOK_WIDTH - 2 * STROKE;
  return (
    <View layout={{ flexDirection: 'row', width: BOOK_WIDTH, height }}>
      <DashedLine length={height} vertical spread />
      <View
        layout={{
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: inner,
        }}
      >
        <DashedLine length={inner} vertical={false} spread={false} />
        <DashedLine length={inner} vertical={false} spread={false} />
      </View>
      <DashedLine length={height} vertical spread />
    </View>
  );
}

/**
 * The picture of the No search results state: three dashed book outlines standing on a shelf.
 * Drawn with views: Android converts bundled SVGs into VectorDrawables, which have no dashes.
 */
export function EmptyShelfIllustration() {
  return (
    <View layout={{ flexDirection: 'column', alignItems: 'center' }}>
      <View
        layout={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: spacing.sm,
        }}
      >
        {BOOK_HEIGHTS.map((height, index) => (
          <DashedBook key={index} height={height} />
        ))}
      </View>
      <Shelf layout={{ alignSelf: 'center', width: SHELF_WIDTH }} />
    </View>
  );
}
