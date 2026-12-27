import { View } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../../../lib/ui/button';
import { spacing, useTheme } from '../../../lib/theme/theme';

export interface FiltersFooterProps {
  onReset: () => void;
  onApply: () => void;
  /** Space under the buttons: the bottom safe area and the keyboard. */
  paddingBottom: number;
}

/** The bar pinned at the bottom of Filters and sort: `Reset` and the wide `Show results`. */
export function FiltersFooter({
  onReset,
  onApply,
  paddingBottom,
}: FiltersFooterProps) {
  const theme = useTheme();
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.md,
        paddingBottom,
      }}
      style={{ background: theme.background }}
    >
      <Button
        variant="ghost"
        size="large"
        onPress={onReset}
        layout={{ paddingHorizontal: spacing.lg }}
      >
        <ButtonText>Reset</ButtonText>
      </Button>
      <Button size="large" onPress={onApply} layout={{ flex: 1 }}>
        <ButtonText>Show results</ButtonText>
      </Button>
    </View>
  );
}
