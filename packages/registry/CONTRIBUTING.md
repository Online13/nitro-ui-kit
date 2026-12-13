# Contributing to the nitro-ui-kit CLI

This file is for the people who work on the CLI. To use it, see the [README](./README.md).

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

The first version, `0.6.0`, was published by hand with `npm publish`, before the workflow existed on `main`: npm sets a trusted publisher on a package that exists. The workflow then found the version on npm and only pushed the tag.
