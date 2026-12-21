import { View } from 'nitro-ui-renderer';
import { Avatar } from '../../lib/ui/avatar';
import { Button, ButtonText } from '../../lib/ui/button';
import { Icon } from '../../lib/ui/icon';
import { Text } from '../../lib/ui/text';
import { createToast, type ToastComponentProps } from '../../lib/ui/toast';
import { icons } from '../../assets/icons';
import { radius, sizes, spacing, useTheme } from '../../lib/theme/theme';

/** What the demo gives to `show()`. The `type` says which toast to draw. */
export type AppToastData =
  | { type: 'favorite'; title: string }
  | { type: 'message'; from: string; text: string }
  | { type: 'upload'; fileName: string; onCancel: () => void };

/** Draws every toast of `appToast`, from the `type` of its data. */
function AppToast({ data, close }: ToastComponentProps<AppToastData>) {
  switch (data.type) {
    case 'favorite':
      return <FavoriteToast title={data.title} />;
    case 'message':
      return <MessageToast from={data.from} text={data.text} />;
    case 'upload':
      return (
        <UploadToast
          fileName={data.fileName}
          onCancel={() => {
            data.onCancel();
            close();
          }}
        />
      );
  }
}

/** The toasts of the demo: three types, drawn by one component. `App` has its `Host`. */
export const appToast = createToast<AppToastData>({ component: AppToast });

function FavoriteToast({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
      }}
      style={{ background: theme.accent, cornerRadius: radius.lg }}
    >
      <Icon
        source={icons.heartFilled}
        size={sizes.icon - spacing.xs}
        color={theme.onAccent}
      />
      <Text variant="secondary" color="onAccent" layout={{ flexShrink: 1 }}>
        {`${title} is in your favorites`}
      </Text>
    </View>
  );
}

function MessageToast({ from, text }: { from: string; text: string }) {
  const theme = useTheme();
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderWidth: sizes.hairline,
      }}
      style={{
        background: theme.surface,
        borderColor: theme.border,
        cornerRadius: radius.lg,
      }}
    >
      <Avatar fallback={from.slice(0, 1)} />
      <View layout={{ flexShrink: 1 }}>
        <Text variant="strong">{from}</Text>
        <Text variant="secondary">{text}</Text>
      </View>
    </View>
  );
}

function UploadToast({
  fileName,
  onCancel,
}: {
  fileName: string;
  onCancel: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingLeft: spacing.lg,
        paddingRight: spacing.sm,
        paddingVertical: spacing.sm,
        borderWidth: sizes.hairline,
      }}
      style={{
        background: theme.surface,
        borderColor: theme.border,
        cornerRadius: radius.lg,
      }}
    >
      <Text variant="secondary" layout={{ flexShrink: 1 }}>
        {`Sending ${fileName}`}
      </Text>
      <Button size="small" variant="contained" onPress={onCancel}>
        <ButtonText>Cancel</ButtonText>
      </Button>
    </View>
  );
}
