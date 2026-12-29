import {
  GestureRecognizerState,
  PanGestureRecognizer,
  TapGestureRecognizer,
  type ViewRef,
} from 'nitro-ui-renderer';
import { act, screen, userEvent } from 'nitro-ui-testing-library';

/** An element returned by a query of the testing library. */
export type Element = Parameters<typeof userEvent.tap>[0];

/**
 * For a press that must do nothing. `onPress` runs about 300 ms after a tap, once the press
 * animation is over: this waits for longer, so a call that should not happen is seen.
 *
 * In a layer, a press that closes it is followed by the exit animation: wait for `layerDelay`.
 */
export async function tapAndWait(element: Element, delay = 400) {
  await userEvent.tap(element);
  // Not inside `act()`: React would hold the updates until the end of the wait.
  await Bun.sleep(delay);
}

/** Milliseconds of a press, then of the exit of a layer, and a margin. */
export const layerDelay = 800;

/** The child of an element at `index`. For the elements that have no text to find them by. */
export function childAt(element: Element | null, index: number): Element {
  const child = element?.children[index];
  if (child === undefined || typeof child === 'string') {
    throw new Error(`There is no element at the index ${index}.`);
  }
  return child;
}

/** Presses beside the content of the open layer, on its `Backdrop`. */
export async function tapBackdrop() {
  const host = find(
    screen.container,
    (element) => element.type === 'LayerHost',
  );
  await userEvent.tap(childAt(host ?? null, 0));
}

/**
 * The back action, as the native host sends it: to the last layer that does not ignore it, and only
 * with `'close'`. A layer with `backBehavior` `'block'` gives its host `'close'` too.
 */
export async function pressBack() {
  const hosts: Element[] = [];
  find(screen.container, (element) => {
    if (element.type === 'LayerHost') hosts.push(element);
    return false;
  });
  const target = hosts.findLast((host) => host.props.backBehavior !== 'ignore');
  if (target?.props.backBehavior !== 'close') return;
  const host = target.props.host as { onBack?: () => void };
  await act(() => host.onBack?.());
}

function find(
  element: Element,
  matches: (element: Element) => boolean,
): Element | undefined {
  if (matches(element)) return element;
  for (const child of element.children) {
    if (typeof child === 'string') continue;
    const found = find(child, matches);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** Gives a size to a view: the tests have no layout engine. */
export function setSize(
  element: Element,
  size: { width: number; height: number },
) {
  const view = element.refValue as ViewRef;
  view.getFrame = () => ({ x: 0, y: 0, ...size });
}

/**
 * Presses an element at `x`, in the view the recognizer asks the location in. Like `drag`, it goes to
 * the nearest view that takes it, and does nothing when no view does. With 0 `touches`, it is a
 * screen reader that activates the view.
 */
export async function tapAt(element: Element, x: number, touches = 1) {
  for (
    let target: Element | null = element;
    target !== null;
    target = target.parent
  ) {
    const recognizers = (target.props.gestureRecognizers ?? []) as object[];
    const tap = recognizers.find(
      (recognizer): recognizer is TapGestureRecognizer =>
        recognizer instanceof TapGestureRecognizer && recognizer.isEnabled,
    );
    if (tap === undefined) continue;
    const view = target.refValue as ViewRef;
    Object.assign(tap, {
      numberOfTouches: touches,
      location: () => ({ x, y: 0 }),
    });
    await act(() => tap.onTap?.(tap, view));
    return;
  }
}

/**
 * Drags an element with one finger, through each of the `positions`, in points from where the
 * finger went down. Like a tap, it goes to the nearest view that takes it, and does nothing when no
 * view does. `start` is where the finger goes down, in the view the recognizer asks the location in.
 */
export async function drag(
  element: Element,
  positions: { x?: number; y?: number }[],
  start = 0,
) {
  let target: Element | null = element;
  let pan: PanGestureRecognizer | undefined;
  while (target !== null && pan === undefined) {
    const recognizers = (target.props.gestureRecognizers ?? []) as object[];
    pan = recognizers.find(
      (recognizer): recognizer is PanGestureRecognizer =>
        recognizer instanceof PanGestureRecognizer && recognizer.isEnabled,
    );
    if (pan === undefined) target = target.parent;
  }
  if (target === null || pan === undefined) return;

  const recognizer = pan;
  const view = target.refValue as ViewRef;
  const move = (state: GestureRecognizerState, { x = 0, y = 0 }) =>
    act(() => {
      Object.assign(recognizer, {
        state,
        translation: () => ({ x, y }),
        location: () => ({ x: start + x, y }),
      });
      recognizer.onPan?.(recognizer, view);
    });

  const [first = {}] = positions;
  recognizer.translation = () => ({ x: first.x ?? 0, y: first.y ?? 0 });
  if (recognizer.gestureRecognizerShouldBegin?.(recognizer, view) === false) {
    return;
  }
  await move(GestureRecognizerState.Began, {});
  for (const position of positions) {
    await move(GestureRecognizerState.Changed, position);
  }
  await move(GestureRecognizerState.Ended, positions.at(-1) ?? {});
}
