# nitro-ui-kit: features

## Registry and CLI

- Registry item format and schema validation (see [Registry format](registry.md#registry-format)).
- Build step that turns `packages/kit/registry.json` into built items in `apps/docs/public/r/`.
- `init`: write `nitro-ui-kit.config.json` in the app (registry URL, target folders). See [Config file](registry.md#config-file). It ends with a block of instructions for coding agents in `AGENTS.md`. See [CLI usage](registry.md#cli-usage).
- `add <name>`: copy an item and its item dependencies from the default registry. See [How `add` works](registry.md#how-add-works).
- `add` without an argument: list the components and the hooks of the default registry, marking the installed ones, and add the ones the user checks. See [CLI usage](registry.md#cli-usage).
- `add <url>`: copy an item from a third-party registry. The first time, the app gives that registry a name, written in `registries` of the config, and its files go to a subfolder of that name. See [Name the registries](registry.md#3-name-the-registries).
- `add <owner>/<repo>/<name>`: copy an item from a public GitHub repository, with no build step. See [GitHub repositories](registry.md#github-repositories).
- `add <registry>/<name>`: copy an item of a named registry.
- The build writes the catalog of the registry, `index.json`, and lets a file import a file of an item of another registry.
- `add --dry-run` and `add --diff`: say what `add` would do with each file and npm package, and show the lines that would change, without writing. See [Dry run](registry.md#dry-run).
- `info`: list the registries of the app, the items of each one and which are installed, as text or as JSON (`--json`) for coding agents. See [CLI usage](registry.md#cli-usage).
- `diff`: list the installed items whose files differ from their registry, and the installed items built on each of them, as text or as JSON (`--json`). The app keeps no record of a copy, so a difference has no author. See [CLI usage](registry.md#cli-usage).

## Components (first set)

| Component    | Built on                                        | Purpose                                                     |
| ------------ | ----------------------------------------------- | ----------------------------------------------------------- |
| `Pressable`  | `View` + press gesture recognizers + animations | Base for anything tappable: press feedback, disabled state. |
| `BaseText`   | `Text`                                          | Typography base: font, size, line height, weight, color.    |
| `Title`      | `BaseText`                                      | Headings.                                                   |
| `Text`       | `BaseText`                                      | Body text.                                                  |
| `Icon`       | `Image`                                         | Icon from an image, or an SF Symbol on iOS.                 |
| `IconButton` | `Pressable` + `Icon`                            | Tappable icon, with an optional round background.           |
| `Button`     | `Pressable` + `Icon`                            | Action button with variants, colors and sizes.              |
| `Chip`       | `Pressable` + `Text`                            | Compact tag, filter or selectable option.                   |
| `ChipGroup`  | `Chip`                                          | Single-choice group of chips.                               |
| `Item`       | `Pressable` + `Text`                            | Composable list row: media, title, description, actions.    |
| `Skeleton`   | `View` + animations                             | Loading placeholder.                                        |
| `AppBar`     | `View` + `Title` + `IconButton`                 | Top bar with title and actions.                             |
| `Input`      | `TextInput`                                     | Text field with placeholder, `invalid` look.                |

Each component ships with a page in `apps/docs` and a screen in `apps/demo`. A component is finished when that screen was checked on iOS and on Android.

## Demo app

- `apps/demo`: one screen per component of `packages/kit/registry.json`, listed on a home screen in the sections of the docs sidebar.
- Each screen shows the variants, sizes and states the props allow, each with a caption, and what a press did. No data, no network.
- The kit is copied with `nitro-ui-kit add`, as in any app. The app follows the system color scheme.

## Example app

- `apps/example`: Shelfmark, a book discovery app built with kit components, on the public Open Library catalog.
- The docs present each component; the example app shows the components working together. There is no screen per component.

## Docs site

- Landing page at `/`, docs at `/docs`.
- The docs have four tabs. Each tab is a root folder of `apps/docs/content/docs` (`"root": true` in its `meta.json`):

| Tab         | Folder          | Pages                                                                                              |
| ----------- | --------------- | -------------------------------------------------------------------------------------------------- |
| Get Started | `(get-started)` | Introduction, Why, Getting started, Roadmap, CLI section (`cli`, `configuration`)                  |
| Components  | `(components)`  | Introduction, one page per component, under `/docs/components`                                     |
| Theming     | `(theming)`     | Foundations, Colors, Typography, Spacing, Radius, Sizes, Shadow, Motion, under `/docs/foundations` |
| Agent       | `agent`         | Coding agents: the `AGENTS.md` block, the text version of the docs, the commands that read         |

- Install guide (`init`, `add`).
- Component page template: preview, install command, usage, props, related.
- Visual style of its own, distinct from [nitro-ui.com](https://nitro-ui.com): neutral grays on a dark canvas in both color schemes, over a fixed picture that changes with the scheme (day in light, night in dark), one sans family for text and headings (Geist), mono for code and labels (Geist Mono), small radii, hairline borders.

## Agent skills

The kit ships none. Agents were tested without a skill on two tasks, and the `AGENTS.md` block and the docs were enough: see [#277](https://github.com/Online13/nitro-ui-kit/issues/277). A skill is written only for a task that agents fail without it, once the docs are right.

## Later (not in scope yet)

- **GitHub registries:** a branch, a tag or a commit, and private repositories. See [GitHub repositories](registry.md#github-repositories).
