# nitro-ui-kit

A component kit for NitroUI apps, distributed like shadcn/ui: the `nitro-ui-kit` CLI copies component source code into an app. The design (registry format, CLI behavior, feature scope) is in [docs/context/](docs/context/README.md). Read it before working on the registry, the CLI or the components.

## Layout

| Path                | Role                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `apps/docs`         | Documentation site (Fumadocs + Astro). Also serves the registry JSON. See [apps/docs/AGENTS.md](apps/docs/AGENTS.md). |
| `apps/demo`         | NitroUI app that shows every component on iOS and Android. See [apps/demo/AGENTS.md](apps/demo/AGENTS.md).            |
| `packages/registry` | The `nitro-ui-kit` CLI, published to npm.                                                                             |
| `packages/kit`      | Default registry content: `components/`, `hooks/`, `theme/`, `skills/`.                                               |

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
```

## Conventions

- Use Bun for everything: `bun install`, `bun run`, `bunx`.
- Root scripts call workspaces with `bun run --cwd <path>`, not `bun --filter`. `--filter` breaks interactive terminal output.
- Format with Prettier before committing. The style is semicolons and single quotes.
- Commit messages follow Conventional Commits: `feat`, `fix`, `refactor`, `chore`, `docs`.

## Workflow

Every change starts from a GitHub issue.

1. Create a branch for the issue, linked to it: `gh issue develop <number> --name <branch> --base main`.
2. Open a pull request that summarizes the changes and contains `Closes #<number>`.

The issue body is the specification. When the implementation departs from it, update the issue body to match what was built, and add a comment on the issue that says what changed and why.

New component issues use the [component template](.github/ISSUE_TEMPLATE/component.md).

### Branch names

`<type>/<issue number>-<short-topic>`, for example `feat/12-button-component`.

- `type`: the nature of the work, with the Conventional Commits words: `feat`, `fix`, `refactor`, `chore`, `docs`.
- `issue number`: the issue the branch implements. The issue holds the full context (mockup, criteria, discussion).
- `short-topic`: 2 to 4 words in kebab-case, without articles. A marker, not a full description.
