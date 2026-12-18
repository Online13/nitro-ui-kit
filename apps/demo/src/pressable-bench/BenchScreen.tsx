import { useCallback, useEffect, useRef, useState } from 'react';
import {
  TapGestureRecognizer,
  useSafeAreaInsets,
  View,
  type ViewRef,
} from 'nitro-ui-renderer';
import { Text } from '../lib/ui/text';
import { spacing, useTheme } from '../lib/theme/theme';
import { detectorProbe, observeDetectors } from './instrument';
import { emit, emitProbe, platform, round } from './log';
import { scenarios, type Outcome, type Scenario } from './scenarios';
import { Session, type Frame, type Impl } from './session';

interface Step {
  /** Undefined for the first step, which waits for Next to start. */
  scenario?: Scenario;
  impl: Impl | 'both';
}

/** The first step waits for Next. Then each scenario: once for `js`, once for `native`. */
const steps: readonly Step[] = [
  { impl: 'both' },
  ...scenarios.flatMap((scenario): Step[] =>
    scenario.auto
      ? [{ scenario, impl: 'both' }]
      : [
          { scenario, impl: 'js' },
          { scenario, impl: 'native' },
        ],
  ),
];

/** Wait after the screen of a step mounts, before its layout is printed. */
const LAYOUT_DELAY_MS = 400;
/** Wait after Next, before the outcome, so that the last press ends. */
const DEFAULT_SETTLE_MS = 1200;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

function frameOf(view: ViewRef | null): Frame | undefined {
  if (view === null) return undefined;
  const { x, y, width, height } = view.getFrameInWindow();
  return {
    x: round(x),
    y: round(y),
    width: round(width),
    height: round(height),
  };
}

/** How many events of each kind, for the result: the frame marks are left out. */
function eventCounts(session: Session) {
  const counts: Record<string, number> = {};
  for (const event of session.events) {
    if (event.kind.startsWith('frame:')) continue;
    counts[event.kind] = (counts[event.kind] ?? 0) + 1;
  }
  return counts;
}

/**
 * The bench: the kit Pressable of this branch (`native`, built on `nitro-ui-pressable`) against
 * the old one, written with gesture recognizers in JavaScript (`js`). Each step shows one
 * scenario for one implementation and prints its layout, the touches it expects, and then its
 * result, as `BENCH <json>` lines. The bar at the top: Next ends the step, Skip passes it.
 * `apps/demo/scripts/pressable-bench/README.md` describes the protocol.
 */
