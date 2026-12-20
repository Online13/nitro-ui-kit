/** The exits a closing layer waits for: one per component that called `useLayerExit()`. */
export class LayerExits {
  /** Each mounted component, and the last close whose exit it finished. */
  private readonly components = new Map<object, number>();

  /** Called when a component finished its exit, or was unmounted. */
  onChange?: () => void;

  /** Waits for `component` from now on. Returns the function that stops waiting for it. */
  add(component: object): () => void {
    this.components.set(component, 0);
    return () => {
      this.components.delete(component);
      this.onChange?.();
    };
  }

  /** `component` finished its exit for the close number `close`. */
  finish(component: object, close: number): void {
    if (!this.components.has(component)) return;
    this.components.set(component, close);
    this.onChange?.();
  }

  /** Whether every component finished its exit for the close number `close`. */
  isFinished(close: number): boolean {
    for (const finished of this.components.values()) {
      if (finished !== close) return false;
    }
    return true;
  }
}
