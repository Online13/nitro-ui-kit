import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer';
import { Pressable as NativeKitPressable } from '../lib/ui/pressable';
import { Text } from '../lib/ui/text';
import { motion, radius, spacing, useTheme } from '../lib/theme/theme';
import { Pressable as JsKitPressable } from './js-pressable';
import { count, observeDetectors, wrapTimers } from './instrument';
import { round, stats } from './log';
import type { BenchEvent, Impl, Session } from './session';
import { Marker, Target } from './Target';

/**
 * One gesture of the input of a scenario, repeated `count` times, `gapMs` apart (from the end of
 * one to the start of the next; 0: as fast as the runner can). Every gesture starts at the center
 * of `target`. Distances are in points, durations in milliseconds.
 *
 * - `tap`: down and up at once.
 * - `hold`: down, stay `ms`, up.
 * - `swipe`: down, move by (`dx`, `dy`) in `ms`, up.
 * - `holdSwipe`: down, stay `holdMs` without moving, move by (`dx`, `dy`) in `ms`, up.
 *
 * `alternate`: every second repetition moves the opposite way.
 */
export type Gesture =
  | { gesture: 'tap'; target: string; count: number; gapMs: number }
  | {
      gesture: 'hold';
      target: string;
      ms: number;
      count: number;
      gapMs: number;
    }
  | {
      gesture: 'swipe';
      target: string;
      dx: number;
      dy: number;
      ms: number;
      count: number;
      gapMs: number;
      alternate?: boolean;
    }
  | {
      gesture: 'holdSwipe';
      target: string;
      holdMs: number;
      dx: number;
      dy: number;
      ms: number;
      count: number;
      gapMs: number;
      alternate?: boolean;
    };

/** What a scenario found for one implementation. */
export interface Outcome {
  /** The check passed (`true`), failed (`false`), or is judged by the report (`null`). */
  pass: boolean | null;
  metrics: Record<string, unknown>;
  samples?: unknown[];
}

export interface FixtureProps {
  impl: Impl;
  session: Session;
  /** Auto scenarios: the outcome of each implementation, when the scenario has run. */
  complete: (outcomes: { impl: Impl; outcome: Outcome }[]) => void;
}

export interface Scenario {
  id: string;
  /** What it checks: a behavior (1 to 9) or a metric. */
  checks: string;
  /** Runs by itself, for both implementations, and needs no touch. */
  auto?: boolean;
  input: Gesture[];
  /** Wait after the runner taps Next, before the outcome, so that the last press ends. */
  settleMs?: number;
  Fixture: ComponentType<FixtureProps>;
  finish?: (session: Session, impl: Impl) => Outcome;
}

const PRESS_MS = motion.press * 1000;
/** Scale and opacity at rest, within these. */
const SCALE_TOLERANCE = 0.01;
const OPACITY_TOLERANCE = 0.02;

function repetitions(input: Gesture[], target?: string) {
  return input
    .filter((gesture) => target === undefined || gesture.target === target)
    .reduce((sum, gesture) => sum + gesture.count, 0);
}

function atRest(session: Session, name: string) {
  const scale = session.scale(name);
  const opacity = session.opacity(name);
  return {
    pressed: session.pressed.get(name) === true,
    scale: scale === undefined ? null : round(scale, 4),
    opacity: opacity === undefined ? null : round(opacity, 4),
    atRest:
      session.pressed.get(name) !== true &&
      scale !== undefined &&
      Math.abs(scale - 1) <= SCALE_TOLERANCE &&
      opacity !== undefined &&
      Math.abs(opacity - 1) <= OPACITY_TOLERANCE,
  };
}

function relative(session: Session, t: number | undefined) {
  return t === undefined ? null : round(t - session.origin, 1);
}

/** The box style of a target. */
function useBox() {
  const theme = useTheme();
  return {
    background: theme.muted,
    borderColor: theme.border,
    cornerRadius: radius.sm,
  } as const;
}

function Label({ children }: { children: string }) {
  return <Text variant="caption">{children}</Text>;
}

