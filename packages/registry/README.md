# nitro-ui-kit

The CLI of [nitro-ui-kit](https://github.com/Online13/nitro-ui-kit): it copies component source code into a [NitroUI](https://nitro-ui.com) app, the way shadcn/ui does. The app owns the copied code.

> nitro-ui-kit is in alpha, like NitroUI. Commands, the registry format and the components can change in breaking ways between releases. Version `0.6.x` targets NitroUI `0.6`.

## Usage

The package is `nitro-ui-kit`, and its command is `nui-kit`. Run it in the root of a NitroUI app, with the package runner of your package manager (`npx`, `pnpm dlx`, `yarn dlx` or `bunx`):

```bash
# Write nitro-ui-kit.config.json (target folders) and add the kit theme
npx nitro-ui-kit init

# Start on another registry, for example the docs site served locally
npx nitro-ui-kit init --registry http://localhost:4321/r

# Add items by name, with the kit items they are built on
npx nitro-ui-kit add button chip

# Add an item from another registry
npx nitro-ui-kit add https://registry.example.com/r/card.json
```

| Option             | Meaning                                                                                                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-y, --yes`        | Skip prompts. `init` keeps a valid existing config, or writes the default folders, and keeps the theme files the app already has; `add` overwrites the existing files of the items you name. |
| `--registry <url>` | `init` only: the registry URL written to the config. It replaces the registry of an existing config.                                                                                         |
| `-h, --help`       | Show the help                                                                                                                                                                                |
| `-v, --version`    | Show the version                                                                                                                                                                             |

`init` asks questions: without a terminal and without `--yes`, it stops with an error and writes nothing.

Without `--registry`, `init` keeps the registry of an existing config, else uses `https://nitro-ui-kit.dev/r`. When the config is not valid, `init` says why and asks before it replaces it (`--yes` replaces it); the new config keeps the registry of the old one when that field is a valid URL. `init` then adds the theme from that registry. When a theme file already exists with other content, `init` asks before it overwrites it; `init --yes` keeps it. To replace it with the kit theme: `nui-kit add theme`.

When a file already exists, `add` treats it by item:

- An item you name (by name or URL): a file with other content asks before being overwritten (default: keep it), is overwritten with `--yes`, and stops the command without a terminal and without `--yes`.
- An item added only because another item depends on it: an existing file is kept as it is, without a question, also with `--yes`. The copied code belongs to your app, so `add chip` never overwrites the `pressable.tsx` you formatted or changed. The output lists these kept files; to update one, add its item by name: `nui-kit add pressable`.

`add` rewrites the `@kit/*` imports of the copied files to relative paths, and installs their npm dependencies with the package manager of the app's lockfile. The design is in [docs/context/registry.md](https://github.com/Online13/nitro-ui-kit/blob/main/docs/context/registry.md).

Requires Node 22 or later.

## Development

This package lives in `packages/registry` of the nitro-ui-kit repository. The CLI source runs on Node (22.18 or later runs the TypeScript directly) and uses no Bun-only APIs; the tests use `bun test`.

```bash
node src/index.ts --help   # run the CLI from source
bun test                   # run the tests
bun run build              # bundle the CLI for Node into dist/index.js
```

`test/fixtures/` holds fixture items: throwaway registry items for tests, not the real kit components.

## Release

The package is published to npm as `nitro-ui-kit`, by the [Publish workflow](https://github.com/Online13/nitro-ui-kit/blob/main/.github/workflows/publish.yml). The version follows NitroUI: major and minor match the NitroUI version the kit targets, patch releases are the kit's own.

To release, set `version` in `package.json` and merge it to `main`. The workflow then:

1. Stops when that version is already on npm.
2. Runs `bun install` and `bun test` in `packages/registry`.
3. Runs `npm publish`. The `prepack` script builds `dist/index.js` first, for `npm publish` and `npm pack` alike; the package contains `dist/`, `README.md`, `LICENSE` and `package.json` (`npm pack` then `tar -tzf nitro-ui-kit-<version>.tgz` lists them).
4. Pushes the tag `nitro-ui-kit@<version>` when it does not exist.

The workflow has no npm token: it uses npm [trusted publishing](https://docs.npmjs.com/trusted-publishers/). The package `nitro-ui-kit` on npmjs.com names this repository and `publish.yml` as its trusted publisher, with `npm publish` allowed.

### First release

npm sets a trusted publisher on a package that exists, so the first version is published by hand:

1. From `packages/registry`, on an up-to-date `main`: `bun install`, `bun test`, `npm login`, `npm publish`.
2. On npmjs.com, in the settings of `nitro-ui-kit`, add the trusted publisher: GitHub Actions, user `Online13`, repository `nitro-ui-kit`, workflow `publish.yml`.
3. Run the Publish workflow by hand (Actions, Publish, Run workflow): it skips the publish and pushes the tag.
