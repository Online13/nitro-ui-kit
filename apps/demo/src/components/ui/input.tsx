import {
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  type Ref,
} from 'react';
import {
  Text as NativeText,
  TextInput,
  View,
  type TextInputRef,
} from 'nitro-ui-renderer';
import {
  radius,
  sizes,
  spacing,
  typography,
  useTheme,
} from '../../theme/theme';

export interface InputHandle {
  blur: () => void;
}

export interface InputProps {
  ref?: Ref<InputHandle>;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Shown under the field, and switches the field to its error look. */
  error?: string;
}

/** Text field with a placeholder and an error message. No label. */
export function Input({
  ref,
  value,
  onChangeText,
  placeholder,
  error,
}: InputProps) {
  const theme = useTheme();
  const field = useRef<TextInputRef>(null);
  // The native field owns its text: it starts from `value`, and later values are pushed with
  // setText() only when they differ, so typing does not reset the caret.
  const initialValue = useRef(value);
  // Text of the last change event. Each event also forces a render, so the sync below runs even
  // when the app keeps `value` unchanged (a rejected or clamped edit) and React would skip it.
  const eventText = useRef<string | null>(null);
  const [changeCount, countChange] = useReducer(
    (count: number) => count + 1,
    0,
  );

  useImperativeHandle(
    ref,
    () => ({ blur: () => void field.current?.blur() }),
    [],
  );

  useLayoutEffect(() => {
    const input = field.current;
    if (input === null || input.text === value) return;
    // The user typed again before this render: the newer event brings its own sync.
    if (eventText.current !== null && input.text !== eventText.current) return;
    // During IME composition, NitroUI keeps the text and applies it when composition ends.
    input.setText(value);
    eventText.current = value;
  }, [value, changeCount]);

  const hasError = error !== undefined && error !== '';
  const caption = typography.caption;

  return (
    <View layout={{ gap: spacing.xs }}>
      <View
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          height: sizes.hitTarget + spacing.xs,
          paddingHorizontal: spacing.md,
          // Always a border, so the content does not move when an error shows.
          borderWidth: sizes.hairline,
        }}
        style={{
          background: theme.muted,
          borderColor: hasError ? theme.destructive : theme.muted,
          cornerRadius: radius.md,
          cornerCurve: 'continuous',
        }}
      >
        <TextInput
          ref={field}
          defaultValue={initialValue.current}
          placeholder={placeholder}
          onTextChanged={(change) => {
            eventText.current = change.text;
            onChangeText(change.text);
            countChange();
          }}
          layout={{ flex: 1, height: '100%' }}
        />
      </View>
      {hasError && (
        // NitroUI Text: the kit Text colors have no `destructive`.
        <NativeText
          fontSize={caption.fontSize}
          lineHeight={caption.lineHeight}
          fontWeight={caption.fontWeight}
          color={theme.destructive}
          layout={{ paddingHorizontal: spacing.md }}
        >
          {error}
        </NativeText>
      )}
    </View>
  );
}
