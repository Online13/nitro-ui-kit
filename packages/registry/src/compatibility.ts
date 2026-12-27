import semver from 'semver';
import { shownRegistry, registryOf } from './address.ts';
import { CliError } from './errors.ts';
import { declaredPackages, packageName } from './install.ts';
import type { ResolvedItem } from './resolve.ts';

/**
 * Whether two version ranges have no version in common. `false` when one of them
 * is not a semver range (`latest`, `workspace:*`, a URL): nothing says they do not
 * match. Prereleases count: `0.8.0-beta.1` is in `0.8.x`.
 */
export function rangesConflict(a: string, b: string): boolean {
  if (semver.validRange(a) === null || semver.validRange(b) === null) {
    return false;
  }
  return !semver.intersects(a, b, { includePrerelease: true });
}

/**
 * Stops when the app lists a package in a version that the `peerDependencies` of
 * an item do not accept. A package the app does not list, or lists without a semver
 * range, stops nothing.
 */
export function checkPeerDependencies(
  resolved: ResolvedItem[],
  cwd: string,
): void {
  const declared = declaredPackages(cwd);
  /** The items that have the same conflict, in one line. */
  const conflicts = new Map<string, string[]>();
  for (const { item, url } of resolved) {
    for (const [name, range] of Object.entries(item.peerDependencies ?? {})) {
      const version = declared.get(name);
      if (version === undefined || !rangesConflict(version, range)) continue;
      const conflict = `${name}: the app has ${version}, ${shownRegistry(registryOf(url))} needs ${range}`;
      conflicts.set(conflict, [...(conflicts.get(conflict) ?? []), item.name]);
    }
  }
  if (conflicts.size === 0) return;
  const lines = [...conflicts].map(
    ([conflict, items]) => `- ${conflict} (${items.join(', ')})`,
  );
  throw new CliError(
    `These items are not made for the versions of this app:\n${lines.join('\n')}\nNo item was added. Upgrade these packages in the app, then run the command again.`,
  );
}

/**
 * The `dependencies` that the app already lists in another version, one line each.
 * `add` keeps the version of the app, so this is a warning, not an error: an item
 * names an exact version, and a patch apart usually works.
 */
export function keptVersions(resolved: ResolvedItem[], cwd: string): string[] {
  const declared = declaredPackages(cwd);
  const lines = new Set<string>();
  for (const { item } of resolved) {
    for (const dependency of item.dependencies ?? []) {
      const name = packageName(dependency);
      const wanted = dependency.slice(name.length + 1);
      const version = declared.get(name);
      if (version === undefined || !rangesConflict(version, wanted)) continue;
      lines.add(`${name}: the app has ${version}, the registry uses ${wanted}`);
    }
  }
  return [...lines];
}
