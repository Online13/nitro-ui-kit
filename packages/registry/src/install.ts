import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CliError } from './errors.ts';
import type { ResolvedItem } from './resolve.ts';

export type PackageManager = 'bun' | 'pnpm' | 'yarn' | 'npm';

/** Lockfiles, in the order they are checked in each folder. */
const LOCKFILES: [string, PackageManager][] = [
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
];

/** Package name of a dependency: `@scope/pkg@1.0.2` gives `@scope/pkg`. */
export function packageName(dependency: string): string {
  const at = dependency.indexOf('@', 1);
  return at === -1 ? dependency : dependency.slice(0, at);
}

/**
 * The `dependencies` of every resolved item, in one list, without the packages the
 * app already lists in its `package.json` (`dependencies` or `devDependencies`), so
 * a version the app chose never changes. One entry per package: the first wins.
 */
export function missingDependencies(
  resolved: ResolvedItem[],
  cwd: string,
): string[] {
  const declared = declaredPackages(cwd);
  const seen = new Set<string>();
  const missing: string[] = [];
  for (const { item } of resolved) {
    for (const dependency of item.dependencies ?? []) {
      const name = packageName(dependency);
      if (declared.has(name) || seen.has(name)) continue;
      seen.add(name);
      missing.push(dependency);
    }
  }
  return missing;
}

function declaredPackages(cwd: string): Set<string> {
  let manifest: Record<string, unknown>;
  try {
    manifest = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  } catch {
    return new Set();
  }
  return new Set(
    ['dependencies', 'devDependencies'].flatMap((field) => {
      const value = manifest[field];
      return value && typeof value === 'object' ? Object.keys(value) : [];
    }),
  );
}

/**
 * Package manager of the nearest lockfile, searching from `cwd` up to the
 * filesystem root (monorepos keep the lockfile at the root). `npm` without one.
 */
export function detectPackageManager(cwd: string): PackageManager {
  let folder = resolve(cwd);
  while (true) {
    for (const [lockfile, manager] of LOCKFILES) {
      if (existsSync(join(folder, lockfile))) return manager;
    }
    const parent = dirname(folder);
    if (parent === folder) return 'npm';
    folder = parent;
  }
}

export function installCommand(
  manager: PackageManager,
  packages: string[],
): { command: string; args: string[] } {
  const verb = manager === 'npm' ? 'install' : 'add';
  return { command: manager, args: [verb, ...packages] };
}

/** Runs the install command in `cwd`, with its output in the terminal. */
export function runInstall(
  { command, args }: { command: string; args: string[] },
  cwd: string,
): Promise<void> {
  const shown = [command, ...args].join(' ');
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      // Package managers are `.cmd` scripts on Windows, which need a shell.
      // Dependencies are validated npm package names, so they are safe in one.
      shell: process.platform === 'win32',
    });
    child.on('error', (error) =>
      reject(new CliError(`Could not run ${shown}: ${error.message}`)),
    );
    child.on('close', (code) => {
      if (code === 0) resolve();
      else {
        reject(
          new CliError(
            `${shown} exited with code ${code}. The files are written; install the dependencies yourself.`,
          ),
        );
      }
    });
  });
}
