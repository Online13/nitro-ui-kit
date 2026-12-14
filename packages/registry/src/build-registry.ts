#!/usr/bin/env node
/**
 * Registry build step, run from the repository root with `bun run registry:build`.
 * Not part of the published CLI.
 *
 *   node src/build-registry.ts [--index <registry.json>] [--out <folder>]
 *
 * Relative paths are relative to the repository root: `bun run --cwd` runs the
 * script in this package, so the folder the user typed the command in is unknown.
 */
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { buildRegistry, fetchRemoteDependencies } from './build.ts';
import { CliError } from './errors.ts';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

const { values } = parseArgs({
  options: {
    index: { type: 'string', default: 'packages/kit/registry.json' },
    out: { type: 'string', default: 'apps/docs/public/r' },
  },
});

const index = resolve(repoRoot, values.index);
const out = resolve(repoRoot, values.out);

try {
  const remote = await fetchRemoteDependencies(index);
  const items = buildRegistry({ index, out, remote });
  const shown = relative(repoRoot, out);
  console.log(
    `Built ${items.length} items into ${shown.startsWith('..') ? out : shown}`,
  );
} catch (error) {
  console.error(error instanceof CliError ? error.message : error);
  process.exitCode = 1;
}
