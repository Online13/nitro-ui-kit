import { Android, iOS, type HybridObject } from 'nitro-core';
import type { View } from 'nitro-ui-renderer/hybrids';

export * from '#nitro/PressDetector';

/** Detects the presses on one view, and on the views inside it. */
@iOS({
  language: 'swift',
  implementation: { className: 'HybridPressDetector' },
})
@Android({
  language: 'kotlin',
  implementation: { className: 'HybridPressDetector' },
})
export declare class PressDetector extends HybridObject {
  public constructor();
  /** A disabled detector takes no press: the press goes to the detector of a view around. */
  disabled: boolean;
  /** Called when a press starts. */
  onPressIn?: () => void;
  /** Called when the press ends. `cancelled`: the press did not end as a press. */
  onPressOut?: (cancelled: boolean) => void;
  /** Called after `onPressOut`, when the finger lifted without having moved. */
  onPress?: () => void;
  /** Starts detecting the presses on `view`, in place of the view it was attached to. */
  attach(view: View): void;
  /** Stops detecting. A press in progress is cancelled. */
  detach(): void;
}
