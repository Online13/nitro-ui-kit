# nitro-ui-kit: features

## Registry and CLI

- Registry item format and schema validation (see [Registry format](registry.md#registry-format)).
- Build step that turns `packages/kit/registry.json` into built items in `apps/docs/public/r/`.
- `init`: write `nitro-ui-kit.config.json` in the app (registry URL, target folders). See [Config file](registry.md#config-file).
- `add <name>`: copy an item and its item dependencies from the default registry. See [How `add` works](registry.md#how-add-works).
- `add <url>`: copy an item from a third-party registry.

## Components (first set)

| Component    | Built on                                           | Purpose                                                     |
| ------------ | -------------------------------------------------- | ----------------------------------------------------------- |
| `Pressable`  | `View` + `LongPressGestureRecognizer` + animations | Base for anything tappable: press feedback, disabled state. |
| `BaseText`   | `Text`                                             | Typography base: font size, line height, weight, color.     |
| `Title`      | `BaseText`                                         | Headings.                                                   |
| `Text`       | `BaseText`                                         | Body text.                                                  |
| `Icon`       | `Image`                                            | Icon from an image, or an SF Symbol on iOS.                 |
| `IconButton` | `Pressable` + `Icon`                               | Tappable icon, with an optional round background.           |
| `Button`     | `Pressable` + `Icon`                               | Action button with variants, colors and sizes.              |
| `Chip`       | `Pressable` + `Text`                               | Compact tag, filter or selectable option.                   |
| `ChipGroup`  | `Chip`                                             | Single-choice group of chips.                               |
| `Item`       | `Pressable` + `Text`                               | Composable list row: media, title, description, actions.    |
| `Skeleton`   | `View` + animations                                | Loading placeholder.                                        |
| `AppBar`     | `View` + `Title` + `IconButton`                    | Top bar with title and actions.                             |
| `Input`      | `TextInput`                                        | Text field with placeholder, error state.                   |

Each component ships with a page in `apps/docs` and is used in the demo app.

## Demo app

- One example app, a library to browse, built with kit components: a Library screen (search, sort, list) and a Detail screen.
- The docs present each component; the demo shows the components working together. There is no screen per component.

## Docs site

- Landing page at `/`, docs at `/docs`.
- The docs have four tabs. Each tab is a root folder of `apps/docs/content/docs` (`"root": true` in its `meta.json`):

| Tab         | Folder          | Pages                                                                                      |
| ----------- | --------------- | ------------------------------------------------------------------------------------------ |
| Get Started | `(get-started)` | Introduction, Why, Getting started, Roadmap, CLI section (`cli`, `configuration`)          |
| Components  | `(components)`  | Introduction, one page per component, under `/docs/components`                             |
| Theming     | `(theming)`     | Foundations, Colors, Typography, Spacing, Radius, Sizes, Motion, under `/docs/foundations` |
| Agent       | `agent`         | Shown with a "Soon" tag, not clickable                                                     |

- Install guide (`init`, `add`).
- Component page template: preview, install command, usage, props, related.
- Visual style of its own, distinct from [nitro-ui.com](https://nitro-ui.com): neutral grays on a dark canvas in both color schemes, over a fixed picture that changes with the scheme (day in light, night in dark), one sans family for text and headings (Geist), mono for code and labels (Geist Mono), small radii, hairline borders.

## Later (not in scope yet)

- **Skills (`packages/kit/skills/`):** agent skills shipped with the kit. Scope to be decided.
- **GitHub registries:** create a registry from a GitHub repository. See [Registries](registry.md#registries).
