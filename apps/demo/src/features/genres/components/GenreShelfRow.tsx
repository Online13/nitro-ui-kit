import { View } from 'nitro-ui-renderer';
import { Shelf } from '../../../components/atoms/Shelf';
import { Item } from '../../../lib/ui/item';
import { Title } from '../../../lib/ui/title';
import { bookColors, spacing } from '../../../lib/theme/theme';
import { spineGeometry, type Spine, type SpineSet } from '../utils/spines';

export interface GenreShelfRowProps {
  /** Genre name, for example "Science fiction". */
  label: string;
  spines: SpineSet;
  onPress: () => void;
}

/**
 * A genre drawn as a shelf: the name in large type on the left, four book spines on the right,
 * the last one tilted, and a thin shelf bar under the whole row. The row is pressable.
 */
export function GenreShelfRow({ label, spines, onPress }: GenreShelfRowProps) {
  return (
    <Item
      onPress={onPress}
      layout={{
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 0,
        paddingHorizontal: spacing.screen,
        paddingVertical: spacing.lg + spacing.xxs,
      }}
    >
      <View
        layout={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: spacing.md,
        }}
      >
        <Title size="large" numberOfLines={1} layout={{ flexShrink: 1 }}>
          {label}
        </Title>
        <Spines spines={spines} />
      </View>
      <Shelf thickness="thin" />
    </Item>
  );
}

/** The four spines, standing on the shelf. The last one leans to the right. */
function Spines({ spines }: { spines: SpineSet }) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spineGeometry.gap,
        height: spineGeometry.maxHeight,
        marginRight: spacing.sm,
      }}
    >
      {spines.map((spine, index) => (
        <SpineView
          // The set is fixed: the position is the identity.
          key={index}
          spine={spine}
          tilted={index === spines.length - 1}
        />
      ))}
    </View>
  );
}

function SpineView({ spine, tilted }: { spine: Spine; tilted: boolean }) {
  return (
    <View
      layout={{ width: spineGeometry.width, height: spine.height }}
      style={{
        background: bookColors[spine.color].background,
        cornerRadius: spineGeometry.radius,
        maskedCorners: ['topLeft', 'topRight'],
        rotate: tilted ? spineGeometry.tilt : undefined,
      }}
    />
  );
}
