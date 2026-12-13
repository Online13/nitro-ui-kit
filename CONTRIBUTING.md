# Contributing to nitro-ui-kit

This file says how to work in this repository: the setup, the commands, the conventions and the workflow. It is the reference for people and for coding agents.

nitro-ui-kit is in alpha, like NitroUI. The CLI, the registry item format and the components can change in breaking ways between releases.

## Before you start

Every change starts from a GitHub issue. Open one, or comment on an existing one, before you write code. A new component issue uses the [component template](.github/ISSUE_TEMPLATE/component.md).

To report a vulnerability, do not open an issue: see [SECURITY.md](SECURITY.md).

## Setup

You need:

- [Bun](https://bun.sh) 1.4 or later. It installs the dependencies and runs every script.
- Node 22 or later, for the CLI and its tests.
- For the demo app, the NitroUI build tools: see [apps/demo/AGENTS.md](apps/demo/AGENTS.md).

```bash
bun install
```

## Layout

| Path                | Role                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `apps/docs`         | Documentation site (Fumadocs + Astro). Also serves the registry JSON. See [apps/docs/AGENTS.md](apps/docs/AGENTS.md). |
| `apps/demo`         | NitroUI app that shows every component on iOS and Android. See [apps/demo/AGENTS.md](apps/demo/AGENTS.md).            |
| `packages/registry` | The `nitro-ui-kit` CLI, published to npm. See its [CONTRIBUTING.md](packages/registry/CONTRIBUTING.md).               |
| `packages/kit`      | Default registry content: `components/`, `hooks/`, `theme/`, `skills/`.                                               |

The design (registry format, CLI behavior, feature scope) is in [docs/context/](docs/context/README.md). Read it before you work on the registry, the CLI or the components.

## Commands

Run them from the repository root.

```bash
bun install
bun run docs <script>     # run a script of apps/docs, for example `bun run docs dev`
bun run demo <script>     # run a script of apps/demo, for example `bun run demo start`
bun run registry:build    # build packages/kit/registry.json into apps/docs/public/r
bun run typecheck         # type-check every workspace
bun run format            # format with Prettier
bun run format:check      # check formatting without writing
bun test                  # run the tests
```

## Conventions

- Use Bun for everything: `bun install`, `bun run`, `bunx`.
- Root scripts call workspaces with `bun run --cwd <path>`, not `bun --filter`. `--filter` breaks interactive terminal output.
- Format with Prettier before committing. The style is semicolons and single quotes.
- Commit messages follow Conventional Commits: `feat`, `fix`, `refactor`, `chore`, `docs`.

## Workflow

1. Create a branch for the issue. With write access, link it to the issue: `gh issue develop <number> --name <branch> --base main`. Without it, fork the repository and create the branch there.
2. Make the change. Before you push, run `bun run typecheck`, `bun run format:check` and `bun test`: the CI runs the same three on every pull request.
3. Open a pull request that summarizes the changes and contains `Closes #<number>`.

The issue body is the specification. When the implementation departs from it, update the issue body to match what was built, and add a comment on the issue that says what changed and why.

### Branch names

`<type>/<issue number>-<short-topic>`, for example `feat/12-button-component`.

- `type`: the nature of the work, with the Conventional Commits words: `feat`, `fix`, `refactor`, `chore`, `docs`.
- `issue number`: the issue the branch implements. The issue holds the full context (mockup, criteria, discussion).
- `short-topic`: 2 to 4 words in kebab-case, without articles. A marker, not a full description.

## Releases

Only the CLI is published. Its release is in [packages/registry/CONTRIBUTING.md](packages/registry/CONTRIBUTING.md#release): set the version, merge to `main`, and the Publish workflow does the rest.
