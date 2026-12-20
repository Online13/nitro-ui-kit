import { Android, iOS } from 'nitro-core';
import type { View, ViewController } from 'nitro-ui-renderer/hybrids';

export * from '#nitro/LayerHost';

/** What the back action does to an open layer: close it, nothing, or go to what is behind. */
export type LayerBackBehavior = 'close' | 'block' | 'ignore';

/**
 * The native portal of one layer. It is an empty view where `<Layer>` is written, and its
 * children are shown in a view of their own, above the whole app.
 */
@iOS({
  language: 'swift',
  implementation: { className: 'HybridLayerHost' },
})
@Android({
  language: 'kotlin',
  implementation: { className: 'HybridLayerHost' },
})
export declare class LayerHost extends View {
  public constructor();
  /** The controller of the view that shows the children: its size, safe areas and keyboard. */
  readonly viewController: ViewController;
  /** What the back action does. */
  backBehavior: LayerBackBehavior;
  /**
   * Whether the touches on the empty areas go to what is behind the layer, and the screen readers
   * reach it. False when the layer has a `Backdrop`.
   */
  passThrough: boolean;
  /** Called on the back action, with `backBehavior` `'close'`. */
  onBack?: () => void;
  /** Shows the children above the app and the layers already shown. */
  show(): void;
  /** Takes the children off the screen. */
  hide(): void;
}
