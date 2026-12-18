import { Platform } from 'nitro-ui-core';

/** The platform, as written in every message. */
export const platform: string = Platform.OS;

/**
 * Longest line, in bytes, `BENCH ` included. The iOS log can cut long messages, so a longer
 * message is split in parts.
 */
const LINE_LIMIT = 880;

/** Changes at each app launch, so a runner never joins the parts of two launches. */
const launch = Math.floor(Math.random() * 1e9).toString(36);
let lastId = 0;

/** Bytes of a string in UTF-8. */
function bytes(text: string): number {
  let length = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    length += code < 0x80 ? 1 : code < 0x800 ? 2 : 3;
  }
  return length;
}

function print(json: string) {
  console.log(`BENCH ${json}`);
}

/**
 * Prints a message for the runners: one line `BENCH <json>`. A message longer than `LINE_LIMIT`
 * is printed as lines `BENCH {"type":"part","id","part","parts","of","scenario","impl","data"}`:
 * the `data` of the `parts` lines of one `id`, joined in the order of `part`, are the JSON of the
 * message.
 */
export function emit(message: { type: string } & Record<string, unknown>) {
  const json = JSON.stringify(message);
  if (bytes(json) + 6 <= LINE_LIMIT) {
    print(json);
    return;
  }
  lastId += 1;
  const head = {
    type: 'part',
    id: `${launch}-${lastId}`,
    of: message.type,
    scenario: message.scenario ?? null,
    impl: message.impl ?? null,
  };
  // Cuts the JSON in slices whose line, once escaped, fits the limit.
  const slices: string[] = [];
  let start = 0;
  while (start < json.length) {
    let size = Math.min(500, json.length - start);
    const line = (count: number) =>
      JSON.stringify({
        ...head,
        part: 999,
        parts: 999,
        data: json.slice(start, start + count),
      });
    while (size > 1 && bytes(line(size)) + 6 > LINE_LIMIT)
      size = Math.floor(size * 0.8);
    slices.push(json.slice(start, start + size));
    start += size;
  }
  slices.forEach((data, part) =>
    print(JSON.stringify({ ...head, part, parts: slices.length, data })),
  );
}

/**
 * Prints one line of about 4000 bytes, `{"type":"probe","length","data"}`, where `length` is the
 * bytes of the whole line, `BENCH ` included. A runner compares it with what it read, to learn
 * where its log cuts a line.
 */
export function emitProbe() {
  const total = 4000;
  const empty = JSON.stringify({ type: 'probe', length: total, data: '' });
  const data = 'x'.repeat(total - 6 - empty.length);
  print(JSON.stringify({ type: 'probe', length: total, data }));
}

const timeOrigin = (performance as { timeOrigin?: number }).timeOrigin;

/**
 * Prints one press callback at the moment it runs, on a short line:
 * `{"type":"cb","cb","target","t","wall"}`. `t` is `performance.now()`, in ms (monotonic: Android
 * `CLOCK_BOOTTIME`, iOS `CLOCK_MONOTONIC_RAW`, from the start of the JavaScript runtime). `wall`
 * is `performance.timeOrigin + t`, in ms since the Unix epoch.
 */
export function emitCallback(
  cb: string,
  t: number,
  extra?: { target?: string; cancelled?: boolean; state?: string },
) {
  print(
    JSON.stringify({
      type: 'cb',
      cb,
      ...extra,
      t: Math.round(t * 1000) / 1000,
      wall:
        timeOrigin === undefined
          ? null
          : Math.round((timeOrigin + t) * 1000) / 1000,
    }),
  );
}

/** Rounds a time or a ratio for the output. */
export function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** Median, spread and extremes of samples. */
export function stats(samples: readonly number[]) {
  if (samples.length === 0) return { n: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (q: number) => {
    const index = (sorted.length - 1) * q;
    const low = Math.floor(index);
    const high = Math.ceil(index);
    return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
  };
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
  const variance =
    sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / sorted.length;
  return {
    n: sorted.length,
    median: round(at(0.5)),
    p10: round(at(0.1)),
    p90: round(at(0.9)),
    min: round(sorted[0]),
    max: round(sorted[sorted.length - 1]),
    mean: round(mean),
    stdev: round(Math.sqrt(variance)),
  };
}
