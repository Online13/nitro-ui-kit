import { useEffect, useRef, useState } from 'react';

type Step = 1 | 2;

const steps: { value: Step; label: string }[] = [
  { value: 1, label: 'The layer opens' },
  { value: 2, label: 'What it is made of' },
];

/*
 * Places in the loop of `preview.css` ("How it works" of the Layer page), in milliseconds. Keep them
 * in line with its keyframes.
 */
const loop = 20_000;
/** The indicator is about to press the button. */
const beforePress = 1_500;
/** The layer is open on the flat phone, until `turn`. */
const opened = 2_600;
/** The phone starts to turn: step 2. */
const turn = 3_600;
/** The planes are apart and every label shows, until `turnBack`. */
const apart = 6_400;
/** The phone goes back to flat: step 1 again. */
const turnBack = 17_200;
/** It is flat, and the layer is about to close. */
const beforeClose = 18_900;

/** Where the preview stands with reduced motion, as set in `preview.css`: the planes apart. */
const reducedStart = 10_000;

const stepAt = (time: number): Step =>
  time >= turn && time < turnBack ? 2 : 1;

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The isometric view of the Layer page, in two steps: a press opens a layer on a phone, then the
 * phone turns and its planes come apart. The CSS animations play the two in a loop. The buttons go
 * to a step: the preview plays it, then stays on it. With reduced motion, nothing plays, and the
 * buttons show the end of each step.
 */