export function BenchScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [session, setSession] = useState(() => new Session());
  const busy = useRef(true);
  const root = useRef<ViewRef>(null);
  const next = useRef<ViewRef>(null);
  const skip = useRef<ViewRef>(null);
  const step = steps[index] as Step | undefined;

  useEffect(() => {
    observeDetectors(true);
    emitProbe();
    emit({
      type: 'info',
      platform,
      detectorProbe: detectorProbe.installed,
      error: detectorProbe.error ?? null,
      steps: steps.length,
      clock:
        'performance.now() in ms: Android CLOCK_BOOTTIME, iOS CLOCK_MONOTONIC_RAW, from the start of the JavaScript runtime',
    });
    return () => observeDetectors(false);
  }, []);

  const advance = useCallback(() => {
    session.dispose();
    const following = index + 1;
    setSession(new Session());
    setIndex(following);
    if (following >= steps.length)
      emit({ type: 'done', platform, steps: steps.length });
  }, [index, session]);

  const report = useCallback(
    (scenario: Scenario, impl: Impl, outcome: Outcome) =>
      emit({
        type: 'result',
        scenario: scenario.id,
        impl,
        platform,
        step: index,
        checks: scenario.checks,
        pass: outcome.pass,
        metrics: outcome.metrics,
        samples: outcome.samples ?? [],
        events: eventCounts(session),
      }),
    [index, session],
  );

  // Prints the layout and the expected touches of the step, once it is laid out.
  useEffect(() => {
    if (step === undefined) return;
    let cancelled = false;
    (async () => {
      await nextFrame();
      await nextFrame();
      await wait(LAYOUT_DELAY_MS);
      if (cancelled) return;
      const window = frameOf(root.current);
      emit({
        type: 'layout',
        screen: 'bench',
        step: index,
        platform,
        // Points to pixels: Android runners read the density of the device, iOS uses points.
        density: null,
        window: window ?? null,
        targets: {
          next: frameOf(next.current),
          skip: frameOf(skip.current),
          ...session.layout(),
        },
      });
      emit({
        type: 'ready',
        step: index,
        steps: steps.length,
        scenario: step.scenario?.id ?? 'start',
        impl: step.impl,
        platform,
        auto: step.scenario?.auto ?? false,
        checks: step.scenario?.checks ?? 'Tap next to start.',
        input: step.scenario?.input ?? [],
      });
      busy.current = step.scenario?.auto ?? false;
    })();
    return () => {
      cancelled = true;
    };
  }, [index, session, step]);

  const complete = useCallback(
    (outcomes: { impl: Impl; outcome: Outcome }[]) => {
      const scenario = step?.scenario;
      if (scenario === undefined) return;
      for (const { impl, outcome } of outcomes) report(scenario, impl, outcome);
      advance();
    },
    [step, report, advance],
  );

  const onNext = async () => {
    if (busy.current || step === undefined) return;
    busy.current = true;
    const { scenario, impl } = step;
    if (scenario !== undefined && impl !== 'both') {
      await wait(scenario.settleMs ?? DEFAULT_SETTLE_MS);
      const outcome = scenario.finish?.(session, impl) ?? {
        pass: null,
        metrics: {},
      };
      report(scenario, impl, outcome);
    }
    advance();
  };

  const onSkip = () => {
    if (busy.current || step === undefined) return;
    busy.current = true;
    emit({
      type: 'skipped',
      step: index,
      scenario: step.scenario?.id ?? 'start',
      impl: step.impl,
      platform,
    });
    advance();
  };

  // The recognizers are created once, and call the handlers of the last render.
  const handlers = useRef({ onNext, onSkip });
  handlers.current = { onNext, onSkip };
  const [taps] = useState(() => {
    const nextTap = new TapGestureRecognizer();
    nextTap.onTap = () => void handlers.current.onNext();
    const skipTap = new TapGestureRecognizer();
    skipTap.onTap = () => handlers.current.onSkip();
    return { next: nextTap, skip: skipTap };
  });

  const Fixture = step?.scenario?.Fixture;
  const title =
    step === undefined
      ? 'Done'
      : `${index}/${steps.length - 1} ${step.scenario?.id ?? 'start'} · ${step.impl}`;

  return (
    <View
      ref={root}
      layout={{ flex: 1, flexDirection: 'column' }}
      style={{ background: theme.background }}
    >
      <View
        layout={{ flexDirection: 'row', paddingTop: insets.top }}
        style={{ background: theme.surface }}
      >
        <View
          ref={next}
          gestureRecognizers={[taps.next]}
          layout={{
            flex: 3,
            height: 64,
            justifyContent: 'center',
            paddingHorizontal: spacing.screen,
          }}
        >
          <Text variant="strong">{title}</Text>
          <Text variant="caption">Next</Text>
        </View>
        <View
          ref={skip}
          gestureRecognizers={[taps.skip]}
          layout={{
            flex: 1,
            height: 64,
            justifyContent: 'center',
            alignItems: 'center',
          }}
          style={{ background: theme.muted }}
        >
          <Text variant="caption">Skip</Text>
        </View>
      </View>
      <View layout={{ flex: 1 }}>
        {Fixture !== undefined && step !== undefined && step.impl !== 'both' ? (
          <Fixture
            key={index}
            impl={step.impl}
            session={session}
            complete={complete}
          />
        ) : null}
        {Fixture !== undefined && step?.impl === 'both' ? (
          <Fixture
            key={index}
            impl="native"
            session={session}
            complete={complete}
          />
        ) : null}
      </View>
    </View>
  );
}
