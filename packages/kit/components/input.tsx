import {
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  TextInput,
  View,
  type TextInputRef,
  type ViewProps,
} from 'nitro-ui-renderer';
import { opacity, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';

export type InputVariant = 'filled' | 'outline';

export interface InputRef {
  blur: () => void;
  /** Gives the focus to the field and opens the keyboard. Does nothing on a press-only or a disabled field. */
  focus: () => void;
}

export interface InputBaseProps {
  ref?: Ref<InputRef>;
  placeholder?: string;
  /** Switches the field to its error look. The message goes in a `FieldError`. Default: false. */
  invalid?: boolean;
  /** Content before the text, in the field row: an `Icon`, a `Text`. Default: none. */
  leading?: ReactNode;
  /**
   * Default: 'filled' (`muted` fill and border). 'outline': `surface` fill, hairline border in
   * `border`. The error look draws a `destructive` border in both.
   */
  variant?: InputVariant;
  /** Dimmed. The field does not edit, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the field row. */
  layout?: ViewProps['layout'];
}

/** Editable field: the default. */
export interface InputEditableProps {
  value: string;
  onChangeText: (text: string) => void;
  onPress?: never;
}

/** Press-only field. */
export interface InputPressableProps {
  /** Set: the field does not edit. It shows `value` or the placeholder, and a press calls `onPress`. */
  onPress: () => void;
  value?: string;
  onChangeText?: never;
}

export type InputProps = InputBaseProps &
  (InputEditableProps | InputPressableProps);

/** Height of the field row. */
const fieldHeight = sizes.hitTarget + spacing.xs; // 48

/**
 * Text field with a placeholder and an optional leading slot. No label and no error message: put it
 * in a `Field` for them.
 * With `onPress`, the field does not edit: it opens something else, for example a search screen.
 */
export function Input({
  ref,
  value,
  onChangeText,
  onPress,
  placeholder,
  invalid = false,
  leading,
  variant = 'filled',
  disabled = false,
  layout,
}: InputProps) {
  const theme = useTheme();
  const field = useRef<TextInputRef>(null);
  // The native field owns its text: it starts from `value`, and later values are pushed with
  // setText() only when they differ, so typing does not reset the caret.
  const initialValue = useRef(value ?? '');
  // Text of the last change event. Each event also forces a render, so the sync below runs even
  // when the app keeps `value` unchanged (a rejected or clamped edit) and React would skip it.
  const eventText = useRef<string | null>(null);
  const [changeCount, countChange] = useReducer(
    (count: number) => count + 1,
    0,
  );

  useImperativeHandle(
    ref,
    () => ({
      blur: () => void field.current?.blur(),
      focus: () => {
        if (!disabled) field.current?.focus();
      },
    }),
    [disabled],
  );

  useLayoutEffect(() => {
    const input = field.current;
    // A press-only field has no native field.
    if (input === null || value === undefined || input.text === value) return;
    // The user typed again before this render: the newer event brings its own sync.
    if (eventText.current !== null && input.text !== eventText.current) return;
    // During IME composition, NitroUI keeps the text and applies it when composition ends.
    input.setText(value);
    eventText.current = value;
  }, [value, changeCount]);

  // The field is disabled while the user types: the keyboard closes.
  useLayoutEffect(() => {
    if (disabled && field.current?.isFocused) field.current.blur();
  }, [disabled]);

  const outline = variant === 'outline';

  const rowLayout: ViewProps['layout'] = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: fieldHeight,
    paddingHorizontal: spacing.md,
    // Always a border, so the content does not move when `invalid` changes.
    borderWidth: sizes.hairline,
    ...layout,
  };
  const rowStyle: ViewProps['style'] = {
    background: outline ? theme.surface : theme.muted,
    borderColor: invalid
      ? theme.destructive
      : outline
        ? theme.border
        : theme.muted,
    cornerRadius: radius.control(fieldHeight),
    cornerCurve: 'continuous',
    opacity: disabled ? opacity.disabled : 1,
  };

  return onPress !== undefined ? (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      layout={rowLayout}
      style={rowStyle}
    >
      {leading}
      {/* Same size as the native field text (17). The placeholder is in the secondary color. */}
      <Text
        color={value ? 'primary' : 'secondary'}
        numberOfLines={1}
        iosRenderer="core-text"
        layout={{ flex: 1 }}
      >
        {value || placeholder || ''}
      </Text>
    </Pressable>
  ) : (
    // `TextInput` has no read-only prop: the row takes no touch, so the field gets no focus.
    <View
      isUserInteractionEnabled={!disabled}
      layout={rowLayout}
      style={rowStyle}
    >
      {leading}
      <TextInput
        ref={field}
        defaultValue={initialValue.current}
        placeholder={placeholder}
        onTextChanged={(change) => {
          eventText.current = change.text;
          // Always set here: the editable field is drawn when `onPress` is not.
          onChangeText?.(change.text);
          countChange();
        }}
        layout={{ flex: 1, height: '100%' }}
      />
    </View>
  );
}
