import { Text as BaseText } from 'nitro-ui-core';
import { colors } from '@kit/theme/theme';

export function Text() {
  return <BaseText style={{ color: colors.text }} />;
}
