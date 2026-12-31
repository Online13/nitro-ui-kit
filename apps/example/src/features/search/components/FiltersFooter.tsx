import { View } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../../../lib/ui/button';
import { spacing } from '../../../lib/theme/theme';

export interface FiltersFooterProps {
  onReset: () => void;
  onApply: () => void;
}

/**
 * The bar at the bottom of the filters sheet: `Reset` and the wide `Show results`. The sheet adds
 * the bottom safe area under it.
 */
export function FiltersFooter({ onReset, onApply }: FiltersFooterProps) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.screen,
        paddingVertical: spacing.md,
      }}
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
