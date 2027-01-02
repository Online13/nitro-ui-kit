# nitro-ui-kit: registry and CLI

## Registries

- The CLI reads the default kit registry, served as static JSON by the docs site (`apps/docs`) at `https://nitro-ui-kit.dev/r/<name>.json`.
- The CLI can also read a third-party registry from a URL, as long as it uses the same item format. An app gives each of them a name, in `registries` of its config, as shadcn does. The files of a named registry go to a subfolder of that name, so items of different registries never write the same file. The registry of the `registry` field is the default one: no name, no subfolder.
- The app keeps no list of the items it installed: the folder of a file says which registry it came from.
- A public GitHub repository can be a registry, so anyone can publish one without serving JSON.

### GitHub repositories

The address of a GitHub registry is `owner/repo`, in `registry`, in `registries` and in `init --registry`. The address of one of its items is `owner/repo/<name>`, in `add`.

- `registry.json`, the [source index](#registry-format), is at the root of the repository, with the files it lists. There are no built items: the CLI makes them from the sources. The source index serves as the catalog.
- The CLI reads the default branch. `git ls-remote` gives the SHA of its last commit, and every file is read at that commit on `raw.githubusercontent.com`. Reading the branch itself could give an old file: GitHub caches it for 5 minutes. Without Git, the command stops and says to install it. shadcn does the same.
- No credentials are used. A private repository, a missing one and one without `registry.json` at its root give the same error.
- No build has checked the registry. Reading it checks the schema and the names of the items. `add` then checks the items it copies, with the code of the build: each file exists, each `@kit/*` import resolves. An error stops it before any write.
- A bare name in `registryDependencies` is an item of the same repository. An entry cannot be `owner/repo/<name>`.
- Inside the CLI, the registry is the URL `github://owner/repo`, in lowercase, and its item `card` is `github://owner/repo/card.json`. The fetch given to the commands (`src/github.ts`) answers these URLs as a server of built items would, so the commands treat both kinds of registry alike. These URLs are never shown or written.
- Later (not in scope yet): choosing a branch, a tag or a commit; private repositories.

## Registry format

The format follows shadcn/ui, reduced to what a NitroUI kit needs. There are two levels:

- **Source index** (`packages/kit/registry.json`): written by hand, lists every item. Files are paths, without content.
- **Built items** (`apps/docs/public/r/<name>.json`): one JSON per item, produced by the build step (`bun run registry:build` at the repository root). Same shape as an index item, with each file's source inlined in `content`. This is what the CLI downloads.

The build step stops with an error, and writes nothing, when an item does not match the schema, two items share a name, a file does not exist, `registryDependencies` name an unknown item or form a cycle, an item is named `index`, or a `@kit/*` import does not resolve to a file of the item itself, of one of its `registryDependencies` (by name or by URL) or of the [theme](#theme), or resolves in two of them when one is listed by URL. The build fetches the items listed by URL to know their files.

The build also writes the catalog of the registry, `index.json`: its `name`, its `homepage`, and the items without the `content` of their files. `add` reads the name from it.

Source index:

```json
{
  "name": "nitro-ui-kit",
  "homepage": "https://nitro-ui-kit.dev",
  "items": [
    {
      "name": "button",
      "type": "component",
      "title": "Button",
      "description": "Action button with variants and sizes.",
      "files": [{ "path": "components/button.tsx", "type": "component" }],
      "dependencies": [],
      "registryDependencies": ["pressable", "icon"]
    }
  ]
}
```

Built item (`r/button.json`):

```json
{
  "name": "button",
  "type": "component",
  "title": "Button",
  "description": "Action button with variants and sizes.",
  "files": [
    {
      "path": "components/button.tsx",
      "type": "component",
      "content": "import { Pressable } from \"@kit/components/pressable\"\n..."
    }
  ],
  "dependencies": [],
  "registryDependencies": ["pressable", "icon"]
}
```

| Field                  | Required | Meaning                                                                                                                                                                                            |
| ---------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                 | yes      | Item id, kebab-case. Used in `nitro-ui-kit add <name>`.                                                                                                                                            |
| `type`                 | yes      | `component`, `hook` or `theme`.                                                                                                                                                                    |
| `title`                | yes      | Display name.                                                                                                                                                                                      |
| `description`          | yes      | One-line summary.                                                                                                                                                                                  |
| `files[]`              | yes      | `path`, and `type` (`component`, `hook` or `theme`), which picks the target folder from the config. Built items add `content`.                                                                     |
| `dependencies`         | no       | npm packages, with an optional version: exact, `^` `~` `x` range or tag (`name@1.0.2`, `name@^1.2.0`, `name@latest`).                                                                              |
| `peerDependencies`     | no       | npm packages the app must have, each with the semver range that works: `{ "nitro-ui-renderer": "0.8.x" }`. Never installed, see [Check the versions of the app](#2-check-the-versions-of-the-app). |
| `registryDependencies` | no       | Other items: a bare name (same registry) or a URL to a built item.                                                                                                                                 |

The index also accepts `peerDependencies`, for all its items: the build copies them into each built item, since `add` fetches an item alone. The range of an item wins over the one of the index. The kit sets the NitroUI version it targets there, once.

A file `path` starts with the folder of its type (`components/`, `hooks/` or `theme/`), uses `/` separators (no `\`), and must not be absolute or contain `..`, an empty segment or a `.` segment. A registry can then never write outside the target folders.

## Theme

The kit theme holds the tokens every component reads. It is a registry item like the others, with three differences:

- Its item `type` and file `type` are `theme`, so its files go to their own target folder, `folders.theme` in the config.
- Its name is `theme`, and its files live in `packages/kit/theme/`. Components import it with the `@kit/theme/<file>` prefix (see [Rewrite imports](#5-rewrite-imports)).
- `nitro-ui-kit init` always adds it. A theme file that already exists with other content asks before it is overwritten; `init --yes` keeps it, and lists it as kept. `nitro-ui-kit add theme` replaces it, like any item named on the command line.
- Components do not list it in `registryDependencies`, so adding a component never asks to overwrite a theme the app has customized. The build step accepts `@kit/theme/*` imports without that entry.

## CLI runtime

- The CLI runs on Node, so it works with every package manager: `npx nitro-ui-kit`, `pnpm dlx nitro-ui-kit`, `yarn dlx nitro-ui-kit`, `bunx nitro-ui-kit`. The CLI source uses no Bun-only APIs.
- Prompts and terminal output use [`@clack/prompts`](https://www.npmjs.com/package/@clack/prompts), for an experience like framework CLIs.

## CLI usage

The CLI binary is `nitro-ui-kit`. In a NitroUI app, the user runs:

```bash
# Set up the kit: writes the config (target folders), adds the theme and the instructions for coding agents
nitro-ui-kit init

# Add a component from the default registry
nitro-ui-kit add button

# Add several items at once
nitro-ui-kit add button chip input

# Check the components and hooks to add in a list
nitro-ui-kit add

# Add an item from a third-party registry
nitro-ui-kit add https://registry.example.com/r/card.json

# Add an item from a public GitHub repository
nitro-ui-kit add acme/ui/card

# List the registries of the app, their items and which are installed
nitro-ui-kit info
nitro-ui-kit info --json

# List the installed items that differ from their registry
nitro-ui-kit diff
```

- `init` writes `nitro-ui-kit.config.json` at the app root, then adds the [theme](#theme) to `folders.theme`. The config is written before the theme is fetched: when the fetch fails, the config stays, and running `init` again is enough.
- Last, `init` writes a block of instructions for coding agents in `AGENTS.md` at the app root, between the markers `<!-- nitro-ui-kit:start -->` and `<!-- nitro-ui-kit:end -->`: the alpha notice, the folders of the config, how to add a component, the rules of the kit. It asks first; `--yes` writes it without the question, and `--no-agents` refuses it. An existing `AGENTS.md` is never replaced: the block is added at the end, or what is between the markers is replaced. A `CLAUDE.md` that exists and does not name `AGENTS.md` gets a block with the line `@AGENTS.md`; `init` never creates `CLAUDE.md`.
- `init` asks questions. Without a terminal (stdin and stdout) and without `--yes`, it stops with an error and writes nothing.
- `add` also copies the kit items the component is built on. For example, `nitro-ui-kit add button` also adds `pressable` and `icon`.
- If a file of a named item already exists, `add` asks before overwriting it. An existing file of an item added only as a dependency is kept as it is.
- `add` installs the item's npm dependencies with the package manager it detects in the app.
- `add` without an argument fetches the catalog of the registry of the config, `index.json`, and lists its components and hooks in a `multiselect` of `@clack/prompts`, in the order of the catalog. The theme is not listed. An installed item, found as `info` finds it, is marked `(installed)`. At least one item must be checked; `a` checks every item, and Enter adds the checked items as `add <item...>` does, with their dependencies. The registries of `registries` are not listed. A catalog that cannot be read stops the command before the list. Without a terminal (stdin and stdout), or with `--yes`, it stops with the error `Name at least one item: nitro-ui-kit add <item...>` before it reads the config. `--dry-run` and `--diff` work after the list.
- `info` needs the config, takes no arguments and writes nothing. It lists the registry of `registry`, then those of `registries`, in the order of the config. For each one it fetches the catalog, `index.json`, and lists its items. An item is installed when every file exists at its target path, in the subfolder of its registry for a named registry: the app keeps no list of what it installed. A catalog that cannot be read (network, HTTP error, invalid JSON, not a catalog) is listed as the `error` of its registry, and the command still exits with code 0. It does not compare installed files with the registry.
- `info --json` prints JSON only on stdout: `version` (of the CLI), `config` (`registries` is `{}` when there are none), and `registries`, each with `name` (`null` for the registry of `registry`), `url`, `title` and `homepage` (from the catalog, `homepage` is `null` when it has none) or `error`, and `items`. Each item has `name` (the name to give to `add`: `button`, `acme/card`), `type`, `title`, `description`, `installed`, `files` (target paths from the app root) and `registryDependencies` (names to give to `add`, like `name`; a URL stays a URL; `[]` when none).
- `diff` needs the config, takes no arguments and writes nothing. It takes the items `info` finds installed, resolves them with the items they are built on, and compares each of their files with the file of the registry, with the imports rewritten, through the comparison module (see [Comparing files](#comparing-files)). An item differs when one of its files does. For each one it lists the installed items that name it in `registryDependencies`. Nothing is recorded when `add` copies a file, so `diff` cannot tell whether the app, a formatter or the registry changed the file, and says so. A registry that cannot be read is an error of that registry, and the exit code is 0 with or without differences. `diff --json` prints `items` (`name`, `changed`, `files` with `path` and `changed`, `usedBy`) and `errors` (`registry`, `null` for the registry of the config, `url`, `error`).

## Config file

`nitro-ui-kit init` asks for the target folders and writes `nitro-ui-kit.config.json` at the app root:

```json
{
  "registry": "https://nitro-ui-kit.dev/r",
  "folders": {
    "component": "src/components/ui",
    "hook": "src/hooks",
    "theme": "src/theme"
  }
}
```

| Field | Required | Meaning |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `registry` | no | Base URL of the default registry, or a [GitHub repository](#github-repositories), `owner/repo`. `add <name>` fetches `<registry>/<name>.json`. Defaults to `https://nitro-ui-kit.dev/r`. Point it at a local docs server to test registry changes. |
| `folders` | yes | Target folder for each file type, relative to the app root and inside it (no `..`). One key per file type (`component`, `hook`, `theme`), all three required. `init` proposes `src/components/ui`, `src/hooks`, `src/theme`. |
| `registries` | no | The other registries of the app: a kebab-case name for each URL or GitHub repository. `add` writes it. An existing config without it works as before. |
| `alias` | no | One import alias and the folder it stands for, relative to the app root: `{ "@": "src" }`. Without it, the imports are relative. See [Import alias](#import-alias). |

When the config already exists:

- `nitro-ui-kit init` asks whether to overwrite it. Yes asks the folders again; No keeps it.
- `nitro-ui-kit init --yes` keeps a valid config as it is, folders and registry included. It writes the default folders only when there is no config or it is invalid.
- An invalid config: `nitro-ui-kit init` prints why it is not valid and asks whether to replace it. Yes asks the folders and writes a new config. No keeps the file and stops the command, with nothing written. `nitro-ui-kit init --yes` replaces it with the default folders.
- A replaced invalid config keeps its `registry` when that field is a valid URL, else the default registry is written. `--registry` wins in both cases.

`nitro-ui-kit init --registry <url>` sets the `registry` written to the config, so an app can start on a local or third-party registry without editing the file. The value is validated like the `registry` field (an http or https URL, or `owner/repo`). An explicit `--registry` replaces the registry of an existing config, whether the config is kept or overwritten; without the flag, the existing registry is kept, else the default.

### Import alias

The imports the CLI writes are relative by default: they work in every app without any setting. An app can ask for an alias with `alias`, one name and the folder it stands for: `{ "@": "src" }`.

- An import between two target folders uses it: `@/theme/theme`. An import inside one target folder stays relative, with the subfolders of the named registries: `./pressable`, `../text`. So does an import of a file outside the folder of the alias.
- `add`, `--dry-run`, `--diff` and `init` check, before any write, that the `paths` of the app's `tsconfig.json` map `<alias>/*` to the same folder. They follow `extends` and `references`, and accept comments. If it is not mapped, they stop and print the lines to add. The CLI never edits `tsconfig.json`.
- `init` does not ask for the alias, and keeps the one of a valid config, also when it overwrites the config.
- `diff` compares with the alias. An app that adds the alias later sees its installed files as changed, until it adds them again.

NitroUI does not document path aliases, but its bundler, Rolldown, reads `paths` from `tsconfig.json` by default. With NitroUI 0.8.0, the bundles of an app are the same with an alias and with relative imports: see [#158](https://github.com/Online13/nitro-ui-kit/issues/158).

## How `add` works

`add` resolves everything first, then writes. A network or validation error stops the command before any file changes.

### 1. Resolve items

1. Turn each argument into a URL: a name becomes `<registry>/<name>.json`, `<registry name>/<name>` becomes `<URL of that registry in registries>/<name>.json`, `<owner>/<repo>/<name>` becomes an item of that [GitHub repository](#github-repositories), a URL stays as is.
2. Fetch the item and validate it against the item schema. An invalid item stops the command with its URL and the schema error. So does a fetch with no answer after 30 seconds.
3. Resolve each `registryDependencies` entry the same way, with one difference: a bare name points to the registry of the item that declares it (the folder of that item's URL), not to the configured registry. A third-party item can then depend on items of its own registry.
4. Repeat for every dependency. A set of visited URLs removes duplicates and stops on cycles. The build step rejects cycles in the kit's own registry.

### 2. Check the versions of the app

The registry serves the last version of the kit, whatever the version of the CLI: an app on an older NitroUI would get code made for another one. So `add` compares the `peerDependencies` of every resolved item with the `dependencies` and `devDependencies` of the app's `package.json`. When a package of the app has no version in common with the range of an item, `add` stops, before any write, with both versions and the items. `--dry-run`, `--diff` and `init` make the same check; `init` has then written the config, as when the theme cannot be fetched.

A package the app does not list, a version that is not a semver range (`latest`, `workspace:*`) and an item without `peerDependencies` stop nothing. The CLI versions before this check ignore the field.

There is no registry per NitroUI version: the kit is in alpha, and only the last version is maintained.

### 3. Name the registries

The registry of an item is the folder of its URL. Each resolved item gets the name of its registry: none for the registry of the config, else its key in `registries`.

A registry that is in neither gets a name. `add` proposes the `name` of its catalog, in kebab-case, else a name from its host, and asks. A name that another registry has is refused, and `add` proposes the next free one (`acme-2`). With `--yes`, or without a terminal, the proposed name is taken, and a name that is taken stops the command with nothing written. The new names are written in `registries` before the files.

### 4. Write files

- Each file goes to `folders[file.type]`, keeping the path that follows the type folder. `components/button.tsx` goes to `src/components/ui/button.tsx`. A file of a named registry goes to the subfolder of that name: `src/components/ui/acme/button.tsx`.
- A **requested item** is an item named on the command line, by name or URL. A **dependency item** is resolved only because a requested item lists it in `registryDependencies`, directly or through other items. An item both named and depended on is requested. `init` adds the theme as a requested item.
- Files of a requested item:
  - An existing file that already has the same content is left as it is, without a question ("already up to date").
  - An existing file with other content triggers a prompt: overwrite or skip (default: skip). `--yes` overwrites without asking. Every question is asked before the first write.
  - Without a terminal and without `--yes`, such a file stops the command before any write, with the list of existing files.
- Files of a dependency item: an existing file is kept as it is, whatever its content, with no question, also with `--yes` and without a terminal. Code copied into the app belongs to the app: after the app runs its formatter, the copied files differ from the registry, and adding `chip` must not offer to overwrite `pressable`. The output lists the kept files and says once how to update one: `nitro-ui-kit add <item>`, which makes it a requested item. A file that does not exist is written.
- Checks before any write, for every file that will be written: two files with the same target path, also when they differ only by case, stop the command; so does a target whose folder is a file, or a target that is a folder. A kept file is not written, so it does not fail these checks, except a target path claimed by a kept file and by a file that will be written.

### 5. Rewrite imports

Registry sources import other registry files through a fixed prefix: `@kit/<type folder>/<file>`, without extension. The type folders are `components` (file type `component`), `hooks` (`hook`) and `theme` (`theme`). For example:

```ts
import { Pressable } from '@kit/components/pressable';
import { sizes } from '@kit/theme/theme';
```

- In `packages/kit`, `tsconfig.json` maps `@kit/*` to `./*`, so the sources type-check as they are.
- When writing a file, the CLI replaces every `@kit/...` specifier in `import ... from`, a side-effect `import`, `export ... from` and `import()` with the relative path from the written file to the target file. For example, `@kit/theme/theme` in `src/components/ui/button.tsx` becomes `../../theme/theme`, or `@/theme/theme` with an [alias](#import-alias).
- Other specifiers (`react`, `nitro-ui-core`, npm packages) stay as they are.
- Third-party registries use the same prefix, also to import a file of an item of another registry that they list by URL, such as a kit component. The target is in the folder of the registry that holds the file: the item itself, then the items it lists in `registryDependencies`, in that order. A specifier none of them holds, such as the theme, points to the folders of the default registry.

### 6. Install npm dependencies

1. Collect the `dependencies` of every resolved item into one list.
2. Drop packages already listed in the app's `package.json` (`dependencies` or `devDependencies`), so `add` never changes a version the app chose. When that version does not match the one of the item, `add` warns and goes on: items name an exact version, and a patch apart usually works.
3. Detect the package manager from the nearest lockfile, searching from the app root up to the filesystem root (monorepos keep the lockfile at the root): `bun.lock` or `bun.lockb` uses `bun add`, `pnpm-lock.yaml` uses `pnpm add`, `yarn.lock` uses `yarn add`, `package-lock.json` uses `npm install`. With no lockfile, use `npm install`.
4. Install the remaining packages in one command.

### Dry run

`add --dry-run` and `add --diff` say what `add` would do, and write nothing: no file, no config, no install, no question. `--yes` changes nothing to them. `init` refuses them.

1. Resolve the items and check the versions of the app as `add` does.
2. Name the registries as `add` does, without asking: a registry that has no name gets the name the question would propose (the next free one when it is taken). The output says so, and the config is not written.
3. Decide what `add` would do with each file, with the same function as the write step, so the two never disagree. The checks that stop `add` before a write (same path, blocked target) stop the dry run. Each file is:
   - new: the file does not exist, `add` would write it;
   - up to date: the file has the content of the registry;
   - changed, of a requested item: `add` would ask before it overwrites it, and `--yes` would overwrite it;
   - changed, of a dependency item: `add` would keep it.
4. List the npm packages `add` would install, with the command.

`--diff` also shows, for each changed file of a requested or a dependency item, the lines that differ between the file of the app (`-`) and the file of the registry with its imports rewritten (`+`), with 3 lines of context. A new file is only listed. The lines are coloured only when stdout is a terminal.

### Comparing files

One module, `src/compare.ts`, compares a file of the app with a file of a registry, for the "already up to date" check, `--dry-run` and `--diff`. Two files are the same when their text is the same. The line diff uses the [`diff`](https://www.npmjs.com/package/diff) package of npm, as shadcn does. It is a devDependency, bundled in the CLI by `bun build`, so the published package keeps no `dependencies`.
