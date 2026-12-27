# 1. The architecture of the project

## In one sentence

We write components in `packages/kit`, and a command **copies** them into someone's app.

## The path of a component

```text
packages/kit                 the source code of the components
     |
     |  bun run registry:build
     v
apps/docs/public/r/*.json    the components, one JSON file each
     |
     |  nitro-ui-kit add button      (the CLI: packages/registry)
     v
src/lib/ui/button.tsx        a copy, in the app
     |
     +-- apps/demo           one screen per component
     +-- apps/example        Shelfmark, a real app
     +-- the app of someone else
```

One consequence matters: `apps/demo/src/lib/ui` is a **copy**. Always fix a component in `packages/kit`, then copy it again.

## The parts

| Part                 | Its role                                            | Native code? |
| -------------------- | --------------------------------------------------- | ------------ |
| `packages/kit`       | The components, the theme, the hooks                | No           |
| `packages/registry`  | The CLI: `init`, `add`, `diff`, `info`              | No           |
| `packages/pressable` | Detects the presses of the finger                   | **Yes**      |
| `packages/layer`     | Draws above the app: menus, dialogs, toasts         | **Yes**      |
| `apps/docs`          | The site, and the JSON files that the CLI downloads | No           |
| `apps/demo`          | Where each component is checked on a device         | It is an app |
| `apps/example`       | The proof that the kit is enough for a real app     | It is an app |

## How the components depend on each other

They are built on top of one another:

```text
nitro-ui-pressable (native)        nitro-ui-layer (native)
        |                                  |
    Pressable                    Menu, Dialog, BottomSheet,
        |                          Toast, Snackbar
        |                                  |
  Button, Chip, Checkbox,          Select, ContextMenu
  Switch, Item, Tabs...
        |
    ChipGroup
```

- 15 components use `Pressable` directly. When it breaks, almost everything breaks.
- 15 components use `Text` too, but it has almost no logic.

## Where is the logic?

This decides what to test.

| Group               | Examples                                     | What can break                          |
| ------------------- | -------------------------------------------- | --------------------------------------- |
| Display only        | `Title`, `Avatar`, `Divider`                 | Almost nothing, except the look         |
| A choice            | `ChipGroup`, `Checkbox`, `Tabs`, `Accordion` | The value given to `onChange`           |
| Text                | `Input`, `Textarea`                          | The value, the focus, the keyboard      |
| Above the app       | `Menu`, `Select`, `Dialog`, `BottomSheet`    | Opening and closing, in the right order |
| A queue of messages | `Toast`, `Snackbar`                          | The duration, the order, the closing    |

## What tests what

| Part                                   | Today                | What it needs                  |
| -------------------------------------- | -------------------- | ------------------------------ |
| `packages/registry`                    | Tests, run by the CI | Nothing more                   |
| `packages/kit`                         | **No test**          | Unit tests of the UI           |
| `packages/pressable`, `packages/layer` | **No test**          | End-to-end tests, on a device  |
| `apps/demo`                            | Checked by hand      | The app that these tests drive |
| `apps/example`, `apps/docs`            | Type-check, build    | Nothing for now                |

**To remember: start with `packages/kit`, in the group "A choice".** The logic is simple, and a bug there is easy to understand.

Next: [Read a first UI test](02-first-ui-test.md).
