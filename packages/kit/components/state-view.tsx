import { View, type ViewProps } from 'nitro-ui-renderer';
import { radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Text, type TextProps } from '@kit/components/text';
import { Title, type TitleProps } from '@kit/components/title';

/** Centered column that fills the free space. */
export type StateViewProps = ViewProps;

export type StateViewMediaVariant = 'default' | 'icon';

/** Picture slot: an icon or an illustration. */
export interface StateViewMediaProps extends ViewProps {
  /** 'icon' puts an `Icon` on a `muted` square. Default: 'default', no box, for an illustration. */
  variant?: StateViewMediaVariant;
}

export type StateViewTitleProps = DistributiveOmit<TitleProps, 'size'>;

export type StateViewDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

/** Centered column of actions. */
export type StateViewActionsProps = ViewProps;

/** Widest description. A phone in portrait is narrower: the text then fills the width. */
const maxDescriptionWidth = sizes.hitTarget * 9; // 396

/**
 * Block that takes the place of a view's content when there is nothing to show: the list is
 * empty, the load failed, the device is offline, a search found nothing.
 * The gaps differ between parts, so each part sets its own spacing: the largest one is above the
 * actions, so the media, the title and the description read as one group.
 */
export function StateView({ layout, ...props }: StateViewProps) {
  return (
    <View
      {...props}
      layout={{
        flexDirection: 'column',
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xl,
        ...layout,
      }}
    />
  );
}

/** Holds an `Icon` or an `Image`, above the title. */
export function StateViewMedia({
  variant = 'default',
  layout,
  style,
  ...props
}: StateViewMediaProps) {
  const theme = useTheme();
  const box = variant === 'icon' ? sizes.icon * 2 : undefined; // 48
  return (
    <View
      {...props}
      layout={{
        alignItems: 'center',
        justifyContent: 'center',
        width: box,
        height: box,
        marginBottom: spacing.lg,
        ...layout,
      }}
      style={
        variant === 'default'
          ? style
          : {
              background: theme.muted,
              cornerRadius: radius.sm,
              cornerCurve: 'continuous',
              ...style,
            }
      }
    />
  );
}

/** Centered heading. */
export function StateViewTitle(props: StateViewTitleProps) {
  return <Title textAlign="center" {...props} size="small" />;
}

/** Centered secondary text, below the title. It wraps. */
export function StateViewDescription({
  layout,
  ...props
}: StateViewDescriptionProps) {
  return (
    <Text
      textAlign="center"
      {...props}
      variant="secondary"
      layout={{
        maxWidth: maxDescriptionWidth,
        marginTop: spacing.sm,
        ...layout,
      }}
    />
  );
}

/** Below the description. Each `Button` keeps its own width. */
export function StateViewActions({ layout, ...props }: StateViewActionsProps) {
  return (
    <View
      {...props}
      layout={{
        flexDirection: 'column',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.xl,
        ...layout,
      }}
    />
  );
}
