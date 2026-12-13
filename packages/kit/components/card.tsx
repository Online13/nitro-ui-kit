import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Pressable, type PressableProps } from '@kit/components/pressable';
import { Text, type TextProps } from '@kit/components/text';

export interface CardProps
  extends ViewProps, Pick<PressableProps, 'pressScale' | 'pressOpacity'> {
  /** No `onPress`: the card is not pressable. */
  onPress?: () => void;
}

/**
 * Media frame, as wide as the card by default. Its height comes from `layout` (for example
 * `aspectRatio`) or from its content.
 */
export type CardMediaProps = ViewProps;

export type CardOverlayPosition =
  'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

/** Laid over `CardMedia`, absolutely positioned. */
export interface CardOverlayProps extends ViewProps {
  /** Corner of `CardMedia`, at `spacing.sm` from its two edges. Default: 'bottom-end'. */
  position?: CardOverlayPosition;
}

/** Title and description column. */
export type CardContentProps = ViewProps;

export type CardTitleProps = DistributiveOmit<TextProps, 'variant'>;

export type CardDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

/**
 * Vertical tile built from Card parts. Pressed, it scales with the `Pressable` default.
 * `pressScale` and `pressOpacity` go to `Pressable`.
 */
export function Card({ onPress, layout, ...props }: CardProps) {
  return (
    <Pressable
      {...props}
      onPress={onPress}
      disabled={onPress === undefined}
      layout={{ flexDirection: 'column', gap: spacing.sm, ...layout }}
    />
  );
}

/**
 * Clips its content. No corner radius by default: the app sets `style.cornerRadius`.
 *
 * `width: '100%'` is set, not left to the stretch of the card: the layout engine sizes a
 * stretched child from its content before it stretches it, so with only an `aspectRatio` its
 * height would be 0.
 */
export function CardMedia({ layout, style, ...props }: CardMediaProps) {
  return (
    <View
      {...props}
      layout={{ width: '100%', overflow: 'hidden', ...layout }}
      style={{ cornerCurve: 'continuous', ...style }}
    />
  );
}

const overlayOffsets: Record<
  CardOverlayPosition,
  { top?: number; bottom?: number; left?: number; right?: number }
> = {
  'top-start': { top: spacing.sm, left: spacing.sm },
  'top-end': { top: spacing.sm, right: spacing.sm },
  'bottom-start': { bottom: spacing.sm, left: spacing.sm },
  'bottom-end': { bottom: spacing.sm, right: spacing.sm },
};

/** Action or badge in a corner of `CardMedia`. Place it last in `CardMedia`, so it draws on top. */
export function CardOverlay({
  position = 'bottom-end',
  layout,
  ...props
}: CardOverlayProps) {
  return (
    <View
      {...props}
      layout={{
        position: 'absolute',
        ...overlayOffsets[position],
        ...layout,
      }}
    />
  );
}

/** Title and description column, under the media. */
export function CardContent({ layout, ...props }: CardContentProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'column', gap: spacing.xxs, ...layout }}
    />
  );
}

export function CardTitle(props: CardTitleProps) {
  return <Text {...props} variant="strong" />;
}

export function CardDescription(props: CardDescriptionProps) {
  return <Text {...props} variant="secondary" />;
}
