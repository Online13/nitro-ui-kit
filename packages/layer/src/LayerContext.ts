import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import type { LayerExits } from './LayerExits';
import type { LayerBackBehavior } from './specs/LayerHost.nitro';

export interface LayerContextValue {
  isOpen: boolean;
  close: () => void;
  /** How many times the layer closed. An exit belongs to one close. */
  closeCount: number;
  exits: LayerExits;
  backBehavior: LayerBackBehavior;
  /** Tells the layer that it has a backdrop. Returns the function that removes it. */
  addBackdrop: () => () => void;
}

export const LayerContext = createContext<LayerContextValue | undefined>(
  undefined,
);

export function useLayerContext(): LayerContextValue {
  const context = useContext(LayerContext);
  if (context === undefined) {
    throw new Error(
      'Backdrop, useLayer and useLayerExit must be used inside a <Layer>.',
    );
  }
  return context;
}

/** Whether the layer around the component is open, and a way to close it. */
export function useLayer(): { isOpen: boolean; close: () => void } {
  const { isOpen, close } = useLayerContext();
  return useMemo(() => ({ isOpen, close }), [isOpen, close]);
}

/**
 * For a component that animates its exit. When `isOpen` becomes `false`, the layer keeps its
 * children on screen until the component calls `onExited`.
 *
 * Call the `onExited` of the render where `isOpen` became `false`: when the layer opens again
 * during the exit, the one of the previous exit no longer does anything.
 */
export function useLayerExit(): { isOpen: boolean; onExited: () => void } {
  const { isOpen, closeCount, exits } = useLayerContext();
  const [component] = useState(() => ({}));
  useLayoutEffect(() => exits.add(component), [exits, component]);
  const onExited = useCallback(
    () => exits.finish(component, closeCount),
    [exits, component, closeCount],
  );
  return useMemo(() => ({ isOpen, onExited }), [isOpen, onExited]);
}
