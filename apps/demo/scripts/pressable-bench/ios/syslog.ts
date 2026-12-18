/**
 * Reads the simulator's system log, live, with `lim ios syslog`.
 *
 * It gives two things, both stamped by the simulator's clock to the microsecond:
 *
 * - The app's `console.log` lines. NitroUI sends `console.log` to `os_log` (subsystem: the bundle
 *   identifier, category `JavaScript`, level info), in Release builds too, and the stream shows
 *   info and debug levels. A `BENCH {...}` line comes out as
 *   `2026-12-18 11:45:08.879743 I NitroUI[6534:0x1249ec8] (com.example.demo) [JavaScript] BENCH {...}`.
 * - The finger: backboardd logs `[TouchEvents] [...] contact 1 presence: touching` when an
 *   injected touch goes down and `presence: none` when it lifts. Their times are the device-side
 *   truth of when the finger went down and up, on the same clock as the app's lines.
 *
 * The times are the simulator host's local wall clock, kept as milliseconds since an arbitrary
 * origin: only differences between them mean something.
 */
import { REPO_ROOT } from './lim';

export interface LogLine {
  /** Milliseconds, simulator clock. Compare with other `time` values only. */
  time: number;
  level: string;
  process: string;
  pid: number;
  subsystem: string;
  category: string;
  message: string;
}

export interface BenchLine {
  time: number;
  data: any;
  raw: string;
}

export interface TouchEdge {
  time: number;
  down: boolean;
}

const LINE =
  /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d\.\d+) (\w) (.+?)\[(\d+):0x[0-9a-f]+\] \((.*?)\) \[(.*?)\] (.*)$/;
const CONTACT = /^\[[0-9A-F]+\] contact \d+ presence: (touching|none)$/;

export function parseLine(text: string): LogLine | undefined {
  const m = LINE.exec(text);
  if (!m) return undefined;
  const [
    ,
    y,
    mo,
    d,
    h,
    mi,
    s,
    level,
    process,
    pid,
    subsystem,
    category,
    message,
  ] = m;
  const time = Date.UTC(+y, +mo - 1, +d, +h, +mi) + parseFloat(s) * 1000;
  return { time, level, process, pid: +pid, subsystem, category, message };
}

export class Syslog {
  readonly lines: LogLine[] = [];
  readonly bench: BenchLine[] = [];
  readonly touches: TouchEdge[] = [];
  /** `BENCH ` lines whose JSON did not parse, for example because os_log cut them. */
  readonly broken: string[] = [];
  private proc?: ReturnType<typeof Bun.spawn>;
  private waiters: Array<() => void> = [];
  private latest = 0;
  /** Called with every line of the app that holds `BENCH {`, and its time: feed it to `BenchParser`. */
  onBench?: (message: string, time: number) => void;

  constructor(
    /** Process name of the app in the log: its executable, `NitroUI` for the demo. */
    private readonly appProcess = 'NitroUI',
    /** Keep every parsed line in `lines` (memory grows with time). */
    private readonly keepAll = false,
  ) {}

  /** Starts the stream and resolves once the first line arrived (2 to 4 s). */
  async start(): Promise<void> {
    const id = process.env.LIM_IOS_ID;
    // In its own process group, so that `stop` ends npx and the lim process it starts.
    this.proc = Bun.spawn(
      [
        'setsid',
        'npx',
        '-y',
        'lim',
        'ios',
        'syslog',
        ...(id ? ['--id', id] : []),
      ],
      {
        cwd: REPO_ROOT,
        stdout: 'pipe',
        stderr: 'ignore',
      },
    );
    const reader = (this.proc.stdout as ReadableStream<Uint8Array>).getReader();
    let first: () => void;
    const started = new Promise<void>((done) => (first = done));
    (async () => {
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf('\n')) >= 0) {
          this.onLine(buffer.slice(0, nl));
          buffer = buffer.slice(nl + 1);
          first();
        }
      }
    })();
    await Promise.race([
      started,
      new Promise((_, fail) =>
        setTimeout(
          () => fail(new Error('lim ios syslog sent nothing in 20 s')),
          20000,
        ),
      ),
    ]);
  }

  stop(): void {
    if (!this.proc) return;
    try {
      process.kill(-this.proc.pid, 'SIGTERM');
    } catch {
      this.proc.kill();
    }
  }

  private onLine(text: string): void {
    const line = parseLine(text);
    if (!line) return;
    this.latest = line.time;
    if (this.keepAll) this.lines.push(line);
    if (line.process === 'backboardd' && line.category === 'TouchEvents') {
      const m = CONTACT.exec(line.message);
      if (m) this.touches.push({ time: line.time, down: m[1] === 'touching' });
    } else if (
      line.process === this.appProcess &&
      line.message.startsWith('BENCH ')
    ) {
      this.onBench?.(line.message, line.time);
      const raw = line.message.slice(6);
      try {
        this.bench.push({ time: line.time, data: JSON.parse(raw), raw });
      } catch {
        this.broken.push(raw);
      }
    }
    for (const wake of this.waiters.splice(0)) wake();
  }

  /** Waits for a `BENCH` line that matches, among those after index `from`. */
  async waitForBench(
    match: (data: any) => boolean,
    timeoutMs = 30000,
    from = 0,
  ): Promise<BenchLine> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const found = this.bench.slice(from).find((line) => match(line.data));
      if (found) return found;
      const left = deadline - Date.now();
      if (left <= 0)
        throw new Error(`no matching BENCH line in ${timeoutMs} ms`);
      await new Promise<void>((wake) => {
        this.waiters.push(wake);
        setTimeout(wake, Math.min(left, 500));
      });
    }
  }

  /** The finger-down and finger-up pairs whose down time is in [from, to]. */
  presses(
    from = -Infinity,
    to = Infinity,
  ): Array<{ down: number; up?: number }> {
    const out: Array<{ down: number; up?: number }> = [];
    let open: { down: number; up?: number } | undefined;
    for (const edge of this.touches) {
      if (edge.down) {
        open = { down: edge.time };
        if (edge.time >= from && edge.time <= to) out.push(open);
      } else if (open) {
        open.up = edge.time;
        open = undefined;
      }
    }
    return out;
  }

  /** Time of the last line seen, simulator clock: a mark to take before a gesture. */
  now(): number {
    return this.latest;
  }
}
