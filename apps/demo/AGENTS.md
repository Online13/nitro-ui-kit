# NitroUI app

Before working on this app, run `bun run nitro-ui upgrade --json` to check whether an SDK upgrade needs native project changes. When migrations are pending, read the skill and guides returned by that command. Apply them within the user's requested scope, or report the pending work. Do not mark migrations complete until their native changes have been validated.

Use the [nitro-ui skill](.agents/skills/nitro-ui/SKILL.md) to find and read the SDK guides and package documentation relevant to the task.

Use [nitro-ui-migrate-react-native](.agents/skills/nitro-ui-migrate-react-native/SKILL.md) when porting an existing React Native or Expo app from source.

Use [nitro-ui-performance](.agents/skills/nitro-ui-performance/SKILL.md) when adding remote images, reviewing a feature for performance, or profiling the app.

`ios/` and `android/` are permanent, user-owned native projects. Native app settings and delegate customizations belong in those projects. Local Nitro modules live in `Modules/`, with their specs, Swift and Kotlin implementations, and native build manifests. `.nitro/` contains disposable build metadata and links to those sources. Run `bun run nitro-ui prepare` after changing module configuration or specs; do not edit generated files in `.nitro/`.

When NitroUI seems to be missing a feature, prop, or API, start with [nitro-ui-missing-api](.agents/skills/nitro-ui-missing-api/SKILL.md). For app-specific native functionality, use [nitro-ui-native-code](.agents/skills/nitro-ui-native-code/SKILL.md) to create or extend an app-local module or native view. The CLI scaffolds modules with `bun run nitro-ui module FeatureName`.

# Demo app

This app shows each component of the kit, one screen per component, and is where every component is checked on iOS and Android. Read [README.md](README.md) first. It has no data, no network and no feature of its own.

The code follows the conventions of [Shelfmark](../example), in `apps/example`:

