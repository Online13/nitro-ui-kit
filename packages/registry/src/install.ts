import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve, win32 } from 'node:path';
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

/** The packages the `package.json` of the app lists (`dependencies`, then `devDependencies`), with their versions. */
export function declaredPackages(cwd: string): Map<string, string> {
  let manifest: Record<string, unknown>;
  try {
    manifest = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  } catch {
    return new Map();
  }
  const declared = new Map<string, string>();
  for (const field of ['dependencies', 'devDependencies']) {
    const value = manifest[field];
    if (!value || typeof value !== 'object') continue;
    for (const [name, version] of Object.entries(value)) {
      if (!declared.has(name)) declared.set(name, String(version));
    }
  }
  return declared;
}

/**
 * Package manager of the nearest lockfile, searching from `cwd` up to the
 * filesystem root (monorepos keep the lockfile at the root), or up to `stopAt`
 * when given. `npm` without one.
 */
export function detectPackageManager(
  cwd: string,
  stopAt?: string,
): PackageManager {
  let folder = resolve(cwd);
  const last = stopAt === undefined ? undefined : resolve(stopAt);
  while (true) {
    for (const [lockfile, manager] of LOCKFILES) {
      if (existsSync(join(folder, lockfile))) return manager;
    }
    const parent = dirname(folder);
    if (folder === last || parent === folder) return 'npm';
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

/** Characters cmd.exe interprets, escaped with `^` (the set cross-spawn uses). */
const CMD_META = /([()\][%!^"`<>&|;, *?])/g;

/**
 * One argument of a command line run by `cmd.exe /d /s /c "..."`. The argument is
 * first quoted for the Windows C runtime (backslashes before a quote or at the end
 * are doubled, quotes escaped), then every cmd.exe metacharacter, quotes and `^`
 * included, is escaped with `^`. A `.cmd` shim (npm, pnpm and yarn on Windows) is
 * a batch file that parses its arguments a second time, so `shim` escapes twice.
 */
export function quoteCmdArgument(argument: string, shim: boolean): string {
  const quoted = `"${argument
    .replace(/(\\*)"/g, '$1$1\\"')
    .replace(/(\\*)$/, '$1$1')}"`;
  const once = quoted.replace(CMD_META, '^$1');
  return shim ? once.replace(CMD_META, '^$1') : once;
}

/**
 * Path of `command` on Windows: the first `PATH` folder that has it with a
 * `PATHEXT` extension (`npm.cmd`, `bun.exe`).
 */
export function findWindowsCommand(
  command: string,
  env: Record<string, string | undefined>,
  exists: (path: string) => boolean = existsSync,
): string | undefined {
  const folders = (env.PATH ?? env.Path ?? '').split(';').filter(Boolean);
  const extensions = (env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD')
    .split(';')
    .filter(Boolean);
  for (const folder of folders) {
    for (const extension of extensions) {
      const path = win32.join(folder, `${command}${extension.toLowerCase()}`);
      if (exists(path)) return path;
    }
  }
  return undefined;
}

export interface SpawnPlan {
  file: string;
  args: string[];
  windowsVerbatimArguments: boolean;
}

/**
 * How to start a package manager on Windows without a shell interpreting its
 * arguments. An `.exe` starts directly, with Node quoting each argument. A `.cmd`
 * shim cannot start on its own: `cmd.exe` runs it, with a command line built here
 * and passed verbatim, every argument quoted and escaped by `quoteCmdArgument`.
 */
export function windowsSpawnPlan(
  { command, args }: { command: string; args: string[] },
  env: Record<string, string | undefined>,
  exists: (path: string) => boolean = existsSync,
): SpawnPlan {
  const path = findWindowsCommand(command, env, exists);
  if (path && /\.(?:exe|com)$/i.test(path)) {
    return { file: path, args, windowsVerbatimArguments: false };
  }
  const line = [
    (path ?? command).replace(CMD_META, '^$1'),
    ...args.map((argument) => quoteCmdArgument(argument, true)),
  ].join(' ');
  return {
    file: env.ComSpec ?? env.COMSPEC ?? 'cmd.exe',
    args: ['/d', '/s', '/c', `"${line}"`],
    windowsVerbatimArguments: true,
  };
}

/** Runs the install command in `cwd`, with its output in the terminal. No shell interprets the arguments. */
export function runInstall(
  { command, args }: { command: string; args: string[] },
  cwd: string,
): Promise<void> {
  const shown = [command, ...args].join(' ');
  const plan =
    process.platform === 'win32'
      ? windowsSpawnPlan({ command, args }, process.env)
      : { file: command, args, windowsVerbatimArguments: false };
  return new Promise((resolve, reject) => {
    const child = spawn(plan.file, plan.args, {
      cwd,
      stdio: 'inherit',
      windowsVerbatimArguments: plan.windowsVerbatimArguments,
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
