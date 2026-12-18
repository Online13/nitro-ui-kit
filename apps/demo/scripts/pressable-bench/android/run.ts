/**
 * Runs the Pressable bench of the demo app on an Android device and writes the results.
 *
 *   bun apps/demo/scripts/pressable-bench/android/run.ts [--serial <adb serial>] [--out <file>]
 *     [--only <scenario,scenario>] [--no-restart] [--hold-ms <ms,ms,...>] [--tap-period <ms>]
 *
 * The app must be installed, as a Release build: `bun run demo android --device <serial> --release`.
 * The touches are injected with `adb shell input`. The screen is locked in portrait during the run
 * (`accelerometer_rotation` and `user_rotation` set to 0), and the two settings are put back at
 * the end. See ../README.md for the protocol.
 */
import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import {
  BenchParser,
  center,
  type BenchMessage,
  type Frame,
  type Gesture,
} from '../lib/protocol';

const PACKAGE = 'com.example.demo';

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index < 0 ? undefined : process.argv[index + 1];
}

const serial = option('serial') ?? process.env.ANDROID_SERIAL;
const out = resolve(
  option('out') ?? resolve(import.meta.dirname, '../results/android.json'),
);
const only = option('only')?.split(',');
/**
 * Calibration of the hold-duration method: in `delayOutside` and `delayInScroll`, the holds take
 * these durations in turn (ms), in place of the one of the input. The result gets them as
 * `android.injectedHoldMs`, one per hold, in order.
 */
const holdOverride = option('hold-ms')?.split(',').map(Number);
const DELAY_SCENARIOS = ['delayOutside', 'delayInScroll'];
const restart = !process.argv.includes('--no-restart');
/**
 * `--tap-period <ms>`: the taps with `gapMs: 0` (the `rapid` scenario) start one `input tap` in
 * the background every `<ms>`, instead of one after the other. `input tap` starts a Java process
 * per tap, about 0.75 s on a Pixel 2 XL, slower than the press animation; started in parallel,
 * the taps come about `<ms>` apart. Each process injects its down and up a few ms apart, so two
 * taps rarely overlap. The shell cannot write the touchscreen device (SELinux), so there is no
 * faster way without root.
 */
const tapPeriod = option('tap-period');

