# nitro-ui-kit: features

## Registry and CLI

- Registry item format and schema validation (see [Registry format](registry.md#registry-format)).
- Build step that turns `packages/kit/registry.json` into built items in `apps/docs/public/r/`.
- `init`: write `nitro-ui-kit.config.json` in the app (registry URL, target folders). See [Config file](registry.md#config-file).
- `add <name>`: copy an item and its item dependencies from the default registry. See [How `add` works](registry.md#how-add-works).
- `add <url>`: copy an item from a third-party registry.

## Components (first set)

| Component   | Built on                                     | Purpose                                                     |
| ----------- | -------------------------------------------- | ----------------------------------------------------------- |
| `Pressable` | `View` + `TapGestureRecognizer` + animations | Base for anything tappable: press feedback, disabled state. |
| `BaseText`  | `Text`                                       | Typography base: font, size, weight, color.                 |
| `Title`     | `BaseText`                                   | Headings.                                                   |
| `Text`      | `BaseText`                                   | Body text.                                                  |
| `Button`    | `Pressable` + `Text`                         | Action button with variants and sizes.                      |
| `Chip`      | `Pressable` + `Text`                         | Compact tag, filter or selectable option.                   |
| `Item`      | `Pressable` + `Title` / `Text`               | List row: leading, title, subtitle, trailing.               |
| `Skeleton`  | `View` + animations                          | Loading placeholder.                                        |
| `AppBar`    | `View` + safe areas + `Title`                | Top bar with title and actions.                             |
| `Input`     | `TextInput`                                  | Text field with label, placeholder, error state.            |

Each component ships with a demo screen in `apps/demo` and a page in `apps/docs`.

## Demo app

- Catalog screen listing every component, each opening its own demo screen.

## Docs site

- Landing page at `/`, docs at `/docs`.
- The docs have four tabs. Each tab is a root folder of `apps/docs/content/docs` (`"root": true` in its `meta.json`):

| Tab         | Folder          | Pages                                                                                      |
| ----------- | --------------- | ------------------------------------------------------------------------------------------ |
| Get Started | `(get-started)` | Introduction, Why, Getting started, CLI section (`cli`, `configuration`), Roadmap          |
| Components  | `(components)`  | Introduction, one page per component, under `/docs/components`                             |
| Theming     | `(theming)`     | Foundations, Colors, Typography, Spacing, Radius, Sizes, Motion, under `/docs/foundations` |
| Agent       | `agent`         | Shown with a "Soon" tag, not clickable                                                     |

- Install guide (`init`, `add`).
- Component page template: preview, install command, usage, props.
- Visual style in the family of [nitro-ui.com](https://nitro-ui.com), without copying it: warm palette in light and dark, serif display (Hedvig Letters Serif), sans body (Switzer), mono for code and labels (IBM Plex Mono), small radii, hairline borders.

## Later (not in scope yet)

- **Theme and tokens:** colors, spacing, radius, typography, dark mode. Planned, designed step by step after the first components.
- **Skills (`packages/kit/skills/`):** agent skills shipped with the kit. Scope to be decided.
- **GitHub registries:** create a registry from a GitHub repository. See [Registries](registry.md#registries).
