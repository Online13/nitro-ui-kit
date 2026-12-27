import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Title, type TitleProps } from '@kit/components/title';
import { Text, type TextProps } from '@kit/components/text';

export type SectionHeaderProps = ViewProps;

export type SectionHeaderContentProps = ViewProps;

export type SectionHeaderTitleProps = DistributiveOmit<TitleProps, 'size'>;

export type SectionHeaderDescriptionProps = DistributiveOmit<
  TextProps,
  'variant'
>;

export type SectionHeaderActionsProps = ViewProps;

/** Header of a content section: content, then the action. No padding: the screen sets it. */
export function SectionHeader({ layout, ...props }: SectionHeaderProps) {
  return (
    <View
      {...props}
      layout={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.md,
        ...layout,
      }}
    />
  );
}

/** Title and description column, filling the row. */
export function SectionHeaderContent({
  layout,
  ...props
}: SectionHeaderContentProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'column', flex: 1, gap: spacing.xxs, ...layout }}
    />
  );
}

export function SectionHeaderTitle(props: SectionHeaderTitleProps) {
  return <Title {...props} size="small" />;
}

export function SectionHeaderDescription(props: SectionHeaderDescriptionProps) {
  return <Text {...props} variant="caption" />;
}

/** Trailing slot, aligned with the last text line. */
export function SectionHeaderActions({
  layout,
  ...props
}: SectionHeaderActionsProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'row', alignItems: 'center', ...layout }}
    />
  );
}
