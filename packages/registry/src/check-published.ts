#!/usr/bin/env node
/**
 * Run by the Deploy docs workflow before it deploys the registry: waits until every
 * version pinned in the `dependencies` of the items is on npm, and fails when one
 * does not arrive. Not part of the published CLI.
 *
 *   node src/check-published.ts [--index <registry.json>] [--timeout <seconds>]
 *
 * As in `build-registry.ts`, a relative path is relative to the repository root.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readJson } from './build.ts';
import { CliError } from './errors.ts';
import { splitPinned, waitForPublished } from './published.ts';
import { parseSourceIndex } from './schema.ts';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

const { values } = parseArgs({
  options: {
    index: { type: 'string', default: 'packages/kit/registry.json' },
    // The publish takes about a minute, and npm shows a version up to a few minutes later.
    timeout: { type: 'string', default: '600' },
  },
});

try {
  const seconds = Number(values.timeout);
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new CliError('--timeout must be a number of seconds.');
  }
  const index = resolve(repoRoot, values.index);
  const { items } = parseSourceIndex(readJson(index), index);
  const { pinned, unpinned } = splitPinned(
    items.flatMap((item) => item.dependencies ?? []),
  );
  if (unpinned.length > 0) {
    console.log(`Not checked, no exact version: ${unpinned.join(', ')}`);
  }
  await waitForPublished(pinned, {
    timeoutMs: seconds * 1000,
    intervalMs: 15_000,
    log: console.log,
  });
  const names = pinned.map(({ name, version }) => `${name}@${version}`);
  console.log(`On npm: ${names.join(', ') || 'no pinned version to check'}`);
} catch (error) {
  console.error(error instanceof CliError ? error.message : error);
  process.exitCode = 1;
}
