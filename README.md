<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg" />
    <img src=".github/assets/logo-light.svg" alt="nitro-ui-kit logo" width="96" height="96" />
  </picture>
</p>

<h1 align="center">nitro-ui-kit</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/nitro-ui-kit"><img src="https://img.shields.io/npm/v/nitro-ui-kit" alt="npm" /></a>
</p>

Components and a theme for [NitroUI](https://nitro-ui.com) apps. You don't install them as a package: the `nitro-ui-kit` CLI copies their source code into your app, the way shadcn/ui does, and your app owns that code.

[Documentation](https://nitro-ui-kit.dev/docs) · [Components](https://nitro-ui-kit.dev/docs/components) · [npm](https://www.npmjs.com/package/nitro-ui-kit)

> nitro-ui-kit is in alpha, like NitroUI. The CLI, the registry format and the components can change in breaking ways between releases. Version `0.7.x` targets NitroUI `0.7`.

## Quick start

In the root folder of a NitroUI app, with Node 22 or later:

```bash
npx nitro-ui-kit init        # write nitro-ui-kit.config.json, add the kit theme and AGENTS.md
npx nitro-ui-kit add button  # copy button.tsx, and the kit items it is built on
```

Then you import the component like the rest of your code:

```tsx
import { Button, ButtonText } from '../components/ui/button';

<Button onPress={save}>
  <ButtonText>Save</ButtonText>
</Button>;
```

[Getting started](https://nitro-ui-kit.dev/docs/getting-started) goes through these steps. The [CLI](https://nitro-ui-kit.dev/docs/cli) page has every command, option and case.

## Why copy the code

- **You own it.** The components are TypeScript files in your app. To get a new variant, you edit the file.
- **No runtime package.** There is nothing to depend on or to upgrade. A change in the kit reaches your app only when you run `add` again for that component.
- **Built on NitroUI.** Every component is React on NitroUI primitives. The files of the kit hold no native code. A component can depend on an npm package that has native code: the package is in the `dependencies` of its registry item, and `nitro-ui-kit add` installs it. `AppBar` depends on `nitro-ui-navigation` this way.

[Why nitro-ui-kit](https://nitro-ui-kit.dev/docs/why-nitro-ui-kit) says more, and when the kit is not the right fit.

## What is in the kit

| Kind       | Items                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Text       | `base-text`, `text`, `title`                                                                         |
| Actions    | `pressable`, `button`, `icon-button`, `fab`, `chip`, `chip-group`, `segmented-control`               |
| Content    | `card`, `item`, `avatar`, `icon`, `section-header`, `divider`                                        |
| Navigation | `app-bar`, `tabs`                                                                                    |
| Forms      | `input`, `textarea`, `field`, `switch`, `checkbox`, `radio`, `slider`                                |
| Feedback   | `skeleton`, `spinner`, `state-view`, `toast`, `snackbar`                                             |
| Overlays   | `menu`, `context-menu`, `dialog`, `bottom-sheet`                                                     |
| Theme      | `theme`: colors and shadow in light and dark, typography, spacing, radius, sizes, opacity and motion |

The props and examples of each component are under [Components](https://nitro-ui-kit.dev/docs/components). The tokens of the theme are under [Foundations](https://nitro-ui-kit.dev/docs/foundations). To serve your own items, see [Registry](https://nitro-ui-kit.dev/docs/registry).

## Repository layout

| Path                 | Role                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `apps/docs`          | Documentation site (Fumadocs + Astro). Also serves the registry JSON.                                  |
| `apps/demo`          | NitroUI app with one screen per component, checked on iOS and Android.                                 |
| `apps/example`       | Shelfmark, an example NitroUI app built with the kit.                                                  |
| `packages/registry`  | The `nitro-ui-kit` CLI, published to npm.                                                              |
| `packages/kit`       | Default registry content: components, hooks, theme, skills.                                            |
| `packages/pressable` | `nitro-ui-pressable`, published to npm: the native press detection of the kit `Pressable`.             |
| `packages/layer`     | `nitro-ui-layer`, published to npm: native layers above the app, for dialogs, menus and bottom sheets. |

## Contributing

```bash
bun install            # install dependencies
bun run docs dev       # start the docs site
bun run demo start     # start the demo app, one screen per component
bun run example start  # start the example app, Shelfmark
bun run typecheck      # type-check every workspace
bun run format:check   # check formatting
bun test               # run the tests
```

Every change starts from an issue. [CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the conventions and the workflow.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