function adb(...args: string[]): string {
  const result = spawnSync(
    'adb',
    [...(serial === undefined ? [] : ['-s', serial]), ...args],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  if (result.status !== 0)
    throw new Error(`adb ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout;
}

const shell = (command: string) => adb('shell', command);
const log = (text: string) => console.log(`[bench] ${text}`);

// The device.

function density(): number {
  const text = shell('wm density');
  const override = /Override density: (\d+)/.exec(text);
  const physical = /Physical density: (\d+)/.exec(text);
  const dpi = Number((override ?? physical)?.[1]);
  if (!Number.isFinite(dpi)) throw new Error(`Unknown density: ${text}`);
  return dpi / 160;
}

// Portrait. The runner locks the screen in portrait for the run, and puts the rotation settings
// back at the end. The values before the lock are kept in a file, so a run that was stopped does
// not take the locked values for the user's.

interface Rotation {
  accelerometer_rotation: string;
  user_rotation: string;
}

const rotationBackup = join(
  tmpdir(),
  `nitro-ui-kit-bench-rotation-${serial ?? 'default'}.json`,
);

function readRotation(): Rotation {
  return {
    accelerometer_rotation: shell(
      'settings get system accelerometer_rotation',
    ).trim(),
    user_rotation: shell('settings get system user_rotation').trim(),
  };
}

/** Locks portrait. Returns the settings to put back. */
function lockPortrait(): Rotation {
  const original = existsSync(rotationBackup)
    ? (JSON.parse(readFileSync(rotationBackup, 'utf8')) as Rotation)
    : readRotation();
  writeFileSync(rotationBackup, JSON.stringify(original));
  shell('settings put system accelerometer_rotation 0');
  shell('settings put system user_rotation 0');
  for (let tries = 0; tries < 30 && surfaceOrientation() !== 0; tries += 1)
    spawnSync('sleep', ['0.5']);
  return original;
}

function restoreRotation(original: Rotation) {
  const put = (name: keyof Rotation) => {
    const value = original[name];
    if (value === 'null' || value === '')
      shell(`settings delete system ${name}`);
    else shell(`settings put system ${name} ${value}`);
  };
  put('user_rotation');
  put('accelerometer_rotation');
  rmSync(rotationBackup, { force: true });
}

/** 0 in portrait. */
function surfaceOrientation(): number | undefined {
  const match = /SurfaceOrientation: (\d)/.exec(shell('dumpsys input'));
  return match === null ? undefined : Number(match[1]);
}

function checkPortrait(window: unknown) {
  const frame = window as { width: number; height: number } | null;
  const orientation = surfaceOrientation();
  if (orientation !== 0 || frame == null || frame.width >= frame.height)
    throw new Error(
      `Not in portrait: orientation ${orientation}, window ${JSON.stringify(frame)}.`,
    );
}

function wakeUp() {
  const power = shell('dumpsys power');
  if (!/mWakefulness=Awake/.test(power)) {
    shell('input keyevent KEYCODE_WAKEUP');
    spawnSync('sleep', ['1']);
  }
  const window = shell('dumpsys window');
  if (/isKeyguardShowing=true|mDreamingLockscreen=true/.test(window))
    throw new Error(
      'The screen is locked. Unlock the phone, then run the bench again.',
    );
}

function deviceInfo() {
  return {
    model: shell('getprop ro.product.model').trim(),
    android: shell('getprop ro.build.version.release').trim(),
    sdk: Number(shell('getprop ro.build.version.sdk').trim()),
    refreshRate: /fps=([\d.]+)/.exec(shell('dumpsys display'))?.[1] ?? null,
    density: density(),
  };
}

// The log.

const parser = new BenchParser();
const queue: BenchMessage[] = [];
let waiter: (() => void) | undefined;
const crashes: string[] = [];
/**
 * The marks the runner logs on the device around the events of a `holdSwipe`, with the time of
 * their log line: they place the injected touches on the clock of the `cb` lines.
 */
const inputs: { logTime: number; text: string }[] = [];
/** Bytes of the probe line as the log gave it: the app printed 4000. */
let probeReceived: number | undefined;

function startLogcat() {
  adb('logcat', '-c');
  const logcat = spawn(
    'adb',
    [
      ...(serial === undefined ? [] : ['-s', serial]),
      'logcat',
      '-v',
      'epoch',
      '-s',
      'NitroUI:*',
      'AndroidRuntime:E',
      'BenchInput:*',
    ],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  );
  let buffer = '';
  logcat.stdout.setEncoding('utf8');
  logcat.stdout.on('data', (data: string) => {
    buffer += data;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (/FATAL EXCEPTION|Process: com\.example\.demo/.test(line))
        crashes.push(line);
      const probe = line.indexOf('BENCH {"type":"probe"');
      if (probe >= 0) probeReceived = Buffer.byteLength(line.slice(probe));
      // The time of the log line, in seconds since the epoch, on the device clock.
      const logTime = Number(/^\s*(\d+\.\d+)/.exec(line)?.[1]);
      if (line.includes('BenchInput')) {
        inputs.push({ logTime, text: line.slice(line.indexOf('BenchInput')) });
        continue;
      }
      for (const message of parser.feed(line)) {
        queue.push(message.type === 'cb' ? { ...message, logTime } : message);
        waiter?.();
      }
    }
  });
  return logcat;
}

/** The next message that matches, within `timeoutMs`. The messages before it are given to `seen`. */
async function next<T extends BenchMessage>(
  match: (message: BenchMessage) => message is T,
  timeoutMs: number,
  seen: (message: BenchMessage) => void = () => {},
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    while (queue.length > 0) {
      const message = queue.shift() as BenchMessage;
      if (match(message)) return message;
      seen(message);
    }
    if (crashes.length > 0)
      throw new Error(`The app crashed:\n${crashes.join('\n')}`);
    const left = deadline - Date.now();
    if (left <= 0) throw new Error('Timed out waiting for the app.');
    await new Promise<void>((done) => {
      const timer = setTimeout(done, Math.min(left, 1000));
      waiter = () => {
        clearTimeout(timer);
        done();
      };
    });
    waiter = undefined;
  }
}

// The touches.

let scale = 1;

const px = (points: number) => Math.round(points * scale);
const seconds = (ms: number) => (ms / 1000).toFixed(3);

/** The shell commands of one gesture plan: they run on the device, so the timing is the device's. */
function commands(
  input: Gesture[],
  targets: Record<string, Frame | null>,
  holds?: number[],
): string[] {
  const lines: string[] = [];
  let holdIndex = 0;
  for (const gesture of input) {
    const frame = targets[gesture.target];
    if (frame == null) throw new Error(`No target ${gesture.target}`);
    const start = center(frame);
    const x = px(start.x);
    const y = px(start.y);
    for (let repetition = 0; repetition < gesture.count; repetition += 1) {
      const sign = gesture.alternate && repetition % 2 === 1 ? -1 : 1;
      const x2 = px(start.x + sign * (gesture.dx ?? 0));
      const y2 = px(start.y + sign * (gesture.dy ?? 0));
      switch (gesture.gesture) {
        case 'tap':
          if (tapPeriod !== undefined && gesture.gapMs === 0) {
            lines.push(
              `(input tap ${x} ${y} &)`,
              `sleep ${seconds(Number(tapPeriod))}`,
            );
            if (repetition === gesture.count - 1) lines.push('sleep 2');
          } else lines.push(`input tap ${x} ${y}`);
          break;
        case 'hold': {
          const ms =
            holds === undefined
              ? gesture.ms
              : (holds[holdIndex % holds.length] as number);
          holdIndex += 1;
          lines.push(`input swipe ${x} ${y} ${x} ${y} ${ms}`);
          break;
        }
        case 'swipe':
          lines.push(`input swipe ${x} ${y} ${x2} ${y2} ${gesture.ms}`);
          break;
        case 'holdSwipe': {
          // `input motionevent` starts a process per event, so the move takes about 1 s
          // whatever `ms` says: the scroll is slower, the check is the same.
          const mark = (text: string) =>
            lines.push(`log -t BenchInput 'holdSwipe ${repetition} ${text}'`);
          mark('DOWN');
          lines.push(`input motionevent DOWN ${x} ${y}`);
          lines.push(`sleep ${seconds(gesture.holdMs ?? 0)}`);
          mark('MOVE start');
          const moves = 5;
          for (let index = 1; index <= moves; index += 1) {
            const mx = Math.round(x + ((x2 - x) * index) / moves);
            const my = Math.round(y + ((y2 - y) * index) / moves);
            lines.push(`input motionevent MOVE ${mx} ${my}`);
          }
          mark('MOVE end');
          lines.push(`input motionevent UP ${x2} ${y2}`);
          mark('UP done');
          break;
        }
      }
      if (gesture.gapMs > 0) lines.push(`sleep ${seconds(gesture.gapMs)}`);
    }
  }
  return lines;
}

function run(lines: string[]) {
  if (lines.length > 0) shell(lines.join('; '));
}

function tapAt(frame: Frame | null | undefined) {
  if (frame == null) throw new Error('No frame to tap.');
  const point = center(frame);
  shell(`input tap ${px(point.x)} ${px(point.y)}`);
}

// Frame stats of Android, for the scroll scenario.

function gfxinfo() {
  const text = shell(`dumpsys gfxinfo ${PACKAGE}`);
  const number = (pattern: RegExp) => {
    const match = pattern.exec(text);
    return match === null ? null : Number(match[1]);
  };
  return {
    totalFrames: number(/Total frames rendered: (\d+)/),
    jankyFrames: number(/Janky frames: (\d+)/),
    jankyPercent: number(/Janky frames: \d+ \(([\d.]+)%\)/),
    p50: number(/50th percentile: (\d+)ms/),
    p90: number(/90th percentile: (\d+)ms/),
    p95: number(/95th percentile: (\d+)ms/),
    p99: number(/99th percentile: (\d+)ms/),
    missedVsync: number(/Number Missed Vsync: (\d+)/),
    slowUiThread: number(/Number Slow UI thread: (\d+)/),
    frameDeadlineMissed: number(/Number Frame deadline missed: (\d+)/),
  };
}

// The run.

async function main() {
  wakeUp();
  const rotation = lockPortrait();
  log(
    `Portrait locked (before: accelerometer_rotation ${rotation.accelerometer_rotation}, user_rotation ${rotation.user_rotation})`,
  );
  let rotationRestored = false;
  for (const signal of ['SIGINT', 'SIGTERM'] as const)
    process.once(signal, () => {
      restoreRotation(rotation);
      process.exit(130);
    });
  const device = deviceInfo();
  scale = device.density;
  log(`${device.model}, Android ${device.android}, ${scale} px per point`);

  const logcat = startLogcat();
  const results: unknown[] = [];
  const other: BenchMessage[] = [];
  const callbacks: BenchMessage[] = [];
  const keep = (message: BenchMessage) => {
    if (message.type === 'probe') return;
    if (message.type === 'cb') {
      callbacks.push(message);
      return;
    }
    if (message.type === 'result') results.push(message);
    else other.push(message);
  };
  const startedAt = new Date().toISOString();
  const write = () => {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(
      out,
      `${JSON.stringify({ platform: 'android', startedAt, device, rotation: { before: rotation, restored: rotationRestored }, probe: { printed: 4000, received: probeReceived ?? null }, results, messages: other, callbacks, inputs }, null, 2)}\n`,
    );
  };

  try {
    if (restart) {
      shell(`am force-stop ${PACKAGE}`);
      // Not `monkey`: it unlocks the rotation.
      shell(`am start -W -n ${PACKAGE}/.MainActivity`);
      const home = await next(
        (message): message is Extract<BenchMessage, { type: 'layout' }> =>
          message.type === 'layout' && message.screen === 'home',
        60_000,
      );
      const enter = home.targets.enter;
      if (enter == null) throw new Error('No entry target on Home.');
      const point = center(enter);
      log('Entering the bench');
      shell(
        `input swipe ${px(point.x)} ${px(point.y)} ${px(point.x)} ${px(point.y)} 2600`,
      );
    }

    let layout: Extract<BenchMessage, { type: 'layout' }> | undefined;
    for (;;) {
      const message = await next(
        (item): item is Extract<BenchMessage, { type: 'ready' | 'done' }> =>
          item.type === 'ready' || item.type === 'done',
        180_000,
        (item) => {
          if (item.type === 'layout' && item.screen === 'bench') layout = item;
          keep(item);
        },
      );
      if (message.type === 'done') {
        keep(message);
        break;
      }
      if (message.type !== 'ready' || layout === undefined)
        throw new Error('A step is ready with no layout.');
      const { step, steps, scenario, impl, input, auto } = message;
      if (auto) {
        log(`${step}/${steps - 1} ${scenario}: runs by itself`);
        continue;
      }
      if (
        scenario !== 'start' &&
        only !== undefined &&
        !only.includes(scenario)
      ) {
        tapAt(layout.targets.skip);
        continue;
      }
      log(`${step}/${steps - 1} ${scenario} (${impl})`);
      checkPortrait(layout.window);
      const isFps = scenario === 'fps';
      const holds =
        holdOverride !== undefined && DELAY_SCENARIOS.includes(scenario)
          ? holdOverride
          : undefined;
      if (isFps) shell(`dumpsys gfxinfo ${PACKAGE} reset`);
      run(commands(input, layout.targets, holds));
      const frames = isFps ? gfxinfo() : undefined;
      tapAt(layout.targets.next);
      if (frames !== undefined || holds !== undefined) {
        const result = await next(
          (item): item is Extract<BenchMessage, { type: 'result' }> =>
            item.type === 'result',
          60_000,
          keep,
        );
        const count = input.reduce((sum, gesture) => sum + gesture.count, 0);
        results.push({
          ...result,
          android: {
            ...(frames === undefined ? {} : { gfxinfo: frames }),
            ...(holds === undefined
              ? {}
              : {
                  injectedHoldMs: Array.from(
                    { length: count },
                    (_, index) => holds[index % holds.length],
                  ),
                }),
          },
        });
      }
      write();
    }
    write();
    log(`${results.length} results written to ${out}`);
  } finally {
    restoreRotation(rotation);
    rotationRestored = true;
    log(`Rotation settings restored: ${JSON.stringify(readRotation())}`);
    write();
    logcat.kill();
  }
}

await main();
