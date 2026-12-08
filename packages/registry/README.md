# registry

The `nui-kit` CLI: `init` sets up the kit in a NitroUI app, `add` copies registry items and their dependencies into it. Published to npm as `nui-kit`.

## Development

The CLI runs on Node (22.18 or later, which runs TypeScript directly). Its source uses no Bun-only APIs; tests use `bun test`.

```bash
node src/index.ts --help   # run the CLI from source
bun test                   # run the tests
```

`test/fixtures/` holds fixture items: throwaway registry items for tests, not the real kit components.
