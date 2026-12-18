/**
 * Touch, app and screen primitives for the iOS simulator on Limrun, through the `lim` CLI.
 *
 * Every command runs `npx -y lim ios <command>` from the repository root. A CLI call costs
 * about 1.5 to 2 s on the host (Node start plus the network), so a gesture that needs exact
 * timing is never made of several CLI calls: it is one `perform` batch, whose waits run on the
 * instance. Measured on the simulator (backboardd touch timestamps, see `syslog.ts`):
 * a hold of N ms lasts N + 1 to N + 5 ms, a move every 16 ms arrives every 16.5 to 18 ms.
 *
 * The instance is `LIM_IOS_ID` when it is set, else the last iOS instance `lim` created for
 * this workspace.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const BUNDLE_ID = 'com.example.demo';
export const REPO_ROOT = resolve(import.meta.dir, '../../../../..');

export interface Point {
  x: number;
  y: number;
}

/** One action of `lim ios perform`. Coordinates are in screen points. */
export type Action =
  | { type: 'touchDown'; x: number; y: number }
  | { type: 'touchMove'; x: number; y: number }
  | { type: 'touchUp'; x: number; y: number }
  | { type: 'wait'; durationMs: number }
  | { type: 'tap'; x: number; y: number }
  | {
      type: 'scroll';
      direction: 'up' | 'down' | 'left' | 'right';
      pixels: number;
      coordinate?: [number, number];
      momentum?: number;
    }
  | { type: 'openUrl'; url: string };

