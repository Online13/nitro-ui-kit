import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Text, type TextProps } from '@kit/components/text';
import { Title, type TitleProps } from '@kit/components/title';

/** Centered column that fills the free space. */
export type StateViewProps = ViewProps;

/** Picture slot: an icon or an illustration. */
export type StateViewMediaProps = ViewProps;

export type StateViewTitleProps = DistributiveOmit<TitleProps, 'size'>;

export type StateViewDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

/** Centered column of actions. */
export type StateViewActionsProps = ViewProps;

/**
 * Block that takes the place of a view's content when there is nothing to show: the list is
 * empty, the load failed, the device is offline, a search found nothing.
 * The gaps differ between parts, so each part sets its own spacing.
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
        ...layout,
      }}
    />
  );
}

/** Holds an `Icon` or an `Image`, above the title. */
export function StateViewMedia({ layout, ...props }: StateViewMediaProps) {
  return (
    <View
      {...props}
      layout={{
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xxl,
        ...layout,
      }}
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
      layout={{ marginTop: spacing.sm, ...layout }}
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
