import type { ReactNode } from 'react';
import { Image, View } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../../lib/ui/button';
import { Icon } from '../../lib/ui/icon';
import { IconButton } from '../../lib/ui/icon-button';
import {
  createSnackbar,
  type SnackbarComponentProps,
} from '../../lib/ui/snackbar';
import { Text } from '../../lib/ui/text';
import { icons } from '../../assets/icons';
import { radius, sizes, spacing, useTheme } from '../../lib/theme/theme';
import type { Book } from './shelf';

/** What the demo gives to `show()`. The `type` says which snackbar to draw. */
export type AppSnackbarData =
  { type: 'removed'; book: Book; onUndo: () => void } | { type: 'offline' };

/** Draws every snackbar of `appSnackbar`, from the `type` of its data. */
function AppSnackbar({ data, close }: SnackbarComponentProps<AppSnackbarData>) {
  switch (data.type) {
    case 'removed':
      return (
        <RemovedSnackbar
          book={data.book}
          onUndo={() => {
            data.onUndo();
            close();
          }}
        />
      );
    case 'offline':
      return <OfflineSnackbar onHide={close} />;
  }
}

/** The snackbars of the demo: two types, drawn by one component. `App` has its `Host`. */
export const appSnackbar = createSnackbar<AppSnackbarData>({
  component: AppSnackbar,
});

function Panel({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.sm,
        borderWidth: sizes.hairline,
      }}
      style={{
        background: theme.surface,
        borderColor: theme.border,
        cornerRadius: radius.lg,
      }}
    >
      {children}
    </View>
  );
}

function RemovedSnackbar({ book, onUndo }: { book: Book; onUndo: () => void }) {
  return (
    <Panel>
      <View
        layout={{
          width: sizes.hitTarget,
          height: sizes.hitTarget,
          overflow: 'hidden',
        }}
        style={{ cornerRadius: radius.sm }}
      >
        <Image
          image={book.cover}
          resizeMode="cover"
          layout={{ width: sizes.hitTarget, height: sizes.hitTarget }}
        />
      </View>
      <View layout={{ flex: 1 }}>
        <Text variant="strong">{book.title}</Text>
        <Text variant="secondary">Removed from the shelf</Text>
      </View>
      <Button variant="ghost" onPress={onUndo}>
        <ButtonText>Undo</ButtonText>
      </Button>
    </Panel>
  );
}

function OfflineSnackbar({ onHide }: { onHide: () => void }) {
  return (
    <Panel>
      <View layout={{ paddingLeft: spacing.sm }}>
        <Icon source={icons.noNetwork} />
      </View>
      <Text variant="secondary" layout={{ flex: 1 }}>
        You are offline. The changes are sent later.
      </Text>
      <IconButton icon={icons.close} onPress={onHide} />
    </Panel>
  );
}
