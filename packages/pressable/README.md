# nitro-ui-pressable

A `Pressable` component for [NitroUI](https://nitro-ui.com) apps. It detects presses in native code, on iOS and Android, and has no pressed look of its own: you draw it from its events.

The `Pressable` of [nitro-ui-kit](https://nitro-ui-kit.dev/docs/components/pressable) is built on it, and adds the press animation.

> nitro-ui-pressable is in alpha, like NitroUI. Its API can change in breaking ways between releases.

## Install

Add the package to a NitroUI app, then build the native app again.

```sh
bun add nitro-ui-pressable
```

## Use

```tsx
import { useState } from 'react';
import { Text } from 'nitro-ui-renderer';
import { Pressable } from 'nitro-ui-pressable';

export function SaveButton({ onSave }: { onSave: () => void }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={onSave}
      layout={{ padding: 12 }}
      style={{ opacity: pressed ? 0.5 : 1 }}
    >
      <Text>Save</Text>
    </Pressable>
  );
}
```

`Pressable` renders a `View` of `nitro-ui-renderer` and takes every `View` prop, with `ref`, and these:

| Prop             | Type                           | Default | Description                                                                                             |
| ---------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------- |
| `onPressIn`      | `() => void`                   |         | Called when a press starts.                                                                             |
| `onPressOut`     | `(cancelled: boolean) => void` |         | Called when the press ends. `cancelled` is `false` when `onPress` follows.                              |
| `onPress`        | `() => void`                   |         | Called after `onPressOut`, when the finger lifted without having moved. Not called after `onLongPress`. |
| `onLongPress`    | `() => void`                   |         | Called while the finger is still down, once it was held `delayLongPress`.                               |
| `delayLongPress` | `number`                       | `500`   | Milliseconds from `onPressIn` to `onLongPress`.                                                         |
| `disabled`       | `boolean`                      | `false` | Stops detecting presses. The press goes to the `Pressable` around this one, when there is one.          |

## Behavior

- **Events.** Each `onPressIn` is followed by one `onPressOut`. A press that ends as a press calls `onPressOut(false)`, then `onPress`. A press that ends another way calls `onPressOut(true)` only.
- **Long press.** With `onLongPress`, a touch calls either `onPress` or `onLongPress`, never both. A finger that is held calls `onPressIn`, then `onLongPress` after `delayLongPress`, then `onPressOut(true)` when it lifts. `onLongPress` is called at most once per touch. Without `onLongPress`, a press that is held calls `onPress` when the finger lifts. `delayLongPress` is read when the press starts.
- **A finger that moves cancels the press.** After more than 10 points, `onPressOut(true)` is called, and neither `onPress` nor `onLongPress` is. After a long press, the list or the scroll view around the view can still scroll.
- **Scrolling.** Inside a list or a scroll view, `onPressIn` waits a moment (0.15 seconds on iOS, about 0.1 second on Android), so a touch that starts a scroll presses nothing. A tap shorter than that calls `onPressIn`, `onPressOut(false)` and `onPress` in a row when the finger lifts. A held press can still become a scroll: the press is cancelled.
- **Nested pressables.** A `Pressable` inside another one takes the press: the outer one gets no event, and no `onLongPress` even when the inner one has none. A disabled one takes nothing, so the outer one is pressed.
- **Other views inside.** A view inside that handles the touch itself, such as a text input, keeps it: the `Pressable` is not pressed.
- **Removal.** When the view is disabled or removed during a press, `onPressOut(true)` is called, and `onPress` and `onLongPress` are not.

## How it works

`src/specs/PressDetector.nitro.ts` is the [Nitro](https://nitro.margelo.com) spec of the native object that detects the presses on one view. The React component creates one and attaches it to its `View`.

- **iOS** (`ios/`): a gesture recognizer that stays possible while the finger is down, so it never takes the touch from a scroll view, and recognizes when the finger lifts.
- **Android** (`android/`): the touch listener of the view. Android gives the touch to the deepest view first, which is how a `Pressable` inside another one takes the press.

`nitrogen/generated` holds the bindings Nitrogen writes from the spec. After a change of the spec, write them again from an app that depends on the package: `bun run demo nitro-ui prepare`.
