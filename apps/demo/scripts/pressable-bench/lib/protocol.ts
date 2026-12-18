/**
 * Reads the `BENCH <json>` lines that the bench of the demo app prints, and joins the parts of
 * the long messages. Shared by the runners: see ../README.md.
 */

export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Gesture {
  gesture: 'tap' | 'hold' | 'swipe' | 'holdSwipe';
  target: string;
  count: number;
  gapMs: number;
  ms?: number;
  holdMs?: number;
  dx?: number;
  dy?: number;
  alternate?: boolean;
}

export type BenchMessage =
  | {
      type: 'layout';
      screen: 'home' | 'bench';
      step?: number;
      platform: string;
      targets: Record<string, Frame | null>;
      [key: string]: unknown;
    }
  | {
      type: 'ready';
      step: number;
      steps: number;
      scenario: string;
      impl: 'js' | 'native' | 'both';
      platform: string;
      auto: boolean;
      checks: string;
      input: Gesture[];
    }
  | {
      type: 'result';
      scenario: string;
      impl: 'js' | 'native';
      platform: string;
      step: number;
      pass: boolean | null;
      metrics: Record<string, unknown>;
      samples: unknown[];
      [key: string]: unknown;
    }
  | {
      type: 'cb';
      cb: string;
      target?: string;
      cancelled?: boolean;
      state?: string;
      t: number;
      wall: number | null;
    }
  | { type: 'probe'; length: number; data: string }
  | { type: 'info' | 'skipped' | 'done'; [key: string]: unknown };

const PREFIX = 'BENCH {';

/** Joins the parts of the long messages. Feed it every log line, in order. */
export class BenchParser {
  private readonly chunks = new Map<string, string[]>();

  /** The messages that this line completes: none, or one. */
  public feed(line: string): BenchMessage[] {
    const at = line.indexOf(PREFIX);
    if (at < 0) return [];
    let message: { type: string; [key: string]: unknown };
    try {
      message = JSON.parse(line.slice(at + PREFIX.length - 1));
    } catch {
      return [];
    }
    if (message.type !== 'part') return [message as BenchMessage];
    const { id, part, parts, data } = message as unknown as {
      id: string;
      part: number;
      parts: number;
      data: string;
    };
    const pieces = this.chunks.get(id) ?? new Array<string>(parts);
    pieces[part] = data;
    this.chunks.set(id, pieces);
    for (let index = 0; index < parts; index += 1)
      if (pieces[index] === undefined) return [];
    this.chunks.delete(id);
    return [JSON.parse(pieces.join('')) as BenchMessage];
  }
}

/** The center of a frame. */
export function center(frame: Frame) {
  return { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
}
