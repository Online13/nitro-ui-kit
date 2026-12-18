/**
 * Prints the results of the bench as Markdown tables: js against native, the target, pass or fail.
 *
 *   bun apps/demo/scripts/pressable-bench/report.ts [results/android.json] [results/ios.json]
 *
 * With the two files, it also compares the behaviors of the two platforms (behavior 8).
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Distribution = { n: number; median?: number; p10?: number; p90?: number };

interface Result {
  scenario: string;
  impl: 'js' | 'native';
  platform: string;
  pass: boolean | null;
  metrics: Record<string, unknown>;
  android?: { gfxinfo?: Record<string, number | null> };
}

interface ResultFile {
  platform: string;
  device?: Record<string, unknown>;
  results: Result[];
}

const files = (
  process.argv.length > 2
    ? process.argv.slice(2)
    : ['results/android.json', 'results/ios.json']
)
  .map((file) => resolve(import.meta.dirname, file))
  .filter((file) => existsSync(file));

/** ms of tolerance around an expected delay. */
const DELAY_TOLERANCE = 30;
/** Expected finger down to press-in, in ms. */
const EXPECTED_DELAY: Record<string, Record<string, Record<string, number>>> = {
  delayOutside: {
    native: { android: 0, ios: 0 },
    js: { android: 0, ios: 150 },
  },
  delayInScroll: {
    native: { android: 100, ios: 150 },
    js: { android: 0, ios: 150 },
  },
};
/** Expected finger up to onPress: 2 × motion.press. */
const EXPECTED_UP_TO_PRESS = 300;
const UP_TO_PRESS_TOLERANCE = 40;

const BEHAVIORS: [string, string][] = [
  ['look', '1. Visual effect'],
  ['tap', '2. Animation always seen'],
  ['move', '3. A moving finger cancels'],
  ['flash', '4a. Scroll without a flash'],
  ['holdScroll', '4b. Scroll after a held press'],
  ['nested', '5. Nested'],
  ['disabled', '6. Disabled'],
  ['rapid', '7. Fast repeated presses'],
  ['unmount', '9. Cleanup'],
];

const verdict = (pass: boolean | null | undefined) =>
  pass === undefined
    ? 'not measured'
    : pass === null
      ? '-'
      : pass
        ? 'pass'
        : 'FAIL';

function median(value: unknown): number | undefined {
  return (value as Distribution | undefined)?.median;
}

function spread(value: unknown): string {
  const distribution = value as Distribution | undefined;
  if (distribution?.median === undefined) return 'no sample';
  return `${distribution.median} (p10 ${distribution.p10}, p90 ${distribution.p90}, n ${distribution.n})`;
}