/** The area of a fixture: padded, centered. */
function Area({ children }: { children: ReactNode }) {
  return (
    <View
      layout={{
        flex: 1,
        padding: spacing.screen,
        gap: spacing.lg,
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

/** One box target in the middle of the area. */
function SingleTarget({
  impl,
  session,
  name,
  pressOpacity,
  track = true,
}: FixtureProps & { name: string; pressOpacity?: number; track?: boolean }) {
  const box = useBox();
  useLayoutEffect(() => {
    if (track) session.track(name);
  }, [session, name, track]);
  return (
    <Area>
      <Target
        name={name}
        impl={impl}
        session={session}
        pressOpacity={pressOpacity}
        layout={{
          alignSelf: 'stretch',
          height: 140,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        style={box}
      >
        <Label>{`${name} (${impl})`}</Label>
      </Target>
    </Area>
  );
}

/** A scroll view of `rows` targets, edge to edge: any point of `list` is on a target. */
function TargetList({ impl, session, rows }: FixtureProps & { rows: number }) {
  const box = useBox();
  return (
    <Marker name="list" session={session} layout={{ flex: 1 }}>
      <ScrollView
        layout={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        onScroll={(event) => session.scroll('list', event.contentOffset.y)}
      >
        <ScrollViewContent>
          {Array.from({ length: rows }, (_, index) => (
            <Target
              key={index}
              name={`row${index}`}
              impl={impl}
              session={session}
              layout={{
                height: 64,
                paddingHorizontal: spacing.screen,
                justifyContent: 'center',
              }}
              style={{ ...box, cornerRadius: 0 }}
            >
              <Label>{`Row ${index} (${impl})`}</Label>
            </Target>
          ))}
        </ScrollViewContent>
      </ScrollView>
    </Marker>
  );
}

/** Pairs each `in` of `target` with the `out` that follows it. */
function pressSpans(session: Session, target: string) {
  const spans: { tIn: number; tOut?: number }[] = [];
  for (const event of session.events) {
    if (event.target !== target) continue;
    if (event.kind === 'in') spans.push({ tIn: event.t });
    else if (event.kind === 'out') {
      const open = spans[spans.length - 1];
      if (open !== undefined && open.tOut === undefined) open.tOut = event.t;
    }
  }
  return spans;
}

// 1. Visual effect.

const lookInput: Gesture[] = [
  { gesture: 'hold', target: 't', ms: 600, count: 10, gapMs: 1000 },
];

const look: Scenario = {
  id: 'look',
  checks: 'behavior 1: scales and dims on press-in, comes back',
  input: lookInput,
  Fixture: (props) => (
    <SingleTarget {...props} name="t" pressOpacity={motion.pressOpacity} />
  ),
  finish(session) {
    const looks = session.looks.filter((item) => item.target === 't');
    const rest = atRest(session, 't');
    const samples = looks.map((item) => ({
      tIn: relative(session, item.tIn),
      tOut: relative(session, item.tOut),
      minScale: round(item.minScale, 4),
      minOpacity: round(item.minOpacity, 4),
      frames: item.frames,
      pressedLook:
        item.minScale <= motion.pressScale + SCALE_TOLERANCE &&
        item.minOpacity <= motion.pressOpacity + OPACITY_TOLERANCE,
    }));
    const expected = repetitions(lookInput);
    return {
      pass:
        looks.length === expected &&
        samples.every((sample) => sample.pressedLook) &&
        rest.atRest,
      metrics: {
        presses: looks.length,
        expected,
        pressedLooks: samples.filter((sample) => sample.pressedLook).length,
        pressScale: motion.pressScale,
        pressOpacity: motion.pressOpacity,
        end: rest,
      },
      samples,
    };
  },
};

// 2. The animation is always seen, and finger up to onPress.

const tapInput: Gesture[] = [
  { gesture: 'tap', target: 't', count: 20, gapMs: 1000 },
];

/** The marks that say the finger lifted, as JavaScript first learns it. */
function isFingerUp(kind: string, impl: Impl) {
  return impl === 'native'
    ? kind === 'detector:onPressOut:false'
    : kind === 'recognizer:onLongPress:Ended' || kind === 'recognizer:onTap';
}

const tap: Scenario = {
  id: 'tap',
  checks:
    'behavior 2: the whole animation plays before onPress on a fast tap; metric: finger up to onPress',
  input: tapInput,
  Fixture: (props) => <SingleTarget {...props} name="t" />,
  finish(session, impl) {
    const looks = session.looks.filter((item) => item.target === 't');
    const ups = session.events.filter((event) => isFingerUp(event.kind, impl));
    const samples = looks.map((item) => {
      const end = item.tPress ?? item.tIn + 1000;
      const up = ups.find(
        (event) => event.t >= item.tIn - 50 && event.t <= end,
      )?.t;
      const inToPress =
        item.tPress === undefined ? undefined : item.tPress - item.tIn;
      const upToPress =
        item.tPress === undefined || up === undefined
          ? undefined
          : item.tPress - up;
      const ok =
        inToPress !== undefined &&
        inToPress >= 2 * PRESS_MS - 20 &&
        item.minScale <= motion.pressScale + SCALE_TOLERANCE &&
        item.scaleAtPress !== undefined &&
        Math.abs(item.scaleAtPress - 1) <= SCALE_TOLERANCE;
      return {
        tIn: relative(session, item.tIn),
        tUp: relative(session, up),
        tPress: relative(session, item.tPress),
        inToPress: inToPress === undefined ? null : round(inToPress, 1),
        upToPress: upToPress === undefined ? null : round(upToPress, 1),
        minScale: round(item.minScale, 4),
        scaleAtPress:
          item.scaleAtPress === undefined ? null : round(item.scaleAtPress, 4),
        ok,
      };
    });
    const expected = repetitions(tapInput);
    const upToPress = samples.flatMap((sample) =>
      sample.upToPress === null ? [] : [sample.upToPress],
    );
    return {
      pass:
        looks.length === expected &&
        session.count('press', 't') === expected &&
        samples.every((sample) => sample.ok),
      metrics: {
        presses: looks.length,
        onPress: session.count('press', 't'),
        expected,
        animationSeen: samples.filter((sample) => sample.ok).length,
        fingerUpToOnPress: stats(upToPress),
        pressInToOnPress: stats(
          samples.flatMap((sample) =>
            sample.inToPress === null ? [] : [sample.inToPress],
          ),
        ),
        expectedFingerUpToOnPress: 2 * PRESS_MS,
      },
      samples,
    };
  },
};

// 3. A finger that moves cancels.

const moveInput: Gesture[] = [
  {
    gesture: 'swipe',
    target: 't',
    dx: 0,
    dy: 40,
    ms: 300,
    count: 10,
    gapMs: 1200,
  },
];

const move: Scenario = {
  id: 'move',
  checks: 'behavior 3: a finger that moves cancels: no onPress, look released',
  input: moveInput,
  Fixture: (props) => (
    <SingleTarget {...props} name="t" pressOpacity={motion.pressOpacity} />
  ),
  finish(session) {
    const spans = pressSpans(session, 't');
    const rest = atRest(session, 't');
    const onPress = session.count('press', 't');
    return {
      pass:
        onPress === 0 &&
        spans.every((span) => span.tOut !== undefined) &&
        rest.atRest,
      metrics: {
        gestures: repetitions(moveInput),
        pressIns: spans.length,
        released: spans.filter((span) => span.tOut !== undefined).length,
        onPress,
        end: rest,
      },
    };
  },
};

// 4. Scrolling without a flash.

const flashInput: Gesture[] = [
  {
    gesture: 'swipe',
    target: 'list',
    dx: 0,
    dy: -200,
    ms: 200,
    count: 20,
    gapMs: 1500,
    alternate: true,
  },
];

function scrollRange(events: readonly BenchEvent[]) {
  const offsets = events.flatMap((event) =>
    event.kind === 'scroll' && event.offset !== undefined ? [event.offset] : [],
  );
  return offsets.length === 0
    ? null
    : { min: round(Math.min(...offsets)), max: round(Math.max(...offsets)) };
}

const flash: Scenario = {
  id: 'flash',
  checks:
    'behavior 4a: no pressed look on the rows a scroll starts on (metric: flashes)',
  input: flashInput,
  Fixture: (props) => <TargetList {...props} rows={40} />,
  finish(session) {
    const flashes = session.events.filter((event) => event.kind === 'in');
    const onPress = session.count('press');
    const scrolls = session.count('scroll');
    return {
      pass: flashes.length === 0 && onPress === 0 && scrolls > 0,
      metrics: {
        swipes: repetitions(flashInput),
        flashes: flashes.length,
        onPress,
        scrollEvents: scrolls,
        offsets: scrollRange(session.events),
      },
      samples: flashes.map((event) => ({
        t: relative(session, event.t),
        row: event.target,
      })),
    };
  },
};

const holdScrollInput: Gesture[] = [
  {
    gesture: 'holdSwipe',
    target: 'list',
    holdMs: 600,
    dx: 0,
    dy: -200,
    ms: 400,
    count: 5,
    gapMs: 1500,
    alternate: true,
  },
];

const holdScroll: Scenario = {
  id: 'holdScroll',
  checks:
    'behavior 4b: after a held press, the list still scrolls, and the press is cancelled',
  input: holdScrollInput,
  Fixture: (props) => <TargetList {...props} rows={40} />,
  finish(session) {
    const events = session.events;
    const ins = events.filter((event) => event.kind === 'in');
    let offset = 0;
    const samples = ins.map((pressIn, index) => {
      const next = ins[index + 1]?.t ?? Number.POSITIVE_INFINITY;
      for (const event of events)
        if (
          event.kind === 'scroll' &&
          event.t <= pressIn.t &&
          event.offset !== undefined
        )
          offset = event.offset;
      let moved = 0;
      let released = false;
      let pressed = false;
      for (const event of events) {
        if (event.t <= pressIn.t || event.t >= next) continue;
        if (event.kind === 'scroll' && event.offset !== undefined)
          moved = Math.max(moved, Math.abs(event.offset - offset));
        if (event.kind === 'out' && event.target === pressIn.target)
          released = true;
        if (event.kind === 'press') pressed = true;
      }
      return {
        tIn: relative(session, pressIn.t),
        row: pressIn.target,
        scrolledAfter: round(moved),
        released,
        onPress: pressed,
        ok: moved > 20 && released && !pressed,
      };
    });
    const expected = repetitions(holdScrollInput);
    return {
      pass:
        ins.length === expected &&
        samples.every((sample) => sample.ok) &&
        session.count('press') === 0,
      metrics: {
        gestures: expected,
        pressIns: ins.length,
        scrolledAfterHold: samples.filter((sample) => sample.scrolledAfter > 20)
          .length,
        onPress: session.count('press'),
      },
      samples,
    };
  },
};

// 5. Nested pressables.

const nestedInput: Gesture[] = [
  { gesture: 'tap', target: 'inner', count: 10, gapMs: 1000 },
  { gesture: 'tap', target: 'outerOnly', count: 10, gapMs: 1000 },
];

function Nest({
  impl,
  session,
  innerDisabled,
}: FixtureProps & { innerDisabled: boolean }) {
  const box = useBox();
  const theme = useTheme();
  return (
    <Target
      name="outer"
      impl={impl}
      session={session}
      layout={{
        alignSelf: 'stretch',
        height: 200,
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.lg,
        gap: spacing.lg,
      }}
      style={box}
    >
      <Target
        name="inner"
        impl={impl}
        session={session}
        disabled={innerDisabled}
        layout={{
          width: 140,
          height: 100,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        style={{ background: theme.surface, cornerRadius: radius.sm }}
      >
        <Label>{innerDisabled ? 'inner, disabled' : 'inner'}</Label>
      </Target>
      <Marker
        name="outerOnly"
        session={session}
        layout={{ flex: 1, height: 100, justifyContent: 'center' }}
      >
        <Label>{`outer (${impl})`}</Label>
      </Marker>
    </Target>
  );
}

const nested: Scenario = {
  id: 'nested',
  checks: 'behavior 5: the inner pressable takes the press alone',
  input: nestedInput,
  Fixture: (props) => (
    <Area>
      <Nest {...props} innerDisabled={false} />
    </Area>
  ),
  finish(session) {
    const counts = {
      innerIn: session.count('in', 'inner'),
      innerPress: session.count('press', 'inner'),
      outerIn: session.count('in', 'outer'),
      outerPress: session.count('press', 'outer'),
    };
    const inner = repetitions(nestedInput, 'inner');
    const outer = repetitions(nestedInput, 'outerOnly');
    return {
      pass:
        counts.innerIn === inner &&
        counts.innerPress === inner &&
        counts.outerIn === outer &&
        counts.outerPress === outer,
      metrics: { ...counts, tapsOnInner: inner, tapsOnOuter: outer },
    };
  },
};

// 6. Disabled.

const disabledInput: Gesture[] = [
  { gesture: 'tap', target: 'inner', count: 10, gapMs: 1000 },
  { gesture: 'tap', target: 'alone', count: 5, gapMs: 1000 },
];

const disabled: Scenario = {
  id: 'disabled',
  checks:
    'behavior 6: a disabled pressable ignores presses, and the one around it takes them',
  input: disabledInput,
  Fixture: (props) => {
    const box = useBox();
    return (
      <Area>
        <Nest {...props} innerDisabled />
        <Target
          name="alone"
          impl={props.impl}
          session={props.session}
          disabled
          layout={{
            alignSelf: 'stretch',
            height: 100,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          style={box}
        >
          <Label>alone, disabled</Label>
        </Target>
      </Area>
    );
  },
  finish(session) {
    const counts = {
      innerIn: session.count('in', 'inner'),
      innerPress: session.count('press', 'inner'),
      outerIn: session.count('in', 'outer'),
      outerPress: session.count('press', 'outer'),
      aloneIn: session.count('in', 'alone'),
      alonePress: session.count('press', 'alone'),
    };
    const inner = repetitions(disabledInput, 'inner');
    return {
      pass:
        counts.innerIn === 0 &&
        counts.innerPress === 0 &&
        counts.aloneIn === 0 &&
        counts.alonePress === 0 &&
        counts.outerIn === inner &&
        counts.outerPress === inner,
      metrics: {
        ...counts,
        tapsOnInner: inner,
        tapsOnAlone: repetitions(disabledInput, 'alone'),
      },
    };
  },
};

// 7. Fast repeated presses.

const RAPID_TARGETS = ['r0', 'r1', 'r2', 'r3'];

const rapidInput: Gesture[] = RAPID_TARGETS.map((target): Gesture => ({
  gesture: 'tap',
  target,
  count: 25,
  gapMs: 0,
}));

const rapid: Scenario = {
  id: 'rapid',
  checks:
    'behavior 7: fast repeated presses leave no element pressed or dimmed (metric: stuck)',
  input: rapidInput,
  settleMs: 1500,
  Fixture: ({ impl, session }) => {
    const box = useBox();
    return (
      <Area>
        <View
          layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg }}
        >
          {RAPID_TARGETS.map((name) => (
            <Target
              key={name}
              name={name}
              impl={impl}
              session={session}
              pressOpacity={motion.pressOpacity}
              layout={{
                width: 150,
                height: 120,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              style={box}
            >
              <Label>{`${name} (${impl})`}</Label>
            </Target>
          ))}
        </View>
      </Area>
    );
  },
  finish(session) {
    const targets = RAPID_TARGETS.map((name) => {
      const ins = session.events.filter(
        (event) => event.kind === 'in' && event.target === name,
      );
      const intervals = ins
        .slice(1)
        .map((event, index) => event.t - ins[index].t);
      return {
        target: name,
        taps: repetitions(rapidInput, name),
        pressIns: ins.length,
        onPress: session.count('press', name),
        tapInterval: stats(intervals),
        ...atRest(session, name),
      };
    });
    const stuck = targets.filter((target) => !target.atRest).length;
    return {
      pass: stuck === 0,
      metrics: {
        stuck,
        elements: targets.length,
        taps: repetitions(rapidInput),
        pressIns: targets.reduce((sum, target) => sum + target.pressIns, 0),
        onPress: targets.reduce((sum, target) => sum + target.onPress, 0),
      },
      samples: targets,
    };
  },
};

// 9. Cleanup.

const unmountInput: Gesture[] = [
  { gesture: 'tap', target: 'u', count: 10, gapMs: 1500 },
  { gesture: 'hold', target: 'u', ms: 800, count: 10, gapMs: 1500 },
];

/** Removes the target this long after its press-in, and puts a new one back after `REMOUNT_MS`. */
const UNMOUNT_MS = 100;
const REMOUNT_MS = 1100;

/** Calls `onUnmount` when it is removed. */
function Lifecycle({ onUnmount }: { onUnmount: () => void }) {
  const latest = useRef(onUnmount);
  useLayoutEffect(() => {
    latest.current = onUnmount;
  });
  useLayoutEffect(() => () => latest.current(), []);
  return null;
}

function UnmountFixture({ impl, session }: FixtureProps) {
  const box = useBox();
  const [instance, setInstance] = useState(0);
  const [mounted, setMounted] = useState(true);
  useEffect(
    () =>
      session.on((event) => {
        if (event.kind !== 'in' || event.target !== 'u') return;
        setTimeout(() => setMounted(false), UNMOUNT_MS);
        setTimeout(() => {
          setInstance((current) => current + 1);
          setMounted(true);
        }, REMOUNT_MS);
      }),
    [session],
  );
  const layout = {
    alignSelf: 'stretch',
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;
  return (
    <Area>
      {mounted ? (
        <Target
          key={instance}
          name="u"
          tag={instance}
          impl={impl}
          session={session}
          layout={layout}
          style={box}
        >
          <Lifecycle onUnmount={() => session.unmount('u', instance)} />
          <Label>{`u #${instance} (${impl})`}</Label>
        </Target>
      ) : (
        <View layout={layout} />
      )}
    </Area>
  );
}

const unmount: Scenario = {
  id: 'unmount',
  checks:
    'behavior 9: a pressable removed during a press calls no onPress afterwards (metric: late onPress)',
  input: unmountInput,
  settleMs: 1500,
  Fixture: UnmountFixture,
  finish(session) {
    const removed = new Map<number, number>();
    for (const event of session.events)
      if (event.kind === 'unmount' && event.tag !== undefined)
        removed.set(event.tag, event.t);
    const after = session.events.filter((event) => {
      const at = event.tag === undefined ? undefined : removed.get(event.tag);
      return at !== undefined && event.t > at && event.kind !== 'unmount';
    });
    const late = after.filter((event) => event.kind === 'press');
    const expected = repetitions(unmountInput);
    return {
      pass: removed.size === expected && late.length === 0,
      metrics: {
        tries: expected,
        removedDuringPress: removed.size,
        lateOnPress: late.length,
        eventsAfterRemoval: after.length,
      },
      samples: after.map((event) => ({
        t: relative(session, event.t),
        kind: event.kind,
        instance: event.tag,
      })),
    };
  },
};

// Responsiveness: finger down to press-in.

const HOLD_MS = 400;

const delayInput: Gesture[] = [
  { gesture: 'hold', target: 'd', ms: HOLD_MS, count: 20, gapMs: 1000 },
];

function delayOutcome(session: Session): Outcome {
  const spans = pressSpans(session, 'd');
  const samples = spans.map((span) => {
    const shown = span.tOut === undefined ? undefined : span.tOut - span.tIn;
    return {
      tIn: relative(session, span.tIn),
      tOut: relative(session, span.tOut),
      shown: shown === undefined ? null : round(shown, 1),
      delay: shown === undefined ? null : round(HOLD_MS - shown, 1),
    };
  });
  return {
    pass: null,
    metrics: {
      holds: repetitions(delayInput),
      holdMs: HOLD_MS,
      pressIns: spans.length,
      delay: stats(
        samples.flatMap((sample) =>
          sample.delay === null ? [] : [sample.delay],
        ),
      ),
    },
    samples,
  };
}

const delayOutside: Scenario = {
  id: 'delayOutside',
  checks:
    'metric: finger down to press-in, outside a scroll view (hold time minus the time the look was shown)',
  input: delayInput,
  Fixture: (props) => <SingleTarget {...props} name="d" track={false} />,
  finish: delayOutcome,
};

const delayInScroll: Scenario = {
  id: 'delayInScroll',
  checks:
    'metric: finger down to press-in, inside a scroll view that can scroll',
  input: delayInput,
  Fixture: ({ impl, session }) => {
    const box = useBox();
    return (
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{ padding: spacing.screen, gap: spacing.lg }}
        >
          <Target
            name="d"
            impl={impl}
            session={session}
            layout={{
              alignSelf: 'stretch',
              height: 140,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            style={box}
          >
            <Label>{`d (${impl}), in a scroll view`}</Label>
          </Target>
          {/* Makes the content taller than the screen, so the scroll view can scroll. */}
          <View layout={{ height: 3000 }} />
        </ScrollViewContent>
      </ScrollView>
    );
  },
  finish: delayOutcome,
};

// JavaScript work: native to JavaScript calls per press.

const callsInput: Gesture[] = [
  { gesture: 'tap', target: 'c', count: 10, gapMs: 1200 },
  { gesture: 'hold', target: 'c', ms: 1000, count: 10, gapMs: 1500 },
];

function CallsFixture(props: FixtureProps) {
  // Counts the timers only on this screen.
  useLayoutEffect(() => wrapTimers(), []);
  return <SingleTarget {...props} name="c" track={false} />;
}

function categoryOf(kind: string) {
  if (kind.startsWith('recognizer:')) return 'recognizer';
  if (kind.startsWith('detector:') && !kind.startsWith('detector:set:'))
    return 'detector';
  if (kind.startsWith('timer:timeout:')) return 'timeout';
  if (kind.startsWith('timer:interval:')) return 'interval';
  return undefined;
}

const calls: Scenario = {
  id: 'calls',
  checks:
    'metric: native to JavaScript calls per press (gesture or detector callbacks, and timer callbacks)',
  input: callsInput,
  settleMs: 1500,
  Fixture: CallsFixture,
  finish(session) {
    const spans = pressSpans(session, 'c');
    const samples = spans.map((span, index) => {
      const start = span.tIn - 50;
      const end = Math.min(
        (spans[index + 1]?.tIn ?? Number.POSITIVE_INFINITY) - 50,
        span.tIn + 2500,
      );
      const names: Record<string, number> = {};
      const totals = { recognizer: 0, detector: 0, timeout: 0, interval: 0 };
      for (const event of session.events) {
        if (event.t < start || event.t > end) continue;
        const category = categoryOf(event.kind);
        if (category === undefined) continue;
        totals[category] += 1;
        names[event.kind] = (names[event.kind] ?? 0) + 1;
      }
      const shown = span.tOut === undefined ? 0 : span.tOut - span.tIn;
      return {
        press: shown > 600 ? 'hold' : 'tap',
        shown: round(shown, 1),
        total:
          totals.recognizer +
          totals.detector +
          totals.timeout +
          totals.interval,
        ...totals,
        names,
      };
    });
    const summary = (kind: string) => {
      const of = samples.filter((sample) => sample.press === kind);
      return {
        presses: of.length,
        total: stats(of.map((sample) => sample.total)),
        events: stats(of.map((sample) => sample.recognizer + sample.detector)),
        timers: stats(of.map((sample) => sample.timeout + sample.interval)),
      };
    };
    return {
      pass: null,
      metrics: { tap: summary('tap'), hold1s: summary('hold') },
      samples,
    };
  },
};

// JavaScript work: frames while a list of pressables scrolls.

const fpsInput: Gesture[] = [
  {
    gesture: 'swipe',
    target: 'list',
    dx: 0,
    dy: -400,
    ms: 200,
    count: 12,
    gapMs: 600,
    alternate: true,
  },
];

/** A frame counts while the list moved less than this long ago, in ms. */
const SCROLLING_MS = 100;

function FpsFixture(props: FixtureProps) {
  const { session } = props;
  useEffect(() => {
    let lastScroll = Number.NEGATIVE_INFINITY;
    let previous: number | undefined;
    let running = true;
    const stop = session.on((event) => {
      if (event.kind === 'scroll') lastScroll = event.t;
    });
    const frame = () => {
      if (!running) return;
      const now = performance.now();
      if (now - lastScroll <= SCROLLING_MS) {
        if (previous !== undefined) count(`frame:${round(now - previous, 1)}`);
        previous = now;
      } else previous = undefined;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return () => {
      running = false;
      stop();
    };
  }, [session]);
  return <TargetList {...props} rows={200} />;
}

const fps: Scenario = {
  id: 'fps',
  checks:
    'metric: frame intervals while a list of 200 pressables scrolls (JavaScript requestAnimationFrame)',
  input: fpsInput,
  Fixture: FpsFixture,
  finish(session) {
    const intervals = session.events.flatMap((event) =>
      event.kind.startsWith('frame:') ? [Number(event.kind.slice(6))] : [],
    );
    const mean =
      intervals.length === 0
        ? 0
        : intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
    return {
      pass: null,
      metrics: {
        frames: intervals.length,
        fps: mean === 0 ? null : round(1000 / mean, 1),
        interval: stats(intervals),
        over25ms: intervals.filter((value) => value > 25).length,
        over50ms: intervals.filter((value) => value > 50).length,
        flashes: session.count('in'),
      },
      samples: intervals,
    };
  },
};

// JavaScript work: mount time of 500 pressables, and hybrid objects per pressable.

const MOUNT_COUNT = 500;
const MOUNT_PAIRS = 15;

function MountGrid({ impl, onCommit }: { impl: Impl; onCommit: () => void }) {
  const theme = useTheme();
  useLayoutEffect(onCommit, [onCommit]);
  const Pressable = impl === 'js' ? JsKitPressable : NativeKitPressable;
  return (
    <View
      layout={{
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.xxs,
        overflow: 'hidden',
      }}
    >
      {Array.from({ length: MOUNT_COUNT }, (_, index) => (
        <Pressable
          key={index}
          layout={{ width: 28, height: 28 }}
          style={{ background: theme.muted, cornerRadius: radius.xs }}
          onPress={() => {}}
        />
      ))}
    </View>
  );
}

interface MountRun {
  impl: Impl;
  run: number;
  t0: number;
}

function MountFixture({ session, complete }: FixtureProps) {
  const [current, setCurrent] = useState<MountRun | undefined>();
  const [commit, setCommit] = useState<{ onCommit: () => void }>();
  useEffect(() => {
    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => setTimeout(resolve, ms));
    const frame = () =>
      new Promise<number>((resolve) =>
        requestAnimationFrame(() => resolve(performance.now())),
      );
    const samples: Record<
      Impl,
      { commit: number; frame: number; hybrids: number }[]
    > = {
      js: [],
      native: [],
    };
    const runOnce = async (impl: Impl, run: number) => {
      const committed = new Promise<number>((resolve) => {
        setCommit({ onCommit: () => resolve(performance.now()) });
      });
      await wait(50);
      const before = session.events.length;
      const t0 = performance.now();
      setCurrent({ impl, run, t0 });
      const tCommit = await committed;
      const tFrame = await frame();
      const created = session.events
        .slice(before)
        .filter((event) => event.kind.startsWith('hybrid:')).length;
      samples[impl].push({
        commit: round(tCommit - t0, 1),
        frame: round(tFrame - t0, 1),
        hybrids: round(created / MOUNT_COUNT, 3),
      });
      setCurrent(undefined);
      await wait(400);
    };
    (async () => {
      // The wrappers of the observed detectors would weigh on the native mount.
      observeDetectors(false);
      await wait(500);
      for (let pair = 0; pair < MOUNT_PAIRS && !cancelled; pair += 1) {
        // ABBA order, so a slow drift of the device weighs on both.
        const order: Impl[] =
          pair % 2 === 0 ? ['js', 'native'] : ['native', 'js'];
        for (const impl of order) if (!cancelled) await runOnce(impl, pair);
      }
      observeDetectors(true);
      if (cancelled) return;
      const summary = (impl: Impl) => ({
        runs: samples[impl].length,
        pressables: MOUNT_COUNT,
        commit: stats(samples[impl].map((sample) => sample.commit)),
        frame: stats(samples[impl].map((sample) => sample.frame)),
        hybridObjectsPerPressable: stats(
          samples[impl].map((sample) => sample.hybrids),
        ),
      });
      const js = summary('js');
      const native = summary('native');
      const jsMedian = 'median' in js.frame ? js.frame.median : undefined;
      const nativeMedian =
        'median' in native.frame ? native.frame.median : undefined;
      const ratio =
        jsMedian === undefined || nativeMedian === undefined
          ? undefined
          : nativeMedian / jsMedian;
      complete([
        {
          impl: 'js',
          outcome: { pass: null, metrics: js, samples: samples.js },
        },
        {
          impl: 'native',
          outcome: {
            pass: ratio === undefined ? false : ratio <= 1.05,
            metrics: {
              ...native,
              nativeOverJs: ratio === undefined ? null : round(ratio, 3),
            },
            samples: samples.native,
          },
        },
      ]);
    })();
    return () => {
      cancelled = true;
      observeDetectors(true);
    };
  }, [session, complete]);
  return (
    <Area>
      <Label>
        {current === undefined
          ? 'Mount: waiting'
          : `Mount ${MOUNT_COUNT} (${current.impl}), run ${current.run + 1}/${MOUNT_PAIRS}`}
      </Label>
      {current !== undefined && commit !== undefined ? (
        <MountGrid
          key={`${current.impl}-${current.run}`}
          impl={current.impl}
          onCommit={commit.onCommit}
        />
      ) : null}
    </Area>
  );
}

const mount: Scenario = {
  id: 'mount',
  checks: `metric: time to mount ${MOUNT_COUNT} pressables, and hybrid objects per pressable`,
  auto: true,
  input: [],
  Fixture: MountFixture,
};

/** Every scenario, in the order the bench runs them. */
export const scenarios: readonly Scenario[] = [
  mount,
  look,
  tap,
  move,
  flash,
  holdScroll,
  nested,
  disabled,
  rapid,
  unmount,
  delayOutside,
  delayInScroll,
  calls,
  fps,
];
