/**
 * Runs the Pressable bench of the demo app on a Limrun iOS simulator and writes the results.
 *
 *   LIM_IOS_ID=<instance> bun apps/demo/scripts/pressable-bench/ios/run.ts [--out <file>]
 *     [--only <scenario,scenario>] [--no-restart]
 *
 * The app must be installed as a Release build (see apps/demo/README.md, "On iOS without a Mac").
 * The touches are `lim ios perform` batches: their waits run on the simulator, so the timing is
 * the simulator's. The log is `lim ios syslog`: it has the app's `BENCH` lines and the finger
 * down and up of backboardd, on one clock. With them, the runner also measures directly, for each
 * touch, finger down to press-in and finger up to onPress (`ios.direct` in each result).
 * See ../README.md for the protocol.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  BenchParser,
  center,
  type BenchMessage,
  type Frame,
  type Gesture,
} from '../lib/protocol';
import {
  appPerf,
  dragActions,
  holdActions,
  launchApp,
  limIos,
  perform,
  sleep,
  type Action,
} from './lim';
import { Syslog, type TouchEdge } from './syslog';

/** Down time of a `tap` gesture: the README says down and up at once. */
const TAP_MS = 30;
/** Time between two repetitions when `gapMs` is 0, so that two touches never merge. */
const MIN_GAP_MS = 20;
/**
 * Scenarios whose moves end with the finger still for this long before it lifts, so that the
 * list does not fling. A fling of the simulator decelerates for about 2 s: the next touch, 1.5 s
 * later, lands on a list still moving, which takes the touch to stop itself, and no press can
 * start. In `fps` the fling is wanted.
 */
const END_HOLD_MS: Record<string, number> = { flash: 150, holdScroll: 150 };
/** The syslog prints the host's local time: the app's `wall` is UTC. */
const MAX_TZ_HOURS = 14;

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index < 0 ? undefined : process.argv[index + 1];
}

const out = resolve(
  option('out') ?? resolve(import.meta.dir, '../results/ios.json'),
);
const only = option('only')?.split(',');
const restart = !process.argv.includes('--no-restart');
const log = (text: string) => console.log(`[bench] ${text}`);

// The log.

type Timed<T> = T & { logTime: number };
type Message = Timed<BenchMessage>;

const syslog = new Syslog();
const parser = new BenchParser();
const queue: Message[] = [];
let waiter: (() => void) | undefined;
/** The probe line as the log gave it. */
let probe: { bytes: number; dataBytes: number; tail: string } | undefined;

syslog.onBench = (line, time) => {
  if (line.startsWith('BENCH {"type":"probe"')) {
    const data = /"data":"(x*)/.exec(line)?.[1] ?? '';
    probe = {
      bytes: Buffer.byteLength(line),
      dataBytes: data.length,
      tail: line.slice(data.length + line.indexOf(data)),
    };
  }
  for (const message of parser.feed(line)) {
    queue.push({ ...message, logTime: time } as Message);
    waiter?.();
  }
};

async function next<T extends BenchMessage>(
  match: (message: BenchMessage) => message is T,
  timeoutMs: number,
  seen: (message: Message) => void = () => {},
): Promise<Timed<T>> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    while (queue.length > 0) {
      const message = queue.shift() as Message;
      if (match(message)) return message as Timed<T>;
      seen(message);
    }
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

function actions(
  input: Gesture[],
  targets: Record<string, Frame | null>,
  endHoldMs = 0,
): Action[] {
  const list: Action[] = [];
  for (const gesture of input) {
    const frame = targets[gesture.target];
    if (frame == null) throw new Error(`No target ${gesture.target}`);
    const start = center(frame);
    for (let repetition = 0; repetition < gesture.count; repetition += 1) {
      const sign = gesture.alternate && repetition % 2 === 1 ? -1 : 1;
      const end = {
        x: start.x + sign * (gesture.dx ?? 0),
        y: start.y + sign * (gesture.dy ?? 0),
      };
      switch (gesture.gesture) {
        case 'tap':
          list.push(...holdActions(start, TAP_MS));
          break;
        case 'hold':
          list.push(...holdActions(start, gesture.ms ?? 0));
          break;
        case 'swipe':
          list.push(
            ...dragActions(start, end, { durationMs: gesture.ms, endHoldMs }),
          );
          break;
        case 'holdSwipe':
          list.push(
            ...dragActions(start, end, {
              holdMs: gesture.holdMs,
              durationMs: gesture.ms,
              endHoldMs,
            }),
          );
          break;
      }
      list.push({ type: 'wait', durationMs: gesture.gapMs || MIN_GAP_MS });
    }
  }
  return list;
}

async function tapAt(frame: Frame | null | undefined) {
  if (frame == null) throw new Error('No frame to tap.');
  await perform(holdActions(center(frame), 50));
}

// The direct measure: backboardd's finger down and up, joined to the `cb` lines of the step.

