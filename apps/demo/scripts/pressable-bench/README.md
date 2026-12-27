# Pressable bench

It checked, for [issue #287](https://github.com/Online13/nitro-ui-kit/issues/287), that the kit `Pressable` built on the native detector of `nitro-ui-pressable` (`native`) keeps every behavior of the previous one, written in TypeScript with gesture recognizers (`js`, copied in `apps/demo/src/pressable-bench/js-pressable.tsx`), and costs no more. Both run side by side in a hidden screen of the demo app: hold the title of Home for 2 seconds to open it.

The runners write their results in `results/`, which git ignores: the results of #287 are in its pull request.

The app prints everything a runner needs, and every result, as log lines. A runner only needs to tap at a point, hold at a point, swipe, and read the log. The Android runner is in `android/`, the iOS runner in `ios/`.

## Run it on Android

```bash
bun run demo android --device <adb serial> --release
bun apps/demo/scripts/pressable-bench/android/run.ts --serial <adb serial>      # every step
bun apps/demo/scripts/pressable-bench/android/run.ts --serial <adb serial> --only look,tap   # some scenarios, the others are skipped
bun apps/demo/scripts/pressable-bench/report.ts                                 # the tables, from results/
```

The runner locks the screen in portrait for the run (`settings put system accelerometer_rotation 0` and `user_rotation 0`), checks before each scenario that the screen and the layout are in portrait, and puts both settings back at the end. It launches the app with `am start`, not `monkey`, which unlocks the rotation.

Options for the checks of the method:

- `--hold-ms 200,400,800`: in `delayOutside` and `delayInScroll`, the holds take these durations in turn; the result gets them as `android.injectedHoldMs`. It measures the precision of the hold-duration method.
- `--tap-period 100`: the taps of `rapid` start one `input tap` in the background every 100 ms. One after the other, `input tap` taps only every 0.75 s or so (it starts a Java process per tap), slower than the press animation. The shell cannot write the touchscreen device (SELinux), so there is no faster way without root.
- The runner logs `BenchInput` marks on the device around each `holdSwipe` (`DOWN`, `MOVE start`, `MOVE end`, `UP done`), and reads the log with `-v epoch`: the result file has them in `inputs`, and each `cb` line gets the `logTime` of its log line, on the same clock. It writes `results/android.json`: the device, the rotation settings before the run, the results, the other messages and the `cb` lines.

## Build

Measure a Release build. A Debug build needs a dev server and is not representative.

```bash
bun run demo android --device <adb serial> --release   # Android
```

For iOS, build the `Release` configuration (see `apps/demo/README.md`).

## The log lines

Every message is one line: the literal prefix `BENCH ` followed by one JSON object. The app writes it with `console.log`, which NitroUI sends to the native log:

- Android: logcat, tag `NitroUI`, priority info. `adb logcat -v raw -s NitroUI:*` shows only these lines.
- iOS: the unified log, subsystem `com.example.demo` (the bundle identifier), category `JavaScript`, level **info**. `log stream` hides info messages unless asked: `log stream --level info --predicate 'subsystem == "com.example.demo" AND category == "JavaScript"'`.

Find `BENCH {` anywhere in the line: the log can add its own prefix before it.

### Long messages: parts

Every line is at most 880 bytes, `BENCH ` included, on both platforms. A longer message is cut in parts, each on its own line:

```json
{
  "type": "part",
  "id": "k3x9a-4",
  "of": "result",
  "scenario": "tap",
  "impl": "native",
  "part": 0,
  "parts": 3,
  "data": "{\"type\":\"result\",..."
}
```

Join the `data` of the `parts` lines of one `id`, in the order of `part` (0 to `parts - 1`), and parse the text as JSON: it is the message. `of`, `scenario` and `impl` repeat the fields of the message (`null` when it has none). `lib/protocol.ts` (`BenchParser`) does it: feed it every log line.

### The probe line

When the bench opens, it prints one line of 4000 bytes on purpose: `BENCH {"type":"probe","length":4000,"data":"xxxx…"}`. `length` is the size of the whole line, `BENCH ` included. Compare it with the bytes your log gave you, to learn where the log cuts a line. A cut probe line is not valid JSON: find it by its start, `BENCH {"type":"probe"`. The Android runner writes what it read in `probe.received` of the result file.

### Press callbacks, as they run

Each press callback prints a short line at the moment it runs, before the code of the Pressable goes on:

```json
{
  "type": "cb",
  "cb": "in",
  "target": "t",
  "t": 51234.567,
  "wall": 1766059234567.123
}
```

| `cb`                                                                                    | When                                                                                                                         | Extra field                                                 |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `in`, `out`                                                                             | `onPressedChange(true)`, `onPressedChange(false)` of the kit Pressable (js and native): the pressed look starts, is released | `target`                                                    |
| `press`                                                                                 | `onPress` of the kit Pressable                                                                                               | `target`                                                    |
| `detector:onPressIn`, `detector:onPressOut`, `detector:onPress`                         | native only: the call of the native detector into JavaScript                                                                 | `cancelled` on `onPressOut`                                 |
| `recognizer:onLongPress`, `recognizer:onTap`, `recognizer:gestureRecognizerShouldBegin` | js only: the gesture recognizer callbacks of the copy                                                                        | `state` on `onLongPress` (`Began`, `Ended`, `Cancelled`...) |

- `t` is `performance.now()` in ms, with microseconds. It is monotonic: Android `CLOCK_BOOTTIME`, iOS `CLOCK_MONOTONIC_RAW`, counted from the start of the JavaScript runtime. It is the time the callback started.
- `wall` is `performance.timeOrigin + t`: ms since the Unix epoch, from the wall clock read once at the start of the runtime, then the monotonic clock.
- The kit-level `out` has no `cancelled`: the kit does not receive it. On native, the `detector:onPressOut` line just before it carries it. On js, the `state` of the recognizer line does (`Ended` or `Cancelled` on Android, where a finger that moved away also ends with `Ended`, since NitroUI 0.8.0; `onTap` means a completed press on iOS).
- `in` is the moment the pressed look starts. To measure finger down to press-in directly, join the `in` line to the device's own finger-down timestamp on the same clock. The `delayOutside` and `delayInScroll` results measure it without a device timestamp, from the hold duration (see [How each value is measured](#how-each-value-is-measured)).
- Printing these lines is a call from JavaScript to the native log. It is not counted in `calls`: that count comes from counters, not from the log.

### Coordinates

Frames are `{ "x", "y", "width", "height" }` in points, in the window's coordinates (the window fills the screen). Every gesture starts at the center of its target frame.

- iOS: points are the touch coordinates of the simulator.
- Android: pixels = points × density / 160, with the density of `adb shell wm density` (the override density when there is one). `density` in the messages is `null`: the app cannot read it.

The runners never hardcode a coordinate: they read the frames from the `layout` messages.

## Enter the bench

1. Launch the app. Home prints, about 0.5 s after it shows:

   ```json
   {
     "type": "layout",
     "screen": "home",
     "platform": "android",
     "density": null,
     "targets": { "enter": { "x": 16, "y": 40, "width": 452, "height": 70 } },
     "enterHoldMs": 2000
   }
   ```

2. Hold the center of `enter` (the title of Home) for at least `enterHoldMs`: hold 2.6 s. Nothing shows on Home: the hold is the only way in, so the app is unchanged for a normal user.

3. The bench opens, in place of the navigation stack (no back gesture can close it), and prints the probe line, then `{"type":"info","platform","detectorProbe":true,"error":null,"steps":28,"clock":"..."}`. `detectorProbe: false` means the events of the native detector could not be observed: `tap` (finger up to onPress, native) and `calls` (native) then miss data.

## Steps

The bench runs a fixed list of steps, in order. Step 0 is `start`. Then each scenario of the table below is one step for `js` and one for `native`, in this order, except `mount`, which is one step for both.

Each step prints, once its screen is laid out:

1. `{"type":"layout","screen":"bench","step","platform","density":null,"window","targets":{...}}`: the frame of every target of the step, and always `next` and `skip`, the two parts of the bar at the top.
2. `{"type":"ready","step","steps","scenario","impl","platform","auto","checks","input":[...]}`.

Then the runner:

- When `auto` is `true` (the `mount` step): does nothing. The step runs by itself, prints its results and goes on to the next step.
- Otherwise: plays the gestures of `input`, in order, then taps the center of `next`. The bench waits for the last press to end (1.2 s to 1.5 s), prints the `result`, and goes on to the next step.
- To pass a step without measuring it: tap `skip`. The bench prints `{"type":"skipped",...}` and goes on.

Step 0 (`start`) has an empty `input`: tap `next` to start. After the last step the bench prints `{"type":"done","platform","steps"}`.

Wait for the `ready` of a step before you touch: a touch before it is not measured, or lands on the previous screen. A runner can read `step` to check it is where it thinks.

### Gestures

`input` is a list of gestures. Each one is repeated `count` times, with `gapMs` milliseconds between the end of one repetition and the start of the next (`0`: as fast as the runner can). It starts at the center of the frame of `target`. Distances are in points, durations in milliseconds.

| `gesture`   | Fields                                  | What to do                                                                       |
| ----------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| `tap`       |                                         | Down and up at once.                                                             |
| `hold`      | `ms`                                    | Down, stay still `ms`, up. The duration must be accurate: it is used to measure. |
| `swipe`     | `dx`, `dy`, `ms`, `alternate`           | Down, move by (`dx`, `dy`) in `ms`, up.                                          |
| `holdSwipe` | `holdMs`, `dx`, `dy`, `ms`, `alternate` | Down, stay still `holdMs`, then move by (`dx`, `dy`) in about `ms`, up.          |

`alternate: true`: the odd repetitions (the 2nd, the 4th...) move by (`-dx`, `-dy`).

No gesture moves sideways: every move is vertical, so no back gesture of the system can start.

A `holdSwipe` needs a touch that stays down while it moves. When a tool cannot hold then move in one touch, do not replace it with a swipe: skip the step and report `holdScroll` as not measured.

## Scenarios

The behaviors are those of the Pressable: 1 visual effect, 2 animation always seen, 3 a moving finger cancels, 4 scrolling without a flash, 5 nested, 6 disabled, 7 fast repeated presses, 8 same result on both platforms (compare the two result files), 9 cleanup.

| Scenario        | Checks                                                                                                               | Input (targets)                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `mount`         | Mount time of 500 pressables, js and native alternated, 15 runs each; hybrid objects                                 | none, `auto`                                                                 |
| `look`          | Behavior 1: scale and dim on press-in, back at rest after                                                            | 10 × hold 600 ms on `t`, 1 s apart                                           |
| `tap`           | Behavior 2: on a fast tap the look reaches its pressed state and comes back before `onPress`; finger up to `onPress` | 20 × tap on `t`, 1 s apart                                                   |
| `move`          | Behavior 3: a finger that moves 100 pt cancels                                                                       | 10 × swipe `dx: 100` in 300 ms from `t`, 1.2 s apart                         |
| `flash`         | Behavior 4: no pressed look on the rows a scroll starts on (`flashes`)                                               | 20 × swipe `dy: -200` in 200 ms from `list`, alternate, 1.5 s apart          |
| `holdScroll`    | Behavior 4: after a held press, the list still scrolls, and the press is cancelled                                   | 5 × holdSwipe 600 ms then `dy: -200` from `list`, alternate, 1.5 s apart     |
| `nested`        | Behavior 5: the inner pressable takes the press alone                                                                | 10 × tap on `inner`, then 10 × tap on `outerOnly`, 1 s apart                 |
| `disabled`      | Behavior 6: a disabled pressable takes nothing, the outer one takes the press                                        | 10 × tap on `inner` (disabled), then 5 × tap on `alone` (disabled, no outer) |
| `rapid`         | Behavior 7: after 100 fast taps, no element is left pressed or dimmed (`stuck`)                                      | 25 × tap on `r0`, then `r1`, `r2`, `r3`, as fast as possible                 |
| `unmount`       | Behavior 9: removed 100 ms after its press-in, a pressable calls no `onPress` (`lateOnPress`)                        | 10 × tap on `u`, then 10 × hold 800 ms on `u`, 1.5 s apart                   |
| `delayOutside`  | Finger down to press-in, outside a scroll view                                                                       | 20 × hold 400 ms on `d`, 1 s apart                                           |
| `delayInScroll` | Finger down to press-in, inside a scroll view that can scroll                                                        | 20 × hold 400 ms on `d`, 1 s apart                                           |
| `calls`         | Native to JavaScript calls per press, for a tap and a 1 s hold                                                       | 10 × tap on `c`, 1.2 s apart, then 10 × hold 1000 ms on `c`, 1.5 s apart     |
| `fps`           | Frame intervals while a list of 200 pressables scrolls                                                               | 12 × swipe `dy: -400` in 200 ms from `list`, alternate, 0.6 s apart          |

The exact `input` of each step is in its `ready` message: play that one, not this table.

`unmount` needs no back button and no second touch: the bench itself removes the pressable, 100 ms after its press-in (`onPressedChange(true)`), and puts a new one at the same place 1.1 s after the press-in. The runner only taps and holds. The two inputs cover the two moments:

- a tap: the finger is up when the pressable is removed, and `onPress` is still waiting for the end of the press animation (about 300 ms after press-in);
- a hold of 800 ms: the finger is still down when the pressable is removed.

The `in`, `out` and `press` events of each instance carry its number; any `press` of an instance after its removal is a late `onPress`.

On Android, the runner also reads `adb shell dumpsys gfxinfo com.example.demo` around the input of `fps` (reset before, read before `next`) and adds it to the result as `android.gfxinfo`. An iOS runner can add its own frame data the same way, under `ios`.

## Results

Each scenario prints, for each implementation:

```json
{
  "type": "result",
  "scenario": "tap",
  "impl": "native",
  "platform": "android",
  "step": 6,
  "checks": "behavior 2: ...",
  "pass": true,
  "metrics": { ... },
  "samples": [ ... ],
  "events": { "in": 20, "out": 20, "press": 20, "detector:onPressIn": 20, ... }
}
```

- `pass`: `true` or `false` for a behavior. `null` for a measure: the report judges it against the expected value of the platform.
- `metrics`: the aggregates. A distribution is `{ "n", "median", "p10", "p90", "min", "max", "mean", "stdev" }`, or `{ "n": 0 }` with no sample.
- `samples`: the raw samples, one per press or per frame. Times (`tIn`, `tOut`, `tUp`, `tPress`) are in ms from the start of the step.
- `events`: how many events of each kind the step recorded. `in` and `out` are `onPressedChange(true)` and `(false)`, `press` is `onPress`, `detector:*` the events the native detector sent to JavaScript, `recognizer:*` the gesture recognizer callbacks of the js copy, `timer:*` the timer callbacks (only in `calls`).

The `metrics` of each scenario:

| Scenario                        | `metrics`                                                                                                                                   | One sample                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `mount`                         | `runs`, `pressables`, `commit` and `frame` (distributions, ms), `hybridObjectsPerPressable`; native: `nativeOverJs`                         | `{ commit, frame, hybrids }` per run                                                |
| `look`                          | `presses`, `expected`, `pressedLooks`, `pressScale`, `pressOpacity`, `end: { pressed, scale, opacity, atRest }`                             | `{ tIn, tOut, minScale, minOpacity, frames, pressedLook }`                          |
| `tap`                           | `presses`, `onPress`, `expected`, `animationSeen`, `fingerUpToOnPress`, `pressInToOnPress` (distributions, ms), `expectedFingerUpToOnPress` | `{ tIn, tUp, tPress, inToPress, upToPress, minScale, scaleAtPress, ok }`            |
| `move`                          | `gestures`, `pressIns`, `released`, `onPress`, `end`                                                                                        | none                                                                                |
| `flash`                         | `swipes`, `flashes`, `onPress`, `scrollEvents`, `offsets`                                                                                   | `{ t, row }` per flash                                                              |
| `holdScroll`                    | `gestures`, `pressIns`, `scrolledAfterHold`, `onPress`                                                                                      | `{ tIn, row, scrolledAfter, released, onPress, ok }` per press-in                   |
| `nested`                        | `innerIn`, `innerPress`, `outerIn`, `outerPress`, `tapsOnInner`, `tapsOnOuter`                                                              | none                                                                                |
| `disabled`                      | `innerIn`, `innerPress`, `outerIn`, `outerPress`, `aloneIn`, `alonePress`, `tapsOnInner`, `tapsOnAlone`                                     | none                                                                                |
| `rapid`                         | `stuck`, `elements`, `taps`, `pressIns`, `onPress`                                                                                          | `{ target, taps, pressIns, onPress, tapInterval, pressed, scale, opacity, atRest }` |
| `unmount`                       | `tries`, `removedDuringPress`, `lateOnPress`, `eventsAfterRemoval`                                                                          | `{ t, kind, instance }` per event after a removal                                   |
| `delayOutside`, `delayInScroll` | `holds`, `holdMs`, `pressIns`, `delay` (distribution, ms)                                                                                   | `{ tIn, tOut, shown, delay }`                                                       |
| `calls`                         | `tap` and `hold1s`: `{ presses, total, events, timers }` (distributions per press)                                                          | `{ press, shown, total, recognizer, detector, timeout, interval, names }`           |
| `fps`                           | `frames`, `fps`, `interval` (distribution, ms), `over25ms`, `over50ms`, `flashes`                                                           | the frame intervals, in ms                                                          |

## How each value is measured

- **Scale and opacity.** Each target holds a probe, a view that fills it. Its frame on screen includes the scale of the pressable, so the scale is the probe width over its width at rest. The opacity is the `opacity` of the pressable view, the probe's parent. They are sampled at each `requestAnimationFrame` from press-in to `onPress`, or 400 ms after a cancelled press.
- **Finger down to press-in** (`delayOutside`, `delayInScroll`). JavaScript cannot read the time of the native touch down. The runner holds for a known time (`holdMs`, 400 ms) and the bench measures how long the pressed look was shown: from `onPressedChange(true)` to `onPressedChange(false)`. `delay = holdMs - shown`. The latency from the touch to JavaScript is in both ends and cancels out. The precision is that of the hold duration of the touch tool: on Android `input swipe x y x y 400` holds 400 ms plus a few ms, so the delay reads a few ms low. `native` outside a scroll view calls `onPressIn` from the touch down itself: its median is the zero of the method.
- **Finger up to onPress** (`tap`). From the moment JavaScript learns that the finger lifted (native: the `onPressOut(false)` of the detector; js: the `Ended` state of the long press on Android, `onTap` on iOS) to `onPress`. The latency from the touch to JavaScript is not included.
- **Calls per press** (`calls`). In a window from 50 ms before each press-in to the next press-in (at most 2.5 s): every gesture recognizer callback of the js copy, every event of the native detector, and every `setTimeout` and `setInterval` callback that ran (the bench replaces both functions on this screen to count them).
- **Hybrid objects.** js: each gesture recognizer the copy creates. native: each `PressDetector` created. The `View` of the pressable is one more for both and is not counted.
- **Native detector events.** The accessors of a Nitro hybrid prototype cannot be redefined, and `nitro-ui-pressable` keeps the class it gets the first time. So the app replaces `NitroModulesProxy.getHybridClass('pressable.PressDetector')` when it starts (`src/pressable-bench/instrument.ts`, imported by `App.tsx`) with a constructor that counts each detector and, while the bench is open, wraps the callbacks set on it. Outside the bench it only counts, and a count with no listener returns at once. During `mount` the wrapping is off, so it does not weigh on the native mount time.
- **Mount.** From the state update that mounts 500 pressables to the layout effect of their parent (`commit`), and to the next `requestAnimationFrame` (`frame`), which includes the second render the js copy makes to attach its recognizers.
- **Frames** (`fps`). The intervals between `requestAnimationFrame` callbacks while the list moved less than 100 ms before. NitroUI has `requestAnimationFrame` on both platforms, so this is the number to compare across iOS and Android. On Android the runner adds `dumpsys gfxinfo` next to it.
- **Callback lines.** Printing a `cb` line adds a call to the native log inside each press callback, before the Pressable code runs, on both implementations alike. It is a few tens of microseconds and does not change the counts.
