import { useLayoutEffect, useRef, useState } from 'react';

/** How long one update took, in milliseconds. */
export interface RenderTime {
  /** From the update to its commit: React, and the creation of the native views. */
  render: number;
  /** From the update to two frames after its commit. Two frames are about 33 ms at 60 Hz. */
  shown: number;
}

const nextFrame = () =>
  new Promise<number>((resolve) => requestAnimationFrame(resolve));

/**
 * Measures the updates of the component that calls it. `measure` runs a state update of that
 * component, which must render it, and gives the time it took.
 */
export function useRenderTime() {
  const committed = useRef<((at: number) => void) | undefined>(undefined);
  // Runs after the layout effects of the children, so what they do is counted.
  useLayoutEffect(() => {
    committed.current?.(performance.now());
    committed.current = undefined;
  });
  const [measure] = useState(
    () =>
      async (update: () => void): Promise<RenderTime> => {
        await nextFrame();
        const commit = new Promise<number>((resolve) => {
          committed.current = resolve;
        });
        const start = performance.now();
        update();
        const end = await commit;
        await nextFrame();
        await nextFrame();
        return { render: end - start, shown: performance.now() - start };
      },
  );
  return measure;
}
