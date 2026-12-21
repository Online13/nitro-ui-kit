import {
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  type Ref,
} from 'react';
import { Platform } from 'nitro-ui-core';
import { TextInput, View, type TextInputRef } from 'nitro-ui-renderer';
import { radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Text } from '@kit/components/text';

export type TextareaVariant = 'filled' | 'outline';

/** The same handle as `InputHandle`: a ref of one type fits the other. */
export interface TextareaHandle {
  blur: () => void;
  /** Gives the focus to the field and opens the keyboard. */
  focus: () => void;
}

export interface TextareaProps {
  ref?: Ref<TextareaHandle>;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Shown under the field, and switches the field to its error look. */
  error?: string;
  /**
   * Switches the field to its error look with no message: for a field whose message is written
   * elsewhere, as in a `FieldError`. Default: false.
   */
  invalid?: boolean;
  /**
   * Default: 'filled' (`muted` fill and border). 'outline': `surface` fill, hairline border in
   * `border`. The error look draws a `destructive` border in both.
   */
  variant?: TextareaVariant;
  /** Lines of text the field shows when it is empty or short. Default: 3. */
  minRows?: number;
  /**
   * Lines after which the field stops growing and its text scrolls inside. Below `minRows`, it is
   * `minRows`: the same value for both gives a fixed height. Default: none, the field grows with
   * its text with no limit.
   */
  maxRows?: number;
}

/**
 * Height of one line of the native field text, in points. `TextInput` has no font prop, so these
 * are read from the font NitroUI 0.7.0 sets, not from the theme:
 * - iOS: a `UITextView` with the system font at 17 pt and no line fragment padding. The `lineHeight`
 *   of SF Pro at 17 pt is 20.29.
 * - Android: an `EditText` at 17 sp with `includeFontPadding = false`, so a line is the ascent plus
 *   the descent of Roboto, 1.17 em: 19.9 dp, rounded to whole pixels per line.
 * Not yet measured on a device: confirm them there. On Android the text follows the system font
 * size, and these do not: with a larger system font, a height set for 3 lines shows fewer.
 */
const LINE_HEIGHT_IOS = 20.29;
const LINE_HEIGHT_ANDROID = 20;
const lineHeight =
  Platform.OS === 'ios' ? LINE_HEIGHT_IOS : LINE_HEIGHT_ANDROID;

/** Space between the text and the border of the field, on each side. */
const fieldPadding = spacing.md;

/** Height of an `Input` row. The corners are those of an Input, whatever the height of the field. */
const inputHeight = sizes.hitTarget + spacing.xs; // 48

/** Height of a field that shows `rows` lines: the lines and the padding above and below them. */
function rowsHeight(rows: number): number {
  return Math.ceil(rows * lineHeight) + fieldPadding * 2;
}

/**
 * Text field of several lines, for a comment, a note or a message. It grows with its text from
 * `minRows` to `maxRows`, then scrolls inside. A placeholder and an error message, as `Input`.
 * No label: put it in a `Field` for one.
 */
export function Textarea({
  ref,
  value,
  onChangeText,
  placeholder,
  error,
  invalid = false,
  variant = 'filled',
  minRows = 3,
  maxRows,
}: TextareaProps) {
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
    () => ({
      blur: () => void field.current?.blur(),
      focus: () => void field.current?.focus(),
    }),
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

  const hasMessage = error !== undefined && error !== '';
  const hasError = invalid || hasMessage;
  const outline = variant === 'outline';
  const minHeight = rowsHeight(minRows);
  const maxHeight =
    maxRows === undefined ? undefined : rowsHeight(Math.max(maxRows, minRows));

  return (
    <View layout={{ gap: spacing.xs }}>
      <View
        layout={{
          flexDirection: 'column',
          // Always a border, so the content does not move when an error shows.
          borderWidth: sizes.hairline,
        }}
        style={{
          background: outline ? theme.surface : theme.muted,
          borderColor: hasError
            ? theme.destructive
            : outline
              ? theme.border
              : theme.muted,
          cornerRadius: radius.control(inputHeight),
          cornerCurve: 'continuous',
        }}
      >
        <TextInput
          ref={field}
          multiline
          defaultValue={initialValue.current}
          placeholder={placeholder}
          onTextChanged={(change) => {
            eventText.current = change.text;
            onChangeText(change.text);
            countChange();
          }}
          // `height: undefined` clears the 120 pt height NitroUI gives a multiline TextInput: the
          // native measure of the text then sets the height, between `minHeight` and `maxHeight`.
          // The padding is inside the native field, so the text scrolls under it.
          layout={{
            height: undefined,
            minHeight,
            maxHeight,
            padding: fieldPadding,
          }}
        />
      </View>
      {hasMessage && (
        <Text
          variant="caption"
          color="destructive"
          layout={{ paddingHorizontal: spacing.md }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