function idArgs(): string[] {
  const id = process.env.LIM_IOS_ID;
  return id ? ['--id', id] : [];
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

/** Runs `lim ios <args>` and throws when it fails. */
export async function limIos(
  args: string[],
  options: { allowFailure?: boolean } = {},
): Promise<RunResult> {
  const proc = Bun.spawn(['npx', '-y', 'lim', 'ios', ...args, ...idArgs()], {
    cwd: REPO_ROOT,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0 && !options.allowFailure) {
    throw new Error(
      `lim ios ${args.join(' ')} failed (${exitCode}): ${stderr || stdout}`,
    );
  }
  return { stdout, stderr, exitCode };
}

let tempDir: string | undefined;

/** Runs a batch of actions on the instance. The waits of the batch run there, not on the host. */
export async function perform(actions: Action[]): Promise<void> {
  tempDir ??= mkdtempSync(join(tmpdir(), 'bench-ios-'));
  const file = join(
    tempDir,
    `actions-${Date.now()}-${Math.random().toString(36).slice(2)}.json`,
  );
  writeFileSync(file, JSON.stringify(actions));
  await limIos(['perform', '--file', file]);
}

// Gestures, as actions to batch or to run at once.

export function holdActions(at: Point, durationMs: number): Action[] {
  return [
    { type: 'touchDown', ...at },
    { type: 'wait', durationMs },
    { type: 'touchUp', ...at },
  ];
}

export interface DragOptions {
  /** Time the finger stays still on `from` before it moves. Default 0. */
  holdMs?: number;
  /** Duration of the move from `from` to `to`. Default 300. */
  durationMs?: number;
  /** Number of moves. Default: one every 16 ms. */
  steps?: number;
  /**
   * Time the finger stays on `to` before it lifts. Default 0: a fling when the move is fast.
   * A real digitizer keeps sending the position of a still finger, and UIKit then sees the speed
   * fall to 0. An injected touch sends nothing while it waits, so UIKit keeps the speed of the last
   * move and the list flings anyway (measured: a 100 pt drag with a 150 ms silent stop moved the
   * content 325 pt). So the stop sends a move every 16 ms, 0.25 pt back and forth: 90 pt.
   */
  endHoldMs?: number;
}

/** A touch that goes down on `from`, moves in a straight line to `to`, and lifts there. */
export function dragActions(
  from: Point,
  to: Point,
  options: DragOptions = {},
): Action[] {
  const durationMs = options.durationMs ?? 300;
  const steps = Math.max(1, options.steps ?? Math.round(durationMs / 16));
  const stepMs = durationMs / steps;
  const actions: Action[] = [{ type: 'touchDown', ...from }];
  if (options.holdMs)
    actions.push({ type: 'wait', durationMs: options.holdMs });
  for (let i = 1; i <= steps; i++) {
    actions.push({ type: 'wait', durationMs: Math.round(stepMs) });
    actions.push({
      type: 'touchMove',
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    });
  }
  for (let t = 0; t < (options.endHoldMs ?? 0); t += 16) {
    actions.push({ type: 'wait', durationMs: 16 });
    actions.push({
      type: 'touchMove',
      x: to.x,
      y: to.y + ((t / 16) % 2 ? 0.25 : 0),
    });
  }
  actions.push({ type: 'touchUp', ...to });
  return actions;
}

export function waitAction(durationMs: number): Action {
  return { type: 'wait', durationMs };
}

/** A tap of about 50 ms (the down-to-up time `lim ios tap` gives, measured 51 ms). */
export const tap = (at: Point, holdMs = 50) => perform(holdActions(at, holdMs));
export const hold = (at: Point, durationMs: number) =>
  perform(holdActions(at, durationMs));
export const drag = (from: Point, to: Point, options?: DragOptions) =>
  perform(dragActions(from, to, options));

/**
 * The scroll gesture of Limrun: a drag of `pixels` from `coordinate` (default: the center of the
 * screen), with inertia from 0 (none) to 1. Note the direction is the content's, not the finger's.
 */
export async function scroll(
  direction: 'up' | 'down' | 'left' | 'right',
  pixels: number,
  options: { coordinate?: Point; momentum?: number } = {},
): Promise<void> {
  const args = ['scroll', direction, '--amount', String(pixels)];
  if (options.coordinate)
    args.push(
      '--coordinate',
      `${options.coordinate.x},${options.coordinate.y}`,
    );
  if (options.momentum !== undefined)
    args.push('--momentum', String(options.momentum));
  await limIos(args);
}

// App and screen.

/**
 * Launches the app, relaunching it when it runs. Extra environment variables are passed to the
 * process; `OS_ACTIVITY_DT_MODE=YES` also copies the app's os_log lines to its stderr, which
 * `lim ios app-log` reads (the second way to read the logs, see `syslog.ts`).
 */
export async function launchApp(
  env: Record<string, string> = {},
): Promise<void> {
  const args = [
    'launch-app',
    BUNDLE_ID,
    '--detach',
    '--mode',
    'RelaunchIfRunning',
  ];
  for (const [key, value] of Object.entries(env))
    args.push('--env', `${key}=${value}`);
  await limIos(args);
}

export async function terminateApp(): Promise<void> {
  await limIos(['terminate-app', BUNDLE_ID], { allowFailure: true });
}

export async function openUrl(url: string): Promise<void> {
  await limIos(['open-url', url]);
}

/** Saves a screenshot in screen points (402 × 874 on the iPhone 16 Pro simulator). */
export async function screenshot(path: string): Promise<void> {
  await limIos(['screenshot', path, '--size', 'scaled']);
}

export interface AxElement {
  label: string;
  value: string | null;
  type: string;
  frame: { x: number; y: number; width: number; height: number };
}

/** The accessibility elements on screen, flattened. Each text of the app is one element. */
export async function axElements(): Promise<AxElement[]> {
  const { stdout } = await limIos(['ax', 'tree', '--json']);
  const out: AxElement[] = [];
  const walk = (nodes: any[]) => {
    for (const node of nodes) {
      out.push({
        label: node.AXLabel ?? '',
        value: node.AXValue ?? null,
        type: node.type,
        frame: node.frame,
      });
      walk(node.children ?? []);
    }
  };
  walk(JSON.parse(stdout));
  return out;
}

export interface PerfSample {
  cpuPercent: number;
  footprintBytes: number;
  peakFootprintBytes: number;
  threadCount: number;
  ts: number;
}

/** CPU and memory of the app, sampled once a second by Limrun. `since` is like `30s` (10 min at most). */
export async function appPerf(since?: string): Promise<unknown> {
  const args = ['perf', '--app', BUNDLE_ID, '--json'];
  if (since) args.push('--since', since);
  const { stdout } = await limIos(args);
  return JSON.parse(stdout);
}

export const sleep = (ms: number) =>
  new Promise((done) => setTimeout(done, ms));
