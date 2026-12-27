# Contributing to nitro-ui-kit

This file says how to work in this repository: the setup, the commands, the conventions and the workflow. It is the reference for people and for coding agents.

nitro-ui-kit is in alpha, like NitroUI. The CLI, the registry item format and the components can change in breaking ways between releases.

## Before you start

Every change starts from a GitHub issue. Open one, or comment on an existing one, before you write code. A new component is the exception: it starts as a discussion, see [Requests for new components](#requests-for-new-components).

To report a vulnerability, do not open an issue: see [SECURITY.md](SECURITY.md).

## Setup

You need:

- [Bun](https://bun.sh) 1.4 or later. It installs the dependencies and runs every script.
- Node 22 or later, for the CLI and its tests.
- For the two NitroUI apps, the NitroUI build tools, or a Limrun account: see [apps/demo/README.md](apps/demo/README.md#run-it).

```bash
bun install
```

## Layout

| Path                 | Role                                                                                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/docs`          | Documentation site (Fumadocs + Astro). Also serves the registry JSON. See [apps/docs/AGENTS.md](apps/docs/AGENTS.md).                          |
| `apps/demo`          | NitroUI app with one screen per component, where each component is checked on iOS and Android. See [apps/demo/AGENTS.md](apps/demo/AGENTS.md). |
| `apps/example`       | Shelfmark, an example NitroUI app built with the kit. See [apps/example/AGENTS.md](apps/example/AGENTS.md).                                    |
| `packages/registry`  | The `nitro-ui-kit` CLI, published to npm. See its [CONTRIBUTING.md](packages/registry/CONTRIBUTING.md).                                        |
| `packages/kit`       | Default registry content: `components/`, `hooks/`, `theme/`, `skills/`.                                                                        |
| `packages/pressable` | `nitro-ui-pressable`, the native press detection the kit `Pressable` is built on. See its [README](packages/pressable/README.md).              |
| `packages/layer`     | `nitro-ui-layer`, native layers above the app, for the components that open above the content. See its [README](packages/layer/README.md).     |

The design (registry format, CLI behavior, feature scope) is in [docs/context/](docs/context/README.md). Read it before you work on the registry, the CLI or the components.

## Commands

Run them from the repository root.

```bash
bun install
bun run docs <script>     # run a script of apps/docs, for example `bun run docs dev`
bun run demo <script>     # run a script of apps/demo, for example `bun run demo start`
bun run example <script>  # run a script of apps/example, for example `bun run example start`
bun run registry:build    # build packages/kit/registry.json into apps/docs/public/r
bun run typecheck         # type-check every workspace
bun run format            # format with Prettier
bun run format:check      # check formatting without writing
bun test                  # run the tests, see Tests below
bun run demo e2e:android  # run the e2e tests on a phone, see End-to-end tests below
bun run demo e2e:ios      # run them on simulators of Limrun, which uses credits
```

## Tests

`bun test` runs two groups of tests:

- **The CLI**, in `packages/registry/test`. They start the CLI on Node, as users run it, so Node 22 or later must be on the `PATH`.
- **The components**, in `packages/kit/tests`. They need no device: see [Tests of the components](#tests-of-the-components).

The [end-to-end tests](#end-to-end-tests) are apart: they drive `apps/demo` on a device, and `bun test` does not run them. `apps/example` has no automated tests: it is checked by the type-check and on devices.

A component is finished when it has its unit tests, if it has logic, and its screen in `apps/demo`, and when that screen was checked on iOS and on Android, in light and in dark. [apps/demo/AGENTS.md](apps/demo/AGENTS.md#add-the-screen-of-a-new-component) says how to add the screen. From Linux or Windows, iOS builds run on Limrun: see [apps/demo/README.md](apps/demo/README.md#on-ios-without-a-mac).

```bash
bun test                               # every test, from the repository root
bun test packages/registry/test/init.test.ts   # one file
bun test packages/kit/tests             # the tests of the components
bun test -t "default folders"           # the tests whose name matches
```

The tests of the components take about 30 seconds: they wait for the real animations. `dist.test.ts` runs `npm pack`, which builds the CLI first.

Before a pull request, run the three checks of the CI:

```bash
bun run typecheck
bun run format:check
bun test
```

### Tests of the components

They run with [nitro-ui-testing-library](https://github.com/callstack/nitro-ui-testing-library). Run them from the repository root: the `bunfig.toml` there loads `packages/kit/tests/setup.ts`, which replaces the native code. Without it, the tests fail with `Nitro Modules must be installed`.

A test is at the place of its source: `packages/kit/components/radio.tsx` is tested by `packages/kit/tests/components/radio.test.tsx`. `blocks/` and `hooks/` work the same way.

A new component that has logic comes with its unit tests, and a bug fix with a test that fails without it, when the bug can be seen without a device. To write them:

- **Test what the props promise**: what `onChange` receives, what `disabled` stops, what is shown for a `value`. Not the colors and the sizes, nor how the component is written.
- **Start from a state where a wrong component gives another result.** To test that a press removes one item of a list, start from two items: with one, a component that clears the list passes too.
- **`onPress` runs about 300 ms after a tap**, once the press animation is over. Use `waitFor` for what must happen, and `tapAndWait` for what must not.
- **Check that the test can fail**: break the component, and see the test fail.

| File                           | Role                                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `helpers.ts`                   | `tapAndWait`, `drag`, `tapBackdrop`, and what finds or sizes a view.                                                                  |
| `__mocks__/fake-pressable.tsx` | Replaces `nitro-ui-pressable`: a tap is a press. `nextGesture('long')` or `nextGesture('cancel')` makes the next one end another way. |
| `__mocks__/fake-layer-host.ts` | Replaces the native host of `nitro-ui-layer`. The rest of that package is the real one.                                               |

The tests have no layout engine, no keyboard and no real finger. The snap points of a `BottomSheet`, the delay of a long press, a press cancelled by a scroll and the animations are checked on a device, in `apps/demo`.

### End-to-end tests

They are in `apps/demo/tests`, and run with [e2e](https://github.com/e2e-inc/e2e). They check what only a device can show: the gestures, the keyboard, the navigation. They have exact steps only, so they need no AI model.

Run them by hand, on both platforms, before a change of a component is merged. The CI does not run them. **They drive the app that was built, not the source**: after a change, build it again.

On Android, on a phone connected by USB:

1. Build the demo app and install it on the phone: see [apps/demo/README.md](apps/demo/README.md#on-android-without-the-android-sdk). A phone needs `--abi arm64-v8a`.
2. Turn on USB debugging, unlock the phone, and do not use it during the run.
3. From the repository root, with the name of the phone:

```bash
bun run demo e2e:android --device 'Pixel 2 XL'                  # every test, about 3 minutes
bun run demo e2e:android --device 'Pixel 2 XL' select           # one file
bun run demo e2e:android --device 'Pixel 2 XL' --grep keyboard  # the tests whose name matches
```

Always pass `--device`: without it, and with no phone connected, e2e starts an Android emulator of your computer.

On iOS, on two simulators of [Limrun](https://limrun.com), created for the run and deleted at its end, also when a test fails:

1. Write the API key in `apps/demo/.env`, which git ignores: `LIMRUN_API_KEY=<your API key>`.
2. Build the demo app and put it in `apps/demo/build/NitroUI.app`: see [apps/demo/README.md](apps/demo/README.md#the-ios-app-for-the-end-to-end-tests).
3. From the repository root: `bun run demo e2e:ios`, with the same file names and `--grep`. For one file, add `--workers 1`: one simulator is enough.

When a test fails, its steps and a screenshot are in `apps/demo/.e2e/android/results` or `apps/demo/.e2e/ios/results`. The two commands can run at the same time.

While you work on a component, run its file only. Run every test before the merge.

[apps/demo/AGENTS.md](apps/demo/AGENTS.md#add-an-end-to-end-test) says how to add a test.

## Conventions

- Use Bun for everything: `bun install`, `bun run`, `bunx`.
- Root scripts call workspaces with `bun run --cwd <path>`, not `bun --filter`. `--filter` breaks interactive terminal output.
- Format with Prettier before committing: `bun run format`. The style is semicolons and single quotes.
- The props and the names of a component follow [docs/context/components.md](docs/context/components.md).
- Code, comments, docs, issues and pull requests are in English.

## Commit convention

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `<type>: <summary>`.

| Type       | Use it for                                                           |
| ---------- | -------------------------------------------------------------------- |
| `feat`     | A new component, a new command or option, a new screen of the demo.  |
| `fix`      | A bug fix.                                                           |
| `refactor` | A change of the code that changes no behavior.                       |
| `docs`     | The docs site, a README, `docs/context`, or any other documentation. |
| `chore`    | Dependencies, the CI, a release, the tooling.                        |

- The summary says what the change does, in one line, without a final period: `fix: cancel a press when the finger moves on iOS`.
- No scope in parentheses: write `feat: add the Chip component`, not `feat(kit): add the Chip component`.
- The body is optional. Use it to say why, and what a reader of the diff would not guess.
- One commit holds one change. A pull request can have several commits.

Examples from the history:

```txt
feat: Pressable calls onPress after the press animation, and can dim with pressOpacity
fix: a Pressable inside another one takes the press on Android
docs: add the SectionHeader, Card, EmptyState, Avatar and SegmentedControl pages
chore: migrate to NitroUI 0.6.1
```

## Workflow

1. Create a branch for the issue. With write access, link it to the issue: `gh issue develop <number> --name <branch> --base main`. Without it, fork the repository and create the branch there.
2. Make the change, with commits that follow the [commit convention](#commit-convention). Before you push, run the three checks of the [Tests](#tests) section: the CI runs them on every pull request.
3. Open a pull request that summarizes the changes and contains `Closes #<number>`. Its title follows the commit convention.

The issue body is the specification. When the implementation departs from it, update the issue body to match what was built, and add a comment on the issue that says what changed and why.

### Branch names

`<type>/<issue number>-<short-topic>`, for example `feat/12-button-component`.

| Part           | Rule                                                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `type`         | The nature of the work, with the words of the [commit convention](#commit-convention): `feat`, `fix`, `refactor`, `chore`, `docs`. |
| `issue number` | The issue the branch implements. The issue holds the full context (mockup, criteria, discussion).                                  |
| `short-topic`  | 2 to 4 words in kebab-case, without articles. A marker, not a full description.                                                    |

- One branch implements one issue, and starts from `main`.
- Lowercase only, with `-` between the words and one `/` after the type.
- The type is the one of the main change. A fix that also updates the docs is a `fix`.
- When the topic is a version, write it with dashes: `chore/197-nitro-ui-0-6-1`.

| Branch                                                                     | Why                                                                   |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `feat/193-android-launch-screen`                                           | A new screen, for issue 193.                                          |
| `fix/195-nested-pressable-android`                                         | A bug fix, for issue 195.                                             |
| `docs/203-readme-contributing-security`                                    | Documentation only, for issue 203.                                    |
| `feature/button`                                                           | Wrong: the type is not one of the five, and there is no issue number. |
| `fix/195-fix-the-bug-where-a-pressable-inside-another-one-takes-the-press` | Wrong: the topic is a description, not a marker.                      |

## Requests for new components

A component is suggested in a discussion, not in an issue.

1. Check that it is not there already: the [components](https://nitro-ui-kit.dev/docs/components) of the kit, and the [discussions](https://github.com/Online13/nitro-ui-kit/discussions/categories/ideas).
2. Start a [discussion in the Ideas category](https://github.com/Online13/nitro-ui-kit/discussions/new?category=ideas). Its form asks what the component is for, how you would use it, what it would be built on, and its behavior and states. Fill in what you know: the rest is worked out in the discussion.
3. When the request is accepted, a maintainer opens the issue of the component from the [component template](.github/ISSUE_TEMPLATE/component.md), with its props, its theme tokens, its registry entry and its acceptance criteria, and links it to the discussion. The work starts from that issue, as for any change.

What the kit accepts:

- **Built on NitroUI primitives.** `View`, `Text`, `TextInput`, `Image`, gestures and animations, and the kit items that exist. The files of the kit hold no native code: a component is TypeScript and React. A component can depend on an npm package that has native code: the package is in the `dependencies` of its registry item, and `nitro-ui-kit add` installs it. `AppBar` depends on `nitro-ui-navigation` this way. When a component needs something NitroUI does not expose, it does not have to wait for NitroUI if a package provides it.
- **Styled by the theme.** Every style value comes from the theme tokens. A component that needs a new token says so in its request.
- **Small pieces.** A larger component is assembled from parts you can arrange, as `Item` and `Button` are, not configured by many props.
- **Useful to many apps.** A component that fits one app only belongs in that app, or in [a registry of your own](https://nitro-ui-kit.dev/docs/registry).

## Releases

Three packages are published to npm, by the [Publish workflow](.github/workflows/publish.yml): the CLI, `nitro-ui-kit`, `nitro-ui-pressable` and `nitro-ui-layer`. For each, set `version` in the `package.json` of the package and merge it to `main`: the workflow publishes each package whose version is not on npm yet, with npm trusted publishing, and pushes the tag `<name>@<version>`.

- The CLI: see [packages/registry/CONTRIBUTING.md](packages/registry/CONTRIBUTING.md#release).
- `nitro-ui-pressable`: the workflow runs `bun run typecheck` in `packages/pressable`, then `npm publish`. The package ships `nitrogen/generated`, which is committed: regenerate it (`bun run demo nitro-ui prepare`) before you set the version when the spec changed. The kit `Pressable` installs a fixed version, the `nitro-ui-pressable@<version>` of its item in `packages/kit/registry.json`: update it in the same pull request.
- `nitro-ui-layer`: as `nitro-ui-pressable`, from `packages/layer`. The kit items built on it install a fixed version of it too: update it in the same pull request.

The registry goes online after the packages it installs: the [Deploy docs workflow](.github/workflows/deploy-docs.yml) waits up to 10 minutes for every exact version in the `dependencies` of `packages/kit/registry.json` to be on npm. If one is missing, it fails, names it, and leaves the online registry as it is: publish the version, then run the workflow again.
