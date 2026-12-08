import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';
import { colors } from '@kit/theme/theme';
export type { Pressable as Base } from '@kit/components/pressable';

export function Button() {
  return (
    <Pressable>
      <Text color={colors.primary} />
    </Pressable>
  );
}
