import type { ViewRef } from 'nitro-ui-renderer';
import { listen } from './instrument';
import { emitCallback, round } from './log';

/**
 * Prints a mark of a press callback: an event of the native detector, or a gesture recognizer
 * callback of the js copy. Timers, frames and creations are not printed.
 */
function printMark(name: string, t: number) {
  if (name.startsWith('detector:on')) {
    const [, event, cancelled] = name.split(':');
    emitCallback(
      `detector:${event}`,
      t,
      cancelled === undefined ? undefined : { cancelled: cancelled === 'true' },
    );
  } else if (name.startsWith('recognizer:')) {
    const [, callback, state] = name.split(':');
    // `Changed` comes with each move of the finger: counted, not printed.
    if (state === 'Changed') return;
    emitCallback(
      `recognizer:${callback}`,
      t,
      state === undefined ? undefined : { state },
    );
  }
}

/** The two implementations of the kit Pressable under test. */
export type Impl = 'js' | 'native';

export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One thing that happened during a step, at `t` milliseconds (`performance.now()`). */
export interface BenchEvent {
  t: number;
  /**
   * `in` and `out`: `onPressedChange(true)` and `(false)`. `press`: `onPress`. `scroll`: the
   * offset of a scroll view. Any other kind is a mark of `instrument.ts`.
   */
  kind: string;
  target?: string;
  /** A number a fixture attaches to the events of a target, for example its instance. */
  tag?: number;
  offset?: number;
}

/** What one press of a tracked target looked like. */
export interface PressLook {
  target: string;
  tIn: number;
  tOut?: number;
  tPress?: number;
  /** Lowest scale seen while the press was shown: the width of the target over its width at rest. */
  minScale: number;
  /** Lowest opacity of the pressable view seen while the press was shown. */
  minOpacity: number;
  scaleAtPress?: number;
  opacityAtPress?: number;
  /** Frames sampled. */
  frames: number;
}

/** How long a look is still sampled after the press ends, in ms: the release animation. */
const RELEASE_SAMPLING = 400;

/**
 * The record of one step: its events, the views of its targets, and the look of each press of the
 * targets it tracks.
 */
export class Session {
  /** When the step started: the times of the samples count from here. */
  public readonly origin = performance.now();
  public readonly events: BenchEvent[] = [];
  public readonly looks: PressLook[] = [];
  /** Last value of `onPressedChange` for each target. */
  public readonly pressed = new Map<string, boolean>();
  private readonly views = new Map<string, () => ViewRef | null>();
  private readonly rest = new Map<string, Frame>();
  private readonly tracked = new Set<string>();
  private readonly listeners = new Set<(event: BenchEvent) => void>();
  private readonly stopMarks: () => void;
  private sampling = false;
  private disposed = false;

  public constructor() {
    this.stopMarks = listen((mark) => {
      printMark(mark.name, mark.t);
      this.push({ t: mark.t, kind: mark.name });
    });
  }

  public push(event: BenchEvent) {
    if (this.disposed) return;
    this.events.push(event);
    for (const listener of this.listeners) listener(event);
  }

  /** Calls `listener` with each event. Returns the function that stops it. */
  public on(listener: (event: BenchEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Gives the view whose frame is the frame of the target `name`. */
  public register(name: string, view: () => ViewRef | null): () => void {
    this.views.set(name, view);
    return () => {
      if (this.views.get(name) === view) this.views.delete(name);
    };
  }

  /** Samples the look of each press of `name`. */
  public track(name: string) {
    this.tracked.add(name);
  }

  public measure(name: string): Frame | undefined {
    const view = this.views.get(name)?.();
    if (view == null) return undefined;
    const { x, y, width, height } = view.getFrameInWindow();
    return {
      x: round(x),
      y: round(y),
      width: round(width),
      height: round(height),
    };
  }

  /** The frame of every target, and keeps them as the frames at rest. */
  public layout(): Record<string, Frame> {
    const frames: Record<string, Frame> = {};
    for (const name of this.views.keys()) {
      const frame = this.measure(name);
      if (frame === undefined) continue;
      frames[name] = frame;
      this.rest.set(name, frame);
    }
    return frames;
  }

  /** The scale of a target: its width over its width at rest. */
  public scale(name: string): number | undefined {
    const rest = this.rest.get(name);
    const frame = this.measure(name);
    if (rest === undefined || frame === undefined || rest.width === 0)
      return undefined;
    return frame.width / rest.width;
  }

  /** The opacity of the pressable view of a target: the parent of its probe. */
  public opacity(name: string): number | undefined {
    return this.views.get(name)?.()?.parent?.opacity;
  }

  public pressedChange(name: string, pressed: boolean, tag?: number) {
    this.pressed.set(name, pressed);
    const t = performance.now();
    if (!this.disposed)
      emitCallback(pressed ? 'in' : 'out', t, { target: name });
    this.push({ t, kind: pressed ? 'in' : 'out', target: name, tag });
    if (!this.tracked.has(name)) return;
    if (pressed) {
      this.looks.push({
        target: name,
        tIn: t,
        minScale: this.scale(name) ?? 1,
        minOpacity: this.opacity(name) ?? 1,
        frames: 0,
      });
      this.startSampling();
    } else {
      const look = this.openLook(name);
      if (look !== undefined && look.tOut === undefined) look.tOut = t;
    }
  }

  public press(name: string, tag?: number) {
    const t = performance.now();
    if (!this.disposed) emitCallback('press', t, { target: name });
    this.push({ t, kind: 'press', target: name, tag });
    if (!this.tracked.has(name)) return;
    const look = this.lastLook(name);
    if (look === undefined || look.tPress !== undefined) return;
    look.tPress = t;
    look.scaleAtPress = this.scale(name);
    look.opacityAtPress = this.opacity(name);
  }

  /** Records that the instance `tag` of a target was removed. */
  public unmount(name: string, tag: number) {
    this.push({ t: performance.now(), kind: 'unmount', target: name, tag });
  }

  public scroll(name: string, offset: number) {
    this.push({ t: performance.now(), kind: 'scroll', target: name, offset });
  }

  private lastLook(name: string): PressLook | undefined {
    for (let index = this.looks.length - 1; index >= 0; index -= 1)
      if (this.looks[index].target === name) return this.looks[index];
    return undefined;
  }

  private openLook(name: string): PressLook | undefined {
    const look = this.lastLook(name);
    return look?.tOut === undefined ? look : undefined;
  }

  private isSampled(look: PressLook, now: number) {
    if (look.tPress !== undefined) return false;
    return look.tOut === undefined || now - look.tOut < RELEASE_SAMPLING;
  }

  private startSampling() {
    if (this.sampling) return;
    this.sampling = true;
    const frame = () => {
      if (this.disposed) return;
      const now = performance.now();
      let open = false;
      for (const look of this.looks) {
        if (!this.isSampled(look, now)) continue;
        open = true;
        look.frames += 1;
        const scale = this.scale(look.target);
        const opacity = this.opacity(look.target);
        if (scale !== undefined) look.minScale = Math.min(look.minScale, scale);
        if (opacity !== undefined)
          look.minOpacity = Math.min(look.minOpacity, opacity);
      }
      if (open) requestAnimationFrame(frame);
      else this.sampling = false;
    };
    requestAnimationFrame(frame);
  }

  public count(kind: string, target?: string): number {
    return this.events.filter(
      (event) =>
        event.kind === kind &&
        (target === undefined || event.target === target),
    ).length;
  }

  public dispose() {
    this.disposed = true;
    this.stopMarks();
    this.listeners.clear();
  }
}