type Cb = Timed<Extract<BenchMessage, { type: 'cb' }>>;

interface Touch {
  down: number;
  up: number | null;
  /** First kit `in` after the finger went down and before the next touch. */
  downToIn: number | null;
  /** First kit `out` after the finger lifted. */
  upToOut: number | null;
  /** First kit `press` after the finger lifted. */
  upToPress: number | null;
}

function touchesOf(
  edges: TouchEdge[],
): Array<{ down: number; up: number | null }> {
  const list: Array<{ down: number; up: number | null }> = [];
  for (const edge of edges) {
    if (edge.down) list.push({ down: edge.time, up: null });
    else if (list.length > 0 && list[list.length - 1].up === null)
      list[list.length - 1].up = edge.time;
  }
  return list;
}

function direct(edges: TouchEdge[], cbs: Cb[], offset: number): Touch[] {
  const touches = touchesOf(edges);
  const kit = cbs.filter((cb) => ['in', 'out', 'press'].includes(cb.cb));
  // Device time of a callback: its os_log time (same clock as backboardd).
  const at = (cb: Cb) => cb.logTime;
  return touches.map((touch, index) => {
    const end = touches[index + 1]?.down ?? Infinity;
    const first = (name: string, from: number | null) =>
      from === null
        ? null
        : (kit.find((cb) => cb.cb === name && at(cb) >= from && at(cb) < end) ??
          null);
    const pressIn = first('in', touch.down);
    const out = first('out', touch.up);
    const press = first('press', touch.up);
    const round = (value: number) => Math.round(value * 1000) / 1000;
    return {
      down: round(touch.down - offset),
      up: touch.up === null ? null : round(touch.up - offset),
      downToIn: pressIn ? round(at(pressIn) - touch.down) : null,
      upToOut: out && touch.up !== null ? round(at(out) - touch.up) : null,
      upToPress:
        press && touch.up !== null ? round(at(press) - touch.up) : null,
    };
  });
}

