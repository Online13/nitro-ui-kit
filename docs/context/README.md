# nitro-ui-kit: project context

## What it is

nitro-ui-kit is a component kit for [NitroUI](https://nitro-ui.com) apps, distributed the way shadcn/ui is: a CLI copies component source code into the app, and the app owns that code from then on.

> nitro-ui-kit is in alpha, like NitroUI itself. The CLI, the registry item format and the components can change in breaking ways between releases. The kit targets the NitroUI version pinned in `apps/example` (currently `0.8.0`).

## Principles

- **Copy, not install.** Components are copied into the app as TypeScript source. There is no runtime npm package to depend on or upgrade.
- **No native code in the kit.** Every component is TypeScript and React built on NitroUI primitives (`View`, `Text`, `TextInput`, `Image`, gesture recognizers, animations). The files of the kit hold no native code. A component can depend on an npm package that has native code: the package is in the `dependencies` of its registry item, and `nitro-ui-kit add` installs it. `AppBar` depends on `nitro-ui-navigation` this way. When a component needs something NitroUI does not expose, it does not have to wait for NitroUI if a package provides it.
- **Small, composable pieces.** Higher-level components are built from lower-level kit items (for example, `Button` uses `Pressable` and `Icon`). The CLI installs those dependencies with the component.

## Distribution

The kit is copied into the app, not published as an npm package:

- Users can change every line to fit their design.
- Breaking changes in the kit do not break existing apps.
- Third-party registries use the same format and the same CLI.

Only the CLI (`packages/registry`) is published to npm, as `nitro-ui-kit`. Registry items are served as JSON.

The CLI version follows NitroUI: major and minor match the NitroUI version the kit targets (`0.8.x` for NitroUI `0.8`). Patch releases are the kit's own.

## Repository layout

| Path                | Role                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `packages/registry` | CLI: `init` an app, `add` items from a registry, resolve item dependencies. Published to npm.     |
| `packages/kit`      | Default registry content: `components/`, `hooks/`, `theme/`, `skills/`. Built into registry JSON. |
| `apps/demo`         | NitroUI app with one screen per component. Each component is checked there on iOS and Android.    |
| `apps/example`      | Shelfmark, an example NitroUI app built with the kit components.                                  |
| `apps/docs`         | Documentation site (Fumadocs + Astro): install guide and one page per component.                  |

## Context files

| File                           | Content                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| [registry.md](registry.md)     | Registries, registry item format, CLI usage.                                               |
| [components.md](components.md) | Conventions of the components: names, props, callbacks, layers.                            |
| [feature.md](feature.md)       | Feature scope: registry and CLI, components, demo app, example app, docs site, later work. |

## Tracking

- One ticket = one GitHub issue.
- Each feature area is a parent issue (epic). Its tasks are sub-issues.