| Path                     | Content                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/ui`             | The kit components, copied by `nitro-ui-kit add`. Do not edit them here: change `packages/kit`.                                  |
| `src/lib/theme`          | The kit theme, copied by `nitro-ui-kit init`.                                                                                    |
| `src/routes`             | `route-names.ts` (one constant per route), `types.ts`, `Routes.tsx` (the root stack).                                            |
| `src/screens`            | `HomeScreen.tsx`, and one `<Component>Screen.tsx` per component.                                                                 |
| `src/features/catalog`   | The list of Home: the sections and the components in them.                                                                       |
| `src/features/toasts`    | The toasts of the demo, drawn by one component: `createToast()` of the Toast screen. Their host is in `App.tsx`.                 |
| `src/features/snackbars` | The snackbars of the demo, drawn by one component, the books they remove, and `useTabSnackbar`, for the screens inside the tabs. |
| `src/components`         | Parts of the screens, see [The parts of a screen](#the-parts-of-a-screen).                                                       |
| `src/hooks/usePressLog`  | What the last press of an example did, for its result line.                                                                      |
| `src/utils`              | `toOptions`: the options of a `ChipGroup` or a `SegmentedControl` from a list of values.                                         |
| `tests`                  | The end-to-end tests, see [Add an end-to-end test](#add-an-end-to-end-test).                                                     |
| `src/assets`             | Icons (an SF Symbol on iOS, a bundled SVG on Android) and images, with their `SOURCES.md`.                                       |

Imports are relative. Every style value comes from the theme tokens (`spacing`, `radius`, `sizes`, `useTheme()`), never a written color.

## The structure of a screen

A component screen is a `DemoScreen` with the component name and one sentence, then:

1. **A `Playground` first**, when the component has props to set: one instance of the component in a frame, and under the frame the `Control`s that set its props. The controls are kit components: a `ChipGroup` or a `SegmentedControl` for a prop with a few values, `FlagChips` for the props and the parts that are on or off. Its `result` says what the last press did, or the value. A component with nothing to set (Title, Text, Icon, Skeleton) has no playground.
2. **`Section`s**, each with a title of one to three words (`States`, `Sizes`, `In a list`, `In a form`, `Edge cases`, `Layout`) and an optional one-line description. When a section has several cases, each one is a `Control` whose label says what it shows.

In a section:

- **The component is in a `Preview`**, the frame that separates it from the demo. A component that draws its own border, as an `ItemGroup`, needs no `Preview`: put a `Result` under it when a press changes something.
- **Fixed states share one `Preview`**: a `Specimens` row of `Specimen`s, each with a label of a few words. Do not write one section per state.
- **Show the component in context** where it helps: a form for Field, a settings list for Switch.
- **A result line only where a press changes something** (`usePressLog`, or the selected value).
- **Name the props as they are written**, in the labels and the descriptions: `variant="ghost"`, `onChange`, `layout`.

Every prop, variant, size and state of the component is shown, in the playground or in a section.

## The parts of a screen

In `src/components`:

| Part                   | Role                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `organisms/DemoScreen` | The frame of a screen: the bar with the component name, the description, and the scroll view.     |
| `organisms/Playground` | The first block of a screen: the component in a frame, then the controls of its props.            |
| `molecules/Section`    | A title, an optional description, and the content of the section.                                 |
| `molecules/Preview`    | The frame around a component, padded, with an optional result line under it. `flush`: no padding. |
| `molecules/Control`    | A caption and, under it, a control of the playground or one case of a section.                    |
| `molecules/FlagChips`  | Chips that turn props and parts on and off in a playground.                                       |
| `molecules/Specimen`   | One fixed state: the component and a short label under it.                                        |
| `atoms/Specimens`      | A row of `Specimen`s of the same width.                                                           |
| `atoms/Result`         | The line that says what a press did, for a component that is in no `Preview`.                     |
| `atoms/Frame`          | The bordered box of `Preview` and `Playground`.                                                   |
| `atoms/Row`            | A row of components that wraps.                                                                   |

## Add the screen of a new component

When a component is added to `packages/kit/registry.json`:

1. Copy it into the app with the CLI from source and the built registry, as the README says: `bun run registry:build`, serve `apps/docs/public`, and in `apps/demo` run `node ../../packages/registry/src/index.ts add --yes <item>` with `"registry"` of `nitro-ui-kit.config.json` set to the served URL. Put the public URL back after. Run `bun run format`.
2. Add a route to `src/routes/route-names.ts`, under the section of the component in the docs sidebar (`apps/docs/content/docs/(components)/components/meta.json`).
3. Write `src/screens/<Component>Screen.tsx`, as [The structure of a screen](#the-structure-of-a-screen) says. Read the component source first: show no prop it does not have.
4. Register the screen in `src/routes/Routes.tsx`, and add it to its section in `src/features/catalog/utils/catalog.ts`, in the order of the docs sidebar.
5. Write the unit tests of the component, if it has logic, in `packages/kit/tests`: see [CONTRIBUTING.md](../../CONTRIBUTING.md#tests-of-the-components). Then run `bun run typecheck`, `bun run format:check` and `bun test` from the repository root.
6. Open the screen on iOS and on Android, in light and in dark, and press everything. The unit tests replace the native code, so they do not show the layout, the gestures, the keyboard and the animations: look at these first. The component is finished when this check is done on both platforms.

## Add an end-to-end test

[CONTRIBUTING.md](../../CONTRIBUTING.md#end-to-end-tests) says how to run the tests. `tests/screens.e2e.ts` opens every screen of the catalog, so a new component is in it with no change. Write another test only for what the unit tests cannot see: a gesture, the keyboard, the layout, the native code.

A test is in `tests/<component>.e2e.ts`, and starts with `openScreen(app, screen, '<Component>')` of `tests/helpers.ts`. What to know to write it:

- **Find the elements by their text.** NitroUI has no `testID`. A string matches the whole text, a regular expression a part of it. Two matches are an error: use a text that is there once, or `.first()`.
- **Check the result line of the example**, which says what the component did.
- **Only what is on the screen is found.** Use `screen.scrollUntilVisible` to find an element. Before a test reads its place, presses it, or types in it, use `scrollToTop(device, screen, target)` of `tests/helpers.ts` instead: `scrollUntilVisible` can stop with the element at the bottom edge, still moving, or behind the keyboard, which made tests fail on iOS now and then.
- **A field with text is found by its value**, with `getByDisplayValue(value)`: Android 11 no longer gives its placeholder, and iOS gives it no name.
- **A distance is a part of the screen**, from `device.viewport()`: Android counts in pixels, and iOS in points.
- **A gesture that must start a press is slow.** In a scroll view, `onPressIn` waits about 0.1 second on Android, and 0.15 on iOS: a faster swipe presses nothing, so it cancels nothing.
- **Close the keyboard with the app**, for example with `blur()`: `device.dismissKeyboard()` failed on a Pixel 2 XL.
- **Start the app once per test, not once per check**: a start and the scroll of Home take most of the time.
- **Check that the test can fail**, as for a unit test: make it press another element, and see it fail.
