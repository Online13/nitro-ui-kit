/**
 * Checks the primitives of this folder on the simulator and prints how precise they are.
 *
 *   LIM_IOS_ID=<instance> bun apps/demo/scripts/pressable-bench/ios/probe.ts [x] [y]
 *
 * It touches the point (x, y), default (200, 85): pick a point where a touch does nothing, the
 * title of a screen for example. It measures, from the simulator's own touch log:
 * how long holds of 20 to 1000 ms really last, and the period of 20 fast taps.
 */
import {
  holdActions,
  perform,
  sleep,
  waitAction,
  type Action,
  type Point,
} from './lim';
import { Syslog } from './syslog';

const at: Point = {
  x: Number(process.argv[2] ?? 200),
  y: Number(process.argv[3] ?? 85),
};
const log = new Syslog();
await log.start();
await sleep(1000);

const stats = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return `min ${sorted[0].toFixed(1)}  median ${median.toFixed(1)}  max ${sorted.at(-1)!.toFixed(1)}  (n=${values.length})`;
};

for (const target of [20, 50, 100, 150, 300, 1000]) {
  const mark = log.now();
  for (let i = 0; i < 3; i++) {
    await perform(holdActions(at, target));
    await sleep(300);
  }
  await sleep(1500);
  const held = log
    .presses(mark + 0.001)
    .filter((p) => p.up !== undefined)
    .map((p) => p.up! - p.down);
  console.log(
    `hold ${target} ms: lasted ${held.length ? stats(held) : 'no touch seen in the log'}`,
  );
}

{
  const mark = log.now();
  const actions: Action[] = [];
  for (let i = 0; i < 20; i++)
    actions.push(...holdActions(at, 30), waitAction(30));
  await perform(actions);
  await sleep(2000);
  const presses = log.presses(mark + 0.001);
  const periods = presses.slice(1).map((p, i) => p.down - presses[i].down);
  console.log(
    `20 taps of 30 ms every 60 ms: ${presses.length} seen, period ${periods.length ? stats(periods) : '-'}`,
  );
}

console.log(
  `BENCH lines seen: ${log.bench.length}, broken: ${log.broken.length}`,
);
log.stop();
process.exit(0);
