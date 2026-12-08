import { View } from 'nitro-ui-core';
import { usePress } from '@kit/hooks/use-press';

export function Pressable() {
  const [pressed] = usePress();
  return <View style={{ opacity: pressed ? 0.5 : 1 }} />;
}
