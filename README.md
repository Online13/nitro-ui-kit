# nitro-ui-kit

A component kit for [NitroUI](https://nitro-ui.com) apps. Like shadcn/ui, the `nitro-ui-kit` CLI copies component source code into your app, and your app owns that code from then on. The kit is in alpha, like NitroUI.

## Repository layout

| Path                | Role                                                                  |
| ------------------- | --------------------------------------------------------------------- |
| `apps/docs`         | Documentation site (Fumadocs + Astro). Also serves the registry JSON. |
| `apps/demo`         | NitroUI app that shows every component on iOS and Android.            |
| `packages/registry` | The `nitro-ui-kit` CLI, published to npm.                             |
| `packages/kit`      | Default registry content: components, hooks, theme, skills.           |

## Commands

```bash
bun install            # install dependencies
bun run docs dev       # start the docs site
bun run demo start     # start the demo app
bun run registry:build # build the registry JSON served by the docs site
bun run typecheck      # type-check every workspace
bun run format         # format the repository with Prettier
bun run format:check   # check formatting without writing
```

## License

[MIT](LICENSE)