function report(file: ResultFile) {
  const platform = file.platform;
  const find = (scenario: string, impl: 'js' | 'native') =>
    file.results.find(
      (result) => result.scenario === scenario && result.impl === impl,
    );
  const lines: string[] = [];
  const row = (...cells: string[]) => lines.push(`| ${cells.join(' | ')} |`);

  lines.push(`## ${platform}`, '');
  if (file.device !== undefined)
    lines.push(`Device: ${JSON.stringify(file.device)}`, '');

  lines.push('### Behaviors', '');
  row('Behavior', 'js', 'native', 'Key metric (js / native)');
  row('---', '---', '---', '---');
  for (const [scenario, title] of BEHAVIORS) {
    const js = find(scenario, 'js');
    const native = find(scenario, 'native');
    const key = (result: Result | undefined) => {
      if (result === undefined) return '-';
      const { metrics } = result;
      switch (scenario) {
        case 'flash':
          return `flashes ${metrics.flashes}`;
        case 'rapid':
          return `stuck ${metrics.stuck}`;
        case 'unmount':
          return `late onPress ${metrics.lateOnPress}`;
        case 'holdScroll':
          return `scrolled ${metrics.scrolledAfterHold}/${metrics.gestures}`;
        case 'tap':
          return `animation seen ${metrics.animationSeen}/${metrics.expected}`;
        case 'move':
          return `onPress ${metrics.onPress}`;
        case 'nested':
        case 'disabled':
          return `outer onPress ${metrics.outerPress}, inner onPress ${metrics.innerPress}`;
        default:
          return `${metrics.pressedLooks}/${metrics.expected} pressed looks`;
      }
    };
    row(
      title,
      verdict(js?.pass),
      verdict(native?.pass),
      `${key(js)} / ${key(native)}`,
    );
  }
  const passed = (impl: 'js' | 'native') =>
    BEHAVIORS.filter(([scenario]) => find(scenario, impl)?.pass === true)
      .length;
  lines.push(
    '',
    `Parity: js ${passed('js')}/${BEHAVIORS.length}, native ${passed('native')}/${BEHAVIORS.length} (behavior 8 needs both platforms).`,
    '',
  );

  lines.push('### Responsiveness', '');
  row('Metric', 'js', 'native', 'Target', 'native');
  row('---', '---', '---', '---', '---');
  for (const scenario of ['delayOutside', 'delayInScroll']) {
    const js = find(scenario, 'js');
    const native = find(scenario, 'native');
    const expected = EXPECTED_DELAY[scenario];
    const nativeMedian = median(native?.metrics.delay);
    const pass =
      nativeMedian === undefined
        ? undefined
        : Math.abs(nativeMedian - expected.native[platform]) <= DELAY_TOLERANCE;
    row(
      `Finger down to press-in, ${scenario === 'delayOutside' ? 'outside a scroll view' : 'in a scroll view'} (ms)`,
      spread(js?.metrics.delay),
      spread(native?.metrics.delay),
      `native ${expected.native[platform]} ± ${DELAY_TOLERANCE}; js expected ${expected.js[platform]}`,
      verdict(pass),
    );
  }
  {
    const js = find('tap', 'js');
    const native = find('tap', 'native');
    const ok = (result: Result | undefined) => {
      const value = median(result?.metrics.fingerUpToOnPress);
      return value === undefined
        ? undefined
        : Math.abs(value - EXPECTED_UP_TO_PRESS) <= UP_TO_PRESS_TOLERANCE;
    };
    row(
      'Finger up to onPress, short tap (ms)',
      `${spread(js?.metrics.fingerUpToOnPress)} ${verdict(ok(js))}`,
      spread(native?.metrics.fingerUpToOnPress),
      `${EXPECTED_UP_TO_PRESS} ± ${UP_TO_PRESS_TOLERANCE}, both`,
      verdict(ok(native)),
    );
  }
  lines.push('');

  lines.push('### JavaScript work', '');
  row('Metric', 'js', 'native', 'Threshold', 'native');
  row('---', '---', '---', '---', '---');
  {
    const js = find('calls', 'js')?.metrics;
    const native = find('calls', 'native')?.metrics;
    for (const kind of ['tap', 'hold1s']) {
      const of = (metrics: Record<string, unknown> | undefined) => {
        const value = metrics?.[kind] as
          | { total: Distribution; events: Distribution; timers: Distribution }
          | undefined;
        return value === undefined
          ? '-'
          : `${value.total.median} (events ${value.events.median}, timers ${value.timers.median})`;
      };
      row(
        `Native to JS calls per press, ${kind === 'tap' ? 'short tap' : '1 s hold'} (median)`,
        of(js),
        of(native),
        'none',
        '-',
      );
    }
  }
  {
    const js = find('mount', 'js')?.metrics;
    const native = find('mount', 'native');
    row(
      'Hybrid objects per Pressable (plus its View)',
      String(median(js?.hybridObjectsPerPressable) ?? '-'),
      String(median(native?.metrics.hybridObjectsPerPressable) ?? '-'),
      'none',
      '-',
    );
    row(
      'Mount 500 Pressables, to next frame (ms)',
      spread(js?.frame),
      spread(native?.metrics.frame),
      'native ≤ 1.05 × js',
      `${verdict(native?.pass)} (ratio ${native?.metrics.nativeOverJs ?? '-'})`,
    );
    row(
      'Mount 500 Pressables, to commit (ms)',
      spread(js?.commit),
      spread(native?.metrics.commit),
      'info',
      '-',
    );
  }
  {
    const js = find('fps', 'js');
    const native = find('fps', 'native');
    const jsFps = js?.metrics.fps as number | undefined;
    const nativeFps = native?.metrics.fps as number | undefined;
    const pass =
      jsFps === undefined || nativeFps === undefined
        ? undefined
        : nativeFps >= 0.95 * jsFps;
    row(
      'Scroll 200 Pressables: JS frame rate (fps)',
      `${jsFps ?? '-'} (frames ${js?.metrics.frames ?? '-'}, >25 ms ${js?.metrics.over25ms ?? '-'})`,
      `${nativeFps ?? '-'} (frames ${native?.metrics.frames ?? '-'}, >25 ms ${native?.metrics.over25ms ?? '-'})`,
      'native ≥ 0.95 × js',
      verdict(pass),
    );
    const gfx = (result: Result | undefined) => {
      const info = result?.android?.gfxinfo;
      return info === undefined
        ? '-'
        : `janky ${info.jankyPercent}% of ${info.totalFrames}, p50 ${info.p50} ms, p90 ${info.p90} ms, p99 ${info.p99} ms`;
    };
    if (js?.android !== undefined || native?.android !== undefined) {
      const jsJank = js?.android?.gfxinfo?.jankyPercent;
      const nativeJank = native?.android?.gfxinfo?.jankyPercent;
      row(
        'Scroll 200 Pressables: Android gfxinfo',
        gfx(js),
        gfx(native),
        'native janky % ≤ 1.05 × js',
        verdict(
          jsJank == null || nativeJank == null
            ? undefined
            : nativeJank <= 1.05 * jsJank,
        ),
      );
    }
  }
  lines.push('');
  return lines.join('\n');
}

const loaded = files.map(
  (file) => JSON.parse(readFileSync(file, 'utf8')) as ResultFile,
);
for (const file of loaded) console.log(report(file));

if (loaded.length === 2) {
  const [a, b] = loaded;
  console.log('## Behavior 8: same result on both platforms', '');
  console.log(`| Behavior | impl | ${a.platform} | ${b.platform} | Same |`);
  console.log('| --- | --- | --- | --- | --- |');
  for (const [scenario, title] of BEHAVIORS)
    for (const impl of ['js', 'native'] as const) {
      const pa = a.results.find(
        (r) => r.scenario === scenario && r.impl === impl,
      )?.pass;
      const pb = b.results.find(
        (r) => r.scenario === scenario && r.impl === impl,
      )?.pass;
      console.log(
        `| ${title} | ${impl} | ${verdict(pa)} | ${verdict(pb)} | ${pa === undefined || pb === undefined ? 'not measured' : pa === pb ? 'yes' : 'NO'} |`,
      );
    }
}
