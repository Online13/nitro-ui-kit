/**
 * Bench instrumentation: named marks with their time, the events of the native press detectors,
 * and the timers that fire.
 *
 * - The JavaScript copy of the old Pressable (`js-pressable.tsx`) calls `count` from each gesture
 *   recognizer callback and at each hybrid object it creates.
 * - `detectorProbe` wraps the callbacks that the kit Pressable gives to the `PressDetector` of
 *   `nitro-ui-pressable`, without changing the package: each event the native code sends to
 *   JavaScript becomes a mark.
 * - `wrapTimers` counts the `setTimeout` and `setInterval` callbacks that run.
 */

/** One mark: a name and the time it was made, from `performance.now()`. */
export interface Mark {
  name: string;
  t: number;
}

type MarkListener = (mark: Mark) => void;

const listeners = new Set<MarkListener>();

/** Makes a mark, and gives it to the listeners. */
export function count(name: string): void {
  if (listeners.size === 0) return;
  const mark = { name, t: performance.now() };
  for (const listener of listeners) listener(mark);
}

/** Calls `listener` with each mark. Returns the function that stops it. */
export function listen(listener: MarkListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The three callbacks of a `PressDetector`. */
const DETECTOR_EVENTS = ['onPressIn', 'onPressOut', 'onPress'] as const;

type HybridClass = { prototype: object; new (): object };
type NitroProxy = { getHybridClass(name: string): unknown };

export interface DetectorProbe {
  /** False when the detectors cannot be observed: `error` says why. */
  installed: boolean;
  error?: string;
}

function findSetter(object: object, name: string) {
  let owner: object | null = object;
  while (owner !== null) {
    const descriptor = Object.getOwnPropertyDescriptor(owner, name);
    if (descriptor !== undefined) return descriptor;
    owner = Object.getPrototypeOf(owner);
  }
  return undefined;
}

/** Gives each callback set on `instance` a wrapper that makes a mark when native code calls it. */
function observe(instance: object) {
  for (const event of DETECTOR_EVENTS) {
    const descriptor = findSetter(instance, event);
    const { get, set } = descriptor ?? {};
    if (set === undefined) throw new Error(`No setter for ${event}.`);
    Object.defineProperty(instance, event, {
      configurable: true,
      enumerable: descriptor?.enumerable,
      get: get === undefined ? undefined : () => get.call(instance),
      set(value: unknown) {
        count(`detector:set:${event}`);
        set.call(
          instance,
          typeof value === 'function'
            ? (...args: unknown[]) => {
                count(
                  args.length === 0
                    ? `detector:${event}`
                    : `detector:${event}:${String(args[0])}`,
                );
                return (value as (...values: unknown[]) => unknown)(...args);
              }
            : value,
        );
      },
    });
  }
}

/**
 * Observes the `PressDetector`s of `nitro-ui-pressable`. Each detector created after this call
 * reports, as marks:
 * - `hybrid:PressDetector` when it is created,
 * - `detector:set:<event>` when its callback is set (once per detector, at creation),
 * - `detector:onPressIn`, `detector:onPressOut:<cancelled>` and `detector:onPress` each time the
 *   native code calls JavaScript.
 *
 * The accessors of the hybrid prototype cannot be redefined, and the package keeps the class it
 * gets the first time, so this must run before the first Pressable is created: it replaces
 * `getHybridClass` for `pressable.PressDetector` with a constructor that observes each new
 * detector, while `observeDetectors(true)`. With no listener, a mark returns at once.
 */
function installDetectorProbe(): DetectorProbe {
  const proxy = (globalThis as { NitroModulesProxy?: NitroProxy })
    .NitroModulesProxy;
  if (proxy === undefined)
    return { installed: false, error: 'No NitroModulesProxy.' };
  try {
    const original = proxy.getHybridClass.bind(proxy);
    let probed: unknown;
    const getHybridClass = (name: string) => {
      const hybridClass = original(name);
      if (name !== 'pressable.PressDetector') return hybridClass;
      if (probed === undefined) {
        const Detector = hybridClass as HybridClass;
        function ProbedPressDetector() {
          const instance = new Detector();
          count('hybrid:PressDetector');
          if (observing) observe(instance);
          return instance;
        }
        ProbedPressDetector.prototype = Detector.prototype;
        probed = ProbedPressDetector;
      }
      return probed;
    };
    Object.defineProperty(proxy, 'getHybridClass', {
      configurable: true,
      writable: true,
      value: getHybridClass,
    });
    if (proxy.getHybridClass !== getHybridClass)
      return { installed: false, error: 'getHybridClass cannot be replaced.' };
    return { installed: true };
  } catch (error) {
    return { installed: false, error: String(error) };
  }
}

let observing = false;

/**
 * Whether the detectors created from now on are observed. Off by default: the app then only
 * counts the creations. The mount measure turns it off, so the wrappers do not weigh on it.
 */
export function observeDetectors(on: boolean) {
  observing = on;
}

/** Installed when the app starts: see `installDetectorProbe`. */
export const detectorProbe: DetectorProbe = installDetectorProbe();

type TimerFunction = (
  callback: (...args: unknown[]) => void,
  ms?: number,
  ...args: unknown[]
) => unknown;

/**
 * Replaces `setTimeout` and `setInterval` with versions that make a mark each time a callback
 * runs: `timer:timeout:<delay>` and `timer:interval:<delay>`. Returns the function that puts the
 * originals back.
 */
export function wrapTimers(): () => void {
  const scope = globalThis as unknown as Record<string, TimerFunction>;
  const originalTimeout = scope.setTimeout;
  const originalInterval = scope.setInterval;
  const wrap =
    (original: TimerFunction, kind: string): TimerFunction =>
    (callback, ms, ...args) =>
      original(
        (...values: unknown[]) => {
          count(`timer:${kind}:${Math.round(ms ?? 0)}`);
          callback(...values);
        },
        ms,
        ...args,
      );
  scope.setTimeout = wrap(originalTimeout, 'timeout');
  scope.setInterval = wrap(originalInterval, 'interval');
  return () => {
    scope.setTimeout = originalTimeout;
    scope.setInterval = originalInterval;
  };
}
