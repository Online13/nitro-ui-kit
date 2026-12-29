# nitro-ui-kit

Components and a theme for [NitroUI](https://nitro-ui.com) apps. You don't install them as a package: the `nitro-ui-kit` CLI copies their source code into your app, the way shadcn/ui does, and your app owns that code.

[Documentation](https://nitro-ui-kit.dev/docs) · [Components](https://nitro-ui-kit.dev/docs/components) · [GitHub](https://github.com/Online13/nitro-ui-kit)

> nitro-ui-kit is in alpha, like NitroUI. Commands, the registry format and the components can change in breaking ways between releases. Version `0.8.x` targets NitroUI `0.8`.

## Quick start

Run both commands in the root folder of a NitroUI app, with `npx`, `pnpm dlx`, `yarn dlx` or `bunx`.

```bash
npx nitro-ui-kit init
```

`init` asks where to write the components, the hooks and the theme, then writes `nitro-ui-kit.config.json` and the kit theme. Last, it asks to write a block of instructions for coding agents in `AGENTS.md`: it never replaces an `AGENTS.md` you have.

```bash
npx nitro-ui-kit add button
```

`add` copies `button.tsx` into your components folder, with the kit items `Button` is built on (`pressable`, `icon`), and installs the npm packages they need. Then you import it like the rest of your code:

```tsx
import { Button, ButtonText } from '../components/ui/button';

<Button onPress={save}>
  <ButtonText>Save</ButtonText>
</Button>;
```

[Getting started](https://nitro-ui-kit.dev/docs/getting-started) goes through these steps in detail.

## Why copy the code

- **You own it.** The components are TypeScript files in your app. To get a new variant or a different press feedback, you edit the file.
- **No runtime package.** There is nothing to depend on or to upgrade. A change in the kit reaches your app only when you run `add` again for that component.
- **Built on NitroUI.** Every component is React on NitroUI primitives: `View`, `Text`, `TextInput`, `Image`, gestures and animations. The files of the kit hold no native code. A component can depend on an npm package that has native code: the package is in the `dependencies` of its registry item, and `nitro-ui-kit add` installs it. `AppBar` depends on `nitro-ui-navigation` this way.
- **Pieces that fit together.** The larger components are built from the smaller ones, and all of them read their colors, spacing, radius and type from one theme.

[Why nitro-ui-kit](https://nitro-ui-kit.dev/docs/why-nitro-ui-kit) says more, and when the kit is not the right fit.

## What is in the kit

| Kind       | Items                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------- |
| Text       | `base-text`, `text`, `title`                                                                    |
| Actions    | `pressable`, `button`, `icon-button`, `chip`, `chip-group`, `segmented-control`                 |
| Content    | `card`, `item`, `avatar`, `icon`, `section-header`, `divider`, `accordion`                      |
| Navigation | `app-bar`, `tabs`                                                                               |
| Forms      | `input`, `textarea`, `field`, `switch`, `checkbox`, `radio`, `select`, `slider`, `range-slider` |
| Feedback   | `skeleton`, `spinner`, `state-view`, `toast`, `snackbar`                                        |
| Overlays   | `menu`, `context-menu`, `dialog`, `bottom-sheet`                                                |
| Theme      | `theme`: colors in light and dark, typography, spacing, radius, sizes, opacity and motion       |

Every component has a page with its props and examples, under [Components](https://nitro-ui-kit.dev/docs/components). The tokens of the theme are under [Foundations](https://nitro-ui-kit.dev/docs/foundations).

## Commands

| Command                      | What it does                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `nitro-ui-kit init`          | Writes `nitro-ui-kit.config.json`, adds the kit theme and the instructions for coding agents in `AGENTS.md`.                                     |
| `nitro-ui-kit add <item...>` | Adds items by name, by `<registry>/<name>`, by URL or by `<owner>/<repo>/<name>` (a public GitHub repository), with the items they are built on. |
| `nitro-ui-kit add`           | Lists the components and hooks of the registry of the config, marks the installed ones, and adds the ones you check.                             |
| `nitro-ui-kit info`          | Lists the registries of the app, their items and which are installed.                                                                            |
| `nitro-ui-kit diff`          | Lists the installed items that differ from their registry, and the installed items built on them.                                                |

| Option             | Meaning                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `-y, --yes`        | Skip the questions: `init` keeps a valid config or uses the default folders, `add` overwrites the files of the items you name. |
| `--registry <url>` | `init` only: the registry written to the config, a URL or `<owner>/<repo>`.                                                    |
| `--no-agents`      | `init` only: do not write the instructions for coding agents.                                                                  |
| `--dry-run`        | `add` only: list what `add` would do with each file and npm package, without writing anything.                                 |
| `--diff`           | `add` only: as `--dry-run`, and show the lines that would change in each existing file.                                        |
| `--json`           | `info` and `diff` only: print JSON and nothing else, for scripts and coding agents.                                            |
| `-h, --help`       | Show the help.                                                                                                                 |
| `-v, --version`    | Show the version.                                                                                                              |

Without `--yes`, `add` never overwrites a file without asking. A file of an item you name asks first when its content differs. A file of an item added only because another one is built on it is kept as it is, so `add chip` leaves the `pressable.tsx` you changed alone.

The [CLI](https://nitro-ui-kit.dev/docs/cli) page covers every case: an existing config, existing files, imports, npm dependencies, and the JSON of `info`.

## Your own registry

The kit items come from a registry: JSON files served over HTTP. You can build and host your own, then add its items by URL, or point an app to it with `init --registry`:

```bash
npx nitro-ui-kit add https://registry.example.com/r/card.json
npx nitro-ui-kit init --registry https://registry.example.com/r
```

A public GitHub repository with a `registry.json` at its root is a registry too, with nothing to build or host:

```bash
npx nitro-ui-kit add acme/ui/card
```

The first time you add an item of another registry, `add` asks for a name for it and writes it in the config. Its files go to a subfolder with that name, next to the kit files, and you then add its items as `<name>/<item>`:

```bash
npx nitro-ui-kit add acme/card
```

See [Registry](https://nitro-ui-kit.dev/docs/registry).

## Requirements

- A [NitroUI](https://nitro-ui.com) app.
- Node 22 or later. The CLI runs on Node, with any package manager.

## Contributing

The code is in [`packages/registry`](https://github.com/Online13/nitro-ui-kit/tree/main/packages/registry) of the nitro-ui-kit repository. [CONTRIBUTING.md](https://github.com/Online13/nitro-ui-kit/blob/main/packages/registry/CONTRIBUTING.md) says how to run the tests and how a release is published. Bugs and ideas go to the [issues](https://github.com/Online13/nitro-ui-kit/issues).

## License

MIT