export function LayerPlanes() {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>(1);
  /** The step chosen with a button. None: the loop goes on. */
  const chosen = useRef<Step | null>(null);

  /** The animations of the figure, its pseudo-elements included. They all last one loop. */
  function animations(): Animation[] {
    return (root.current?.getAnimations({ subtree: true }) ?? []).filter(
      (it) =>
        it instanceof CSSAnimation &&
        it.animationName.startsWith('kit-layer-3d-'),
    );
  }

  /** The animation the others follow: it has no delay, and is there at every width. */
  function leader(): Animation | undefined {
    return animations().find(
      (it) => (it as CSSAnimation).animationName === 'kit-layer-3d-turn',
    );
  }

  function readTime(): number | undefined {
    const time = leader()?.currentTime;
    if (typeof time !== 'number') return undefined;
    return (time + (reducedMotion() ? reducedStart : 0)) % loop;
  }

  function seek(time: number, playing: boolean) {
    for (const animation of animations()) {
      // With reduced motion, `preview.css` starts them all at `reducedStart`, with a delay. The time
      // is then the one of the next loop: the browser does not take a negative one.
      animation.currentTime = reducedMotion()
        ? time + loop - reducedStart
        : time;
      if (playing) animation.play();
      else animation.pause();
    }
  }

  /** A change of width starts some animations again: they join the others. */
  function sync() {
    const first = leader();
    if (!first || typeof first.currentTime !== 'number') return;
    for (const animation of animations()) {
      if (animation === first) continue;
      const late =
        Math.abs(Number(animation.currentTime) - first.currentTime) > 50;
      if (late) animation.currentTime = first.currentTime;
      if (first.playState === 'paused' && animation.playState !== 'paused')
        animation.pause();
    }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      const time = readTime();
      if (time === undefined) return;
      if (chosen.current === null) {
        setStep(stepAt(time));
        return;
      }
      if (leader()?.playState !== 'running') return;
      // The end of the chosen step. Late in a background tab, so it goes back to it.
      if (chosen.current === 1 && time >= opened && time < turnBack)
        seek(opened, false);
      if (chosen.current === 2 && time >= apart) seek(apart, false);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  function goTo(next: Step) {
    const time = readTime();
    if (time === undefined) return;
    chosen.current = next;
    setStep(next);
    if (reducedMotion()) seek(next === 1 ? opened : apart, false);
    else if (next === 1) {
      // From the planes, the phone goes back to flat first. Then the layer closes, and opens again.
      if (time >= turn && time < turnBack) seek(turnBack, true);
      else if (time >= opened && time < turn) seek(beforeClose, true);
      else seek(time, true);
    } else if (time < opened) seek(Math.max(time, beforePress), true);
    else if (time < turn || time >= turnBack) seek(turn, true);
    else seek(time, true);
  }

  return (
    <>
      <div
        className="kit-layer-3d-steps"
        role="group"
        aria-label="Steps of the animation"
      >
        {steps.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className="kit-layer-3d-step"
            aria-pressed={step === value}
            onClick={() => goTo(value)}
          >
            <span className="kit-layer-3d-step-number">{value}</span>
            {label}
          </button>
        ))}
      </div>
      <div ref={root} className="kit-layer-3d" onAnimationStart={sync}>
        <div className="kit-layer-3d-stage">
          <div className="kit-layer-3d-camera">
            <div className="kit-layer-3d-scene">
              <div className="kit-layer-3d-stack">
                <div className="kit-layer-3d-ground" />
                <div className="kit-layer-3d-plane" data-plane="app">
                  <div className="kit-layer-3d-status" aria-hidden="true">
                    <span>9:41</span>
                    <span className="kit-layer-3d-island" />
                  </div>
                  <img
                    className="kit-layer-3d-cover"
                    src="/covers/treasure-island.jpg"
                    alt=""
                  />
                  <div className="kit-stack" data-gap="xxs" data-align="center">
                    <span className="kit-type-title">Treasure Island</span>
                    <span
                      className="kit-type-secondary"
                      data-text-color="secondary"
                    >
                      Robert Louis Stevenson
                    </span>
                  </div>
                  <div className="kit-fill" />
                  <span className="kit-button" data-demo-press="1">
                    <span>About this book</span>
                  </span>
                  <span className="kit-touch" aria-hidden="true" />
                </div>
                <div className="kit-layer-3d-plane" data-plane="layer" />
                <div className="kit-layer-3d-plane" data-plane="backdrop" />
                <div className="kit-layer-3d-plane" data-plane="content">
                  <div className="kit-layer-3d-clip">
                    <div className="kit-layer-sheet">
                      <span className="kit-type-heading">About this book</span>
                      <span className="kit-type-body">
                        Jim Hawkins finds a map in the chest of an old sailor,
                        and goes to sea.
                      </span>
                      <span className="kit-button">
                        <span>Start reading</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className="kit-layer-3d-wall"
                  data-post=""
                  data-edge="top"
                />
                <div
                  className="kit-layer-3d-wall"
                  data-post=""
                  data-edge="bottom"
                />
                <div className="kit-layer-3d-wall" data-edge="top" />
                <div className="kit-layer-3d-wall" data-edge="right" />
                <div className="kit-layer-3d-wall" data-edge="bottom" />
                <div className="kit-layer-3d-wall" data-edge="left" />
              </div>
            </div>
          </div>
        </div>
        <div className="kit-layer-3d-label" data-label="1" data-kind="js">
          <span className="kit-layer-3d-head">
            <span className="kit-layer-3d-title">{'<BottomPanel>'}</span>
            <span className="kit-layer-3d-tag" data-kind="js">
              JS
            </span>
          </span>
          <span className="kit-type-caption" data-text-color="secondary">
            Your content: React components, with the context of your screen.
          </span>
        </div>
        <div className="kit-layer-3d-label" data-label="2" data-kind="js">
          <span className="kit-layer-3d-head">
            <span className="kit-layer-3d-title">{'<Backdrop />'}</span>
            <span className="kit-layer-3d-tag" data-kind="js">
              JS
            </span>
          </span>
          <span className="kit-type-caption" data-text-color="secondary">
            Covers the app and blocks its touches. A press closes the layer.
          </span>
        </div>
        <div className="kit-layer-3d-label" data-label="3" data-kind="native">
          <span className="kit-layer-3d-head">
            <span className="kit-layer-3d-title">{'<Layer>'}</span>
            <span className="kit-layer-3d-tag" data-kind="native">
              Native
            </span>
          </span>
          <span className="kit-type-caption" data-text-color="secondary">
            A window on iOS, a view on Android, above the whole app. It holds
            the two others.
          </span>
        </div>
        <div className="kit-layer-3d-label" data-label="4" data-kind="js">
          <span className="kit-layer-3d-head">
            <span className="kit-layer-3d-title">Your app</span>
            <span className="kit-layer-3d-tag" data-kind="js">
              JS
            </span>
          </span>
          <span className="kit-type-caption" data-text-color="secondary">
            The screen where the layer is written. It stays as it is.
          </span>
        </div>
      </div>
    </>
  );
}
