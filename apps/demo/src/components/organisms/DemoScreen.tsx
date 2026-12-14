import type { ReactNode } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { AppBar, AppBarBackButton, AppBarTitle } from '../../lib/ui/app-bar';
import { Text } from '../../lib/ui/text';
import { icons } from '../../assets/icons';
import { spacing, useTheme } from '../../lib/theme/theme';

export interface DemoScreenProps {
  /** The component name, in the bar. */
  title: string;
  /** One sentence under the bar: what the component is for. */
  description: string;
  /** A `Playground` when the component has props to set, then the `Section`s. */
  children: ReactNode;
}

/**
 * The frame of a component screen: a bar with a back button and the component name, then the
 * description, the playground and the sections in a scroll view.
 */
export function DemoScreen({ title, description, children }: DemoScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Room for the keyboard, so the last field of the Input screen can scroll above it.
  const keyboardInset = useKeyboardInset();
  return (
    <View
      layout={{ flex: 1, flexDirection: 'column' }}
      style={{ background: theme.background }}
    >
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
        <AppBarTitle>{title}</AppBarTitle>
      </AppBar>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{
            gap: spacing.xxl,
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + keyboardInset + spacing.xxl,
          }}
        >
          <Text variant="secondary">{description}</Text>
          {children}
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}
