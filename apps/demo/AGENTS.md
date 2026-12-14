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

| Path                    | Content                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `src/lib/ui`            | The kit components, copied by `nitro-ui-kit add`. Do not edit them here: change `packages/kit`. |
| `src/lib/theme`         | The kit theme, copied by `nitro-ui-kit init`.                                                   |
| `src/routes`            | `route-names.ts` (one constant per route), `types.ts`, `Routes.tsx` (the root stack).           |
| `src/screens`           | `HomeScreen.tsx`, and one `<Component>Screen.tsx` per component.                                |
| `src/features/catalog`  | The list of Home: the sections and the components in them.                                      |
| `src/components`        | Parts of the screens: `atoms/Row`, `atoms/Frame`, `molecules/Example`, `organisms/DemoScreen`.  |
| `src/hooks/usePressLog` | What the last press of an example did, for its result line.                                     |
| `src/assets`            | Icons (an SF Symbol on iOS, a bundled SVG on Android) and images, with their `SOURCES.md`.      |

Imports are relative. Every style value comes from the theme tokens (`spacing`, `radius`, `sizes`, `useTheme()`), never a written color.

## Add the screen of a new component

When a component is added to `packages/kit/registry.json`:

1. Copy it into the app with the CLI from source and the built registry, as the README says: `bun run registry:build`, serve `apps/docs/public`, and in `apps/demo` run `node ../../packages/registry/src/index.ts add --yes <item>` with `"registry"` of `nitro-ui-kit.config.json` set to the served URL. Put the public URL back after. Run `bun run format`.
2. Add a route to `src/routes/route-names.ts`, under the section of the component in the docs sidebar (`apps/docs/content/docs/(components)/components/meta.json`).
3. Write `src/screens/<Component>Screen.tsx`: a `DemoScreen` with the component name and one sentence, then one `Example` per variant, size and state the props allow, each with a `caption` that names the props as they are written. Read the component source first: show no prop it does not have. When the component reacts to a press, give the `Example` a `result` that says what the press did (`usePressLog`, or the selected value).
4. Register the screen in `src/routes/Routes.tsx`, and add it to its section in `src/features/catalog/utils/catalog.ts`, in the order of the docs sidebar.
5. Run `bun run typecheck` and `bun run format:check` from the repository root.
6. Open the screen on iOS and on Android, in light and in dark, and press everything. The component is finished when this check is done on both platforms.