function distribution(values: number[]) {
  if (values.length === 0) return { n: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const pick = (q: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const stdev = Math.sqrt(
    values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length,
  );
  const r = (value: number) => Math.round(value * 1000) / 1000;
  return {
    n: values.length,
    median: r(pick(0.5)),
    p10: r(pick(0.1)),
    p90: r(pick(0.9)),
    min: r(sorted[0]),
    max: r(sorted[sorted.length - 1]),
    mean: r(mean),
    stdev: r(stdev),
  };
}

// The run.

async function main() {
  const instance = process.env.LIM_IOS_ID ?? null;
  const info = await limIos(['info', '--json']).then(
    (result) => JSON.parse(result.stdout),
    () => null,
  );
  await syslog.start();
  log('Log stream started');

  const results: unknown[] = [];
  const other: Message[] = [];
  const callbacks: Cb[] = [];
  const steps: unknown[] = [];
  const keep = (message: Message) => {
    if (message.type === 'probe') return;
    if (message.type === 'cb') callbacks.push(message as Cb);
    else if (message.type === 'result') results.push(message);
    else other.push(message);
  };
  const startedAt = new Date().toISOString();

  /** os_log time minus `wall`, for each `cb` line: the time zone plus the delay of the log. */
  const clock = () => {
    const raw = callbacks
      .filter((cb) => cb.wall !== null)
      .map((cb) => cb.logTime - (cb.wall as number));
    if (raw.length === 0) return { n: 0 };
    const hour = 3_600_000;
    const zone =
      Math.round(raw.sort((a, b) => a - b)[raw.length >> 1] / hour) * hour;
    if (Math.abs(zone) > MAX_TZ_HOURS * hour)
      return { n: raw.length, zone: null };
    return {
      zoneMs: zone,
      logMinusWallMs: distribution(raw.map((value) => value - zone)),
    };
  };

  const write = () => {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(
      out,
      `${JSON.stringify(
        {
          platform: 'ios',
          startedAt,
          instance,
          device: info,
          runner: {
            touches:
              'lim ios perform batches (touchDown, touchMove every 16 ms, touchUp, wait)',
            tapMs: TAP_MS,
            minGapMs: MIN_GAP_MS,
            log: 'lim ios syslog: os_log of the app (category JavaScript) and backboardd TouchEvents',
          },
          probe: { printed: 4000, received: probe ?? null },
          clock: clock(),
          results,
          steps,
          messages: other,
          callbacks,
        },
        null,
        2,
      )}\n`,
    );
  };

  try {
    if (restart) {
      await launchApp();
      const home = await next(
        (message): message is Extract<BenchMessage, { type: 'layout' }> =>
          message.type === 'layout' && message.screen === 'home',
        60_000,
      );
      const enter = home.targets.enter;
      if (enter == null) throw new Error('No entry target on Home.');
      log('Entering the bench');
      await perform(holdActions(center(enter), 2600));
    }

    let layout: Extract<BenchMessage, { type: 'layout' }> | undefined;
    for (;;) {
      const message = await next(
        (item): item is Extract<BenchMessage, { type: 'ready' | 'done' }> =>
          item.type === 'ready' || item.type === 'done',
        240_000,
        (item) => {
          if (item.type === 'layout' && item.screen === 'bench')
            layout = item as Extract<BenchMessage, { type: 'layout' }>;
          keep(item);
        },
      );
      if (message.type === 'done') {
        keep(message);
        break;
      }
      if (message.type !== 'ready' || layout === undefined)
        throw new Error('A step is ready with no layout.');
      const { step, steps: total, scenario, impl, input, auto } = message;
      if (auto) {
        log(`${step}/${total - 1} ${scenario}: runs by itself`);
        continue;
      }
      if (
        scenario !== 'start' &&
        only !== undefined &&
        !only.includes(scenario)
      ) {
        await tapAt(layout.targets.skip);
        continue;
      }
      const window = (layout as { window?: Frame }).window;
      if (window == null || window.width >= window.height)
        throw new Error(`Not in portrait: ${JSON.stringify(window)}`);
      log(`${step}/${total - 1} ${scenario} (${impl})`);

      const edgesBefore = syslog.touches.length;
      const cbsBefore = callbacks.length;
      const started = Date.now();
      const endHoldMs = END_HOLD_MS[scenario] ?? 0;
      await perform(actions(input, layout.targets, endHoldMs));
      const inputMs = Date.now() - started;
      // Every finger-up of the input must be in the log before `next` is tapped: the stream can
      // lag by a second or two after a burst of touches.
      const expected =
        2 * input.reduce((sum, gesture) => sum + gesture.count, 0);
      for (
        let waited = 0;
        waited < 8000 && syslog.touches.length - edgesBefore < expected;
        waited += 200
      )
        await sleep(200);
      await sleep(300);
      const edgesAfter = syslog.touches.length;
      await tapAt(layout.targets.next);
      if (scenario === 'start') continue;

      const result = await next(
        (item): item is Extract<BenchMessage, { type: 'result' | 'skipped' }> =>
          (item.type === 'result' || item.type === 'skipped') &&
          (item as { step?: number }).step === step,
        120_000,
        keep,
      );
      // The `cb` lines of the step came before its result: they are in `callbacks`.
      const edges = syslog.touches.slice(edgesBefore, edgesAfter);
      const stepCbs = callbacks.slice(cbsBefore);
      const origin = edges[0]?.time ?? 0;
      const touches = direct(edges, stepCbs, origin);
      // A touch that lasted much longer than planned was stalled on its way to the simulator
      // (seen: a 30 ms tap held 729 ms): the step is disturbed and must be run again.
      const planned = input.flatMap((gesture) =>
        Array.from({ length: gesture.count }, () =>
          gesture.gesture === 'tap'
            ? TAP_MS
            : gesture.gesture === 'hold'
              ? (gesture.ms ?? 0)
              : (gesture.holdMs ?? 0) + (gesture.ms ?? 0) + endHoldMs * 1.4,
        ),
      );
      const disturbed = touches.flatMap((touch, index) =>
        touch.up !== null && touch.up - touch.down > planned[index] + 100
          ? [
              {
                touch: index,
                heldMs: touch.up - touch.down,
                plannedMs: planned[index],
              },
            ]
          : [],
      );
      if (disturbed.length > 0 || touches.length !== planned.length)
        log(
          `  disturbed: ${touches.length}/${planned.length} touches, ${JSON.stringify(disturbed)}`,
        );
      const ios: Record<string, unknown> = {
        input,
        endHoldMs,
        disturbed,
        touchesPlanned: planned.length,
        hostInputMs: inputMs,
        touches: touches.length,
        direct: {
          note: 'Simulator clock: backboardd finger down/up to the os_log time of the kit cb line. Times in ms; down/up from the first touch of the step.',
          downToIn: distribution(
            touches.flatMap((t) => (t.downToIn === null ? [] : [t.downToIn])),
          ),
          upToOut: distribution(
            touches.flatMap((t) => (t.upToOut === null ? [] : [t.upToOut])),
          ),
          upToPress: distribution(
            touches.flatMap((t) => (t.upToPress === null ? [] : [t.upToPress])),
          ),
          heldMs: distribution(
            touches.flatMap((t) => (t.up === null ? [] : [t.up - t.down])),
          ),
          samples: touches,
        },
      };
      if (scenario === 'fps') ios.perf = await appPerf('30s').catch(() => null);
      if (result.type === 'result') results.push({ ...result, ios });
      else other.push(result);
      steps.push({ step, scenario, impl, ios });
      write();
    }
    write();
    log(`${results.length} results written to ${out}`);
  } finally {
    write();
    syslog.stop();
  }
}

await main();
process.exit(0);
