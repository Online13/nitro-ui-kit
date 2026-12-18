import { useEffect, useRef, useState } from 'react';
import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  useRootContext,
  type ViewRef,
} from 'nitro-ui-renderer';
import { emit, platform, round } from './log';

/** Seconds to hold the entry view before the bench opens. */
const ENTRY_HOLD = 2;

let open = false;
const listeners = new Set<() => void>();

/**
 * True once the bench is open. The app then shows the bench in place of its navigation stack, so
 * no back gesture can close it during a measure.
 */
export function useBenchOpen(): boolean {
  const [isOpen, setOpen] = useState(open);
  useEffect(() => {
    const listener = () => setOpen(open);
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return isOpen;
}

function openBench() {
  open = true;
  for (const listener of listeners) listener();
}

/**
 * The hidden way into the bench: holding the view that gets `ref` and `gestureRecognizers` for
 * `ENTRY_HOLD` seconds opens it. Nothing is shown. The frame of the view is printed as
 * `BENCH {"type":"layout","screen":"home",...}`, so a runner knows where to hold.
 */
export function useBenchEntry() {
  const view = useRef<ViewRef>(null);
  const root = useRootContext();
  const [hold] = useState(() => {
    const recognizer = new LongPressGestureRecognizer();
    recognizer.minimumPressDuration = ENTRY_HOLD;
    recognizer.onLongPress = ({ state }) => {
      if (state === GestureRecognizerState.Began) openBench();
    };
    return recognizer;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      if (view.current === null) return;
      const frame = view.current.getFrameInWindow();
      const window = root.view.getFrameInWindow();
      // The view can be wider than the window: the target is the part on screen.
      const x = Math.max(frame.x, window.x);
      const y = Math.max(frame.y, window.y);
      const right = Math.min(frame.x + frame.width, window.x + window.width);
      const bottom = Math.min(frame.y + frame.height, window.y + window.height);
      emit({
        type: 'layout',
        screen: 'home',
        platform,
        density: null,
        window: {
          x: round(window.x),
          y: round(window.y),
          width: round(window.width),
          height: round(window.height),
        },
        targets: {
          enter: {
            x: round(x),
            y: round(y),
            width: round(right - x),
            height: round(bottom - y),
          },
        },
        enterHoldMs: ENTRY_HOLD * 1000,
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [root]);

  return { ref: view, gestureRecognizers: [hold] };
}
