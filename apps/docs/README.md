# docs

The documentation site of nitro-ui-kit, built with [Fumadocs](https://fumadocs.dev) on Astro. It also serves the registry: the built items are at `/r/<name>.json`.

Run the commands from the repository root.

```bash
bun run docs dev         # start the site on a local server
bun run registry:build   # build the registry items into apps/docs/public/r
bun run docs build       # build the site into apps/docs/dist
bun run docs deploy      # build the registry and the site, then deploy to Cloudflare
```

The site is at [nitro-ui-kit.dev](https://nitro-ui-kit.dev). The [Deploy docs workflow](../../.github/workflows/deploy-docs.yml) deploys it on every merge to `main` that changes `apps/docs`, `packages/kit` or `packages/registry`, and can be started by hand from the Actions tab. It reads the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` of the repository. `bun run docs deploy` still deploys from a machine, with the Cloudflare account of `wrangler login`.

The conventions for writing pages are in [AGENTS.md](AGENTS.md).
