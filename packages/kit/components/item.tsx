import { Children, Fragment, isValidElement, useState } from 'react';
import { View, type ViewProps } from 'nitro-ui-renderer';
import { radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Pressable, type PressableProps } from '@kit/components/pressable';
import { Text, type TextProps } from '@kit/components/text';

export interface ItemProps
  extends
    ViewProps,
    Pick<
      PressableProps,
      'onLongPress' | 'delayLongPress' | 'pressScale' | 'pressOpacity'
    > {
  /** No `onPress` and no `onLongPress`: the row is not pressable. */
  onPress?: () => void;
}

export type ItemMediaVariant = 'default' | 'icon' | 'image';

export interface ItemMediaProps extends ViewProps {
  /** Default: 'default'. */
  variant?: ItemMediaVariant;
}

export type ItemContentProps = ViewProps;

export type ItemTitleProps = DistributiveOmit<TextProps, 'variant'>;

export type ItemDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

export type ItemActionsProps = ViewProps;

export type ItemGroupProps = ViewProps;

/**
 * Row built from Item parts. Pressed, its background is `muted`. A `pressScale` or a
 * `pressOpacity` replaces this look with the one of `Pressable`.
 */
export function Item({
  onPress,
  onLongPress,
  pressScale = 1,
  pressOpacity = 1,
  layout,
  style,
  ...props
}: ItemProps) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);
  const highlight = pressed && pressScale === 1 && pressOpacity === 1;
  return (
    <Pressable
      {...props}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressedChange={setPressed}
      pressScale={pressScale}
      pressOpacity={pressOpacity}
      disabled={onPress === undefined && onLongPress === undefined}
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md + spacing.xxs,
        ...layout,
      }}
      style={{
        ...style,
        background: highlight ? theme.muted : style?.background,
      }}
    />
  );
}

/** Leading slot: an icon on a `muted` square, an image clipped to a square, or any content. */
export function ItemMedia({
  variant = 'default',
  layout,
  style,
  ...props
}: ItemMediaProps) {
  const theme = useTheme();
  const box =
    variant === 'icon'
      ? sizes.hitTarget - spacing.xs // 40
      : variant === 'image'
        ? sizes.hitTarget // 44
        : undefined;
  return (
    <View
      {...props}
      layout={{
        alignItems: 'center',
        justifyContent: 'center',
        width: box,
        height: box,
        overflow: variant === 'image' ? 'hidden' : undefined,
        ...layout,
      }}
      style={
        variant === 'default'
          ? style
          : {
              background: variant === 'icon' ? theme.muted : undefined,
              cornerRadius: radius.sm,
              cornerCurve: 'continuous',
              ...style,
            }
      }
    />
  );
}

/** Title and description column, filling the row. */
export function ItemContent({ layout, ...props }: ItemContentProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'column', flex: 1, gap: spacing.xxs, ...layout }}
    />
  );
}

export function ItemTitle(props: ItemTitleProps) {
  return <Text {...props} variant="strong" />;
}

export function ItemDescription(props: ItemDescriptionProps) {
  return <Text {...props} variant="secondary" />;
}

/** Trailing row. */
export function ItemActions({ layout, ...props }: ItemActionsProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'row', alignItems: 'center', ...layout }}
    />
  );
}

/** Groups Items in a bordered box, with a separator between them. */
export function ItemGroup({
  children,
  layout,
  style,
  ...props
}: ItemGroupProps) {
  const theme = useTheme();
  const items = Children.toArray(children);
  return (
    <View
      {...props}
      layout={{ borderWidth: sizes.hairline, overflow: 'hidden', ...layout }}
      style={{
        borderColor: theme.border,
        cornerRadius: radius.md,
        cornerCurve: 'continuous',
        ...style,
      }}
    >
      {items.map((item, index) => (
        // Children.toArray gives each element a key.
        <Fragment key={isValidElement(item) ? item.key : index}>
          {index > 0 && (
            <View
              layout={{ height: sizes.hairline }}
              style={{ background: theme.border }}
            />
          )}
          {item}
        </Fragment>
      ))}
    </View>
  );
}
