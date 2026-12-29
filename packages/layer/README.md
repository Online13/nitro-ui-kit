# nitro-ui-layer

[![npm](https://img.shields.io/npm/v/nitro-ui-layer)](https://www.npmjs.com/package/nitro-ui-layer)

A native layer system for [NitroUI](https://nitro-ui.com) apps: content drawn above the whole app, status bar area included. It is the base for dialogs, menus, bottom sheets and the like. It opens and closes the layers, stacks them and handles the back action. What is inside a layer is up to you: backdrop, content, position, gestures, animations.

> nitro-ui-layer is in alpha, like NitroUI. Its API can change in breaking ways between releases.

## Install

Add the package to a NitroUI app, then build the native app again.

```sh
bun add nitro-ui-layer
```

## Use

```tsx
import { useRef } from 'react';
import { Text, View } from 'nitro-ui-renderer';
import { Backdrop, Layer, type LayerRef } from 'nitro-ui-layer';
import { Button, ButtonText } from './ui/button';

export function DeleteButton() {
  const layer = useRef<LayerRef>(null);
  return (
    <>
      <Button onPress={() => layer.current?.open()}>
        <ButtonText>Delete</ButtonText>
      </Button>
      <Layer ref={layer}>
        <Backdrop />
        <View layout={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          <View layout={{ padding: 24 }} style={{ background: 'white' }}>
            <Text>Delete this book?</Text>
          </View>
        </View>
      </Layer>
    </>
  );
}
```

`<Layer>` can be written anywhere in the React tree. Its children keep the React context of that place.

| Prop           | Type                             | Default   | Description                                                                                                         |
| -------------- | -------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| `ref`          | `Ref<LayerRef>`                  |           | `open()` and `close()`.                                                                                             |
| `backBehavior` | `'close' \| 'block' \| 'ignore'` | `'close'` | On the back action: the layer closes, nothing happens, or the back action goes to the layer below or to the screen. |
| `onShow`       | `() => void`                     |           | Called once the layer is open.                                                                                      |
| `onDismiss`    | `() => void`                     |           | Called once the layer is closed, after the exit animations.                                                         |

### Backdrop

`<Backdrop />` covers the screen behind the content. With it, the layer blocks the touches on what is behind it, and a press beside the content closes the layer, except with `backBehavior="block"`. Without it, nothing is drawn behind the content, and the touches beside the content go to what is behind the layer: the screen scrolls and its buttons work.

Write it as a direct child of `<Layer>`, before the content.

| For                               | Write                                               |
| --------------------------------- | --------------------------------------------------- |
| A dialog                          | `<Layer><Backdrop />…</Layer>`                      |
| A dialog that needs an answer     | `<Layer backBehavior="block"><Backdrop />…</Layer>` |
| A menu, with nothing drawn behind | `<Layer><Backdrop transparent />…</Layer>`          |
| A message, the app stays usable   | `<Layer backBehavior="ignore">…</Layer>`            |

By default it draws a color that fades in and out. `children` or `transparent` replace it: they go without the other props. The backdrop handles the press in every case.

| Prop           | Type           | Default                    | Description                                                            |
| -------------- | -------------- | -------------------------- | ---------------------------------------------------------------------- |
| `color`        | `ColorValue`   | `0x00000066`, black at 40% | Color of the backdrop, its opacity included.                           |
| `fadeDuration` | `number`       | `0.2`                      | Duration of the fade in and of the fade out, in seconds. `0`: no fade. |
| `children`     | `ReactElement` |                            | Draws this element instead of the color.                               |
| `transparent`  | `boolean`      | `false`                    | Draws nothing.                                                         |

A backdrop is not shown with `backBehavior="ignore"`, and a warning says so in development: `ignore` is for a layer that leaves the app usable, and a backdrop blocks it.

```tsx
<Layer ref={layer}>
  <Backdrop>
    <MyBackdrop />
  </Backdrop>
  <MyDialog />
</Layer>
```

### Hooks

For the components inside a layer, the children of the backdrop included:

| Hook                   | Returns                | Description                                                                                                                                                                         |
| ---------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useLayer()`           | `{ isOpen, close }`    | Whether the layer is open, and a way to close it.                                                                                                                                   |
| `useLayerExit()`       | `{ isOpen, onExited }` | The layer waits for `onExited` before it removes its children. For a component that animates its exit.                                                                              |
| `useLayerBack(onBack)` |                        | The layer calls `onBack` first on the back action. When it returns `true`, the layer does nothing more. For a component that handles the back action, a stack of pages for example. |

## Behavior

- **Closing.** `isOpen` becomes `false` and the children stay on screen. The components that called `useLayerExit()` play their exit, then call `onExited`. Once all of them did, the layer removes its children and calls `onDismiss`. A component unmounted meanwhile is not waited for. A component that never calls `onExited` keeps the layer on screen.
- **Opening again during the exit.** `isOpen` becomes `true` again, with no new `onShow`: each `onShow` is followed by one `onDismiss`.
- **Back action.** The back button on Android, and the VoiceOver escape gesture on iOS. `backBehavior` is about this action. It also changes the backdrop: a press on it does nothing with `'block'`, and it is not shown with `'ignore'`. A layer that is closing no longer takes it. With `'close'` and `'block'`, the components that called `useLayerBack(onBack)` are asked first, the last one mounted first: the first `onBack` that returns `true` handles the action. With `'ignore'`, they are not asked.
- **Touches.** A press on an empty area of the content goes to the backdrop, or to what is behind the layer when there is none. The empty areas are those where nothing is drawn and nothing handles the touch: a view that only places others is one.
- **Touches in progress.** When a layer gets a `Backdrop`, the touches in progress behind it are cancelled, in the app and in the layers under it: a scroll stops, and a press ends as a cancelled one. The finger does nothing more until it lifts, so lifting it does not press the backdrop. A layer without a `Backdrop` cancels nothing.
- **Screen readers.** VoiceOver and TalkBack do not reach what is behind a layer that has a backdrop.
- **Insets.** Inside a layer, `useSafeAreaInsets()` and `useKeyboardInset()` give the insets of the layer. Nothing moves by itself when the keyboard opens.
- **Removal.** When `<Layer>` is unmounted while it is open, its children leave the screen at once, with no exit and no `onDismiss`.
- **Android windows.** What has a window of its own is above the layers: a system dialog, or a modal screen of `nitro-ui-navigation`. A layer opened from a modal screen is under it.

## How it works

`src/specs/LayerHost.nitro.ts` is the [Nitro](https://nitro.margelo.com) spec of a native view with no look: an empty view where `<Layer>` is written, whose children are mounted in another view. One native host holds those views, in the order the layers open. It is created with the first layer and removed with the last.

- **iOS** (`ios/`): the host is a window above the window of the app, under the keyboard. It leaves the status bar and the rotation to the app.
- **Android** (`android/`): the host is a view above the content of the activity. The open layers move to the new activity when Android creates it again.

`nitrogen/generated` holds the bindings Nitrogen writes from the spec. After a change of the spec, write them again from an app that depends on the package: `bun run demo nitro-ui prepare`.
