const subscription = { remove() {} };

/** The size and the safe areas of an iPhone 17, as the device of the testing library. */
const frame = { x: 0, y: 0, width: 402, height: 874 };
const safeAreaInsets = { top: 62, right: 0, bottom: 34, left: 0 };

/**
 * Replaces the native part of `nitro-ui-layer` in the tests: the host that shows a layer above the
 * app. The rest of the package is JavaScript, so the tests run the real one.
 *
 * The screen never changes: no rotation and no keyboard. `pressBack` of `helpers.ts` calls `onBack`.
 */
export class LayerHost {
  readonly viewController = {
    view: { safeAreaInsets, getFrame: () => frame },
    keyboardInset: 0,
    addOnSizeChangedListener: () => subscription,
    addOnSafeAreaInsetsChangedListener: () => subscription,
    addOnKeyboardInsetChangedListener: () => subscription,
  };
  onBack?: () => void;
  show() {}
  hide() {}
}
