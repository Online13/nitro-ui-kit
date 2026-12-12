import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Text, type TextProps } from '@kit/components/text';
import { Title, type TitleProps } from '@kit/components/title';

/** Centered column that fills the free space. */
export type EmptyStateProps = ViewProps;

/** Picture slot: an icon or an illustration. */
export type EmptyStateMediaProps = ViewProps;

export type EmptyStateTitleProps = DistributiveOmit<TitleProps, 'size'>;

export type EmptyStateDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

/** Centered column of actions. */
export type EmptyStateActionsProps = ViewProps;

/**
 * Block that replaces a view's content when it is empty or failed to load.
 * The gaps differ between parts, so each part sets its own spacing.
 */
export function EmptyState({ layout, ...props }: EmptyStateProps) {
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
export function EmptyStateMedia({ layout, ...props }: EmptyStateMediaProps) {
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
export function EmptyStateTitle(props: EmptyStateTitleProps) {
  return <Title textAlign="center" {...props} size="small" />;
}

/** Centered secondary text, below the title. It wraps. */
export function EmptyStateDescription({
  layout,
  ...props
}: EmptyStateDescriptionProps) {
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
export function EmptyStateActions({
  layout,
  ...props
}: EmptyStateActionsProps) {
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
