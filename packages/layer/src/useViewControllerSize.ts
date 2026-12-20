import { useMemo, useSyncExternalStore } from 'react';
import type { ViewController } from 'nitro-ui-renderer/hybrids';

/** The size of the view of a controller, in points. It changes when the device rotates. */
export function useViewControllerSize(controller: ViewController) {
  const store = useMemo(() => {
    const { view } = controller;
    let snapshot = { width: 0, height: 0 };
    return {
      getSnapshot: () => {
        const { width, height } = view.getFrame();
        if (width !== snapshot.width || height !== snapshot.height) {
          snapshot = { width, height };
        }
        return snapshot;
      },
      subscribe: (onChange: () => void) =>
        controller.addOnSizeChangedListener(onChange).remove,
    };
  }, [controller]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
