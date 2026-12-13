import { afterAll, describe, expect, test } from 'bun:test';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import {
  detectPackageManager,
  findWindowsCommand,
  installCommand,
  missingDependencies,
  packageName,
  quoteCmdArgument,
  windowsSpawnPlan,
} from '../src/install.ts';
import type { ResolvedItem } from '../src/resolve.ts';
import {
  buildFixture,
  createApp,
  runCli,
  serveRegistries,
  tempDir,
} from './helpers.ts';

function withDependencies(name: string, dependencies?: string[]): ResolvedItem {
  return {
    url: `https://kit.dev/r/${name}.json`,
    requested: true,
    item: {
      name,
      type: 'component',
      title: name,
      description: name,
      files: [
        { path: `components/${name}.tsx`, type: 'component', content: '' },
      ],
      ...(dependencies && { dependencies }),
    },
  };
}

function appWithPackageJson(manifest: unknown): string {
  const app = tempDir();
  writeFileSync(join(app, 'package.json'), JSON.stringify(manifest));
  return app;
}

describe('packageName', () => {
  test.each([
    ['color', 'color'],
    ['color@4.2.3', 'color'],
    ['@scope/pkg', '@scope/pkg'],
    ['@scope/pkg@^1.0.0', '@scope/pkg'],
  ])('%p is %p', (dependency, name) => {
    expect(packageName(dependency)).toBe(name);
  });
});

describe('missingDependencies', () => {
  const resolved = [
    withDependencies('a', ['color@4.2.3', '@scope/pkg', 'left']),
    withDependencies('b', ['color@3.0.0', 'right@1.0.0']),
    withDependencies('c'),
  ];

  test('collects the dependencies of every item, one entry per package', () => {
    const app = appWithPackageJson({ name: 'app' });
    expect(missingDependencies(resolved, app)).toEqual([
      'color@4.2.3',
      '@scope/pkg',
      'left',
      'right@1.0.0',
    ]);
  });

  test('drops packages already in dependencies or devDependencies', () => {
    const app = appWithPackageJson({
      dependencies: { color: '^1.0.0' },
      devDependencies: { '@scope/pkg': '2.0.0', left: '*' },
    });
    expect(missingDependencies(resolved, app)).toEqual(['right@1.0.0']);
  });

  test('works without a package.json', () => {
    expect(missingDependencies(resolved, tempDir())).toHaveLength(4);
  });
});

describe('detectPackageManager', () => {
  test.each([
    ['bun.lock', 'bun'],
    ['bun.lockb', 'bun'],
    ['pnpm-lock.yaml', 'pnpm'],
    ['yarn.lock', 'yarn'],
    ['package-lock.json', 'npm'],
  ] as const)('%p gives %p', (lockfile, manager) => {
    const app = tempDir();
    writeFileSync(join(app, lockfile), '');
    expect(detectPackageManager(app)).toBe(manager);
  });

  test('finds the lockfile of a parent folder (monorepo)', () => {
    const root = tempDir();
    writeFileSync(join(root, 'pnpm-lock.yaml'), '');
    const app = join(root, 'apps', 'mobile');
    mkdirSync(app, { recursive: true });
    expect(detectPackageManager(app)).toBe('pnpm');
  });

  test('the nearest lockfile wins', () => {
    const root = tempDir();
    writeFileSync(join(root, 'pnpm-lock.yaml'), '');
    const app = join(root, 'app');
    mkdirSync(app);
    writeFileSync(join(app, 'yarn.lock'), '');
    expect(detectPackageManager(app)).toBe('yarn');
  });

  test('npm without a lockfile', () => {
    // Stop at the temp folder: a lockfile above it must not change the result.
    const root = tempDir();
    const app = join(root, 'app');
    mkdirSync(app);
    expect(detectPackageManager(app, root)).toBe('npm');
  });

  test('stops at the given folder', () => {
    const root = tempDir();
    writeFileSync(join(root, 'yarn.lock'), '');
    const app = join(root, 'app');
    mkdirSync(app);
    expect(detectPackageManager(app, app)).toBe('npm');
    expect(detectPackageManager(app, root)).toBe('yarn');
  });
});

describe('installCommand', () => {
  test.each([
    ['bun', 'add'],
    ['pnpm', 'add'],
    ['yarn', 'add'],
    ['npm', 'install'],
  ] as const)('%p uses %p', (manager, verb) => {
    expect(installCommand(manager, ['a', 'b@1.0.0'])).toEqual({
      command: manager,
      args: [verb, 'a', 'b@1.0.0'],
    });
  });
});

/** What cmd.exe does to `^`: drops it and keeps the next character as is. */
const cmdUnescape = (line: string) => line.replace(/\^(.)/g, '$1');

/**
 * How the Windows C runtime reads one quoted argument: inside the quotes, 2n
 * backslashes before a quote give n backslashes, 2n+1 give n and a literal quote.
 */
function crtUnquote(quoted: string): string {
  return quoted
    .slice(1, -1)
    .replace(
      /(\\*)\\"/g,
      (_, slashes: string) => `${slashes.slice(slashes.length / 2)}"`,
    )
    .replace(/(\\+)$/, (slashes: string) => slashes.slice(slashes.length / 2));
}

/** Whether every cmd.exe metacharacter of `line` is escaped with `^`. */
function fullyEscaped(line: string): boolean {
  for (let index = 0; index < line.length; index++) {
    if (line[index] === '^') index++;
    else if (/[()\][%!^"`<>&|;, *?]/.test(line[index]!)) return false;
  }
  return true;
}

describe('quoteCmdArgument', () => {
  test('escapes ^ so cmd.exe keeps it', () => {
    expect(quoteCmdArgument('react@^18.0.0', false)).toBe('^"react@^^18.0.0^"');
    expect(quoteCmdArgument('react@^18.0.0', true)).toBe(
      '^^^"react@^^^^18.0.0^^^"',
    );
  });

  const hostile = [
    'react@^18.0.0',
    'bar@1|whoami',
    'baz@$(id)',
    'foo@>=1',
    'a&calc',
    'x;y',
    '%PATH%',
    '!VAR!',
    'a b',
    'say"hi',
    'end\\',
    'back\\"slash',
  ];

  test.each(hostile)(
    '%p reaches a .cmd shim unchanged and inert',
    (argument) => {
      const line = quoteCmdArgument(argument, true);
      // cmd.exe parses the line, then the shim's batch file parses it again:
      // each parse sees every metacharacter escaped.
      expect(fullyEscaped(line)).toBe(true);
      expect(fullyEscaped(cmdUnescape(line))).toBe(true);
      // What is left is one argument quoted for the C runtime.
      const quoted = cmdUnescape(cmdUnescape(line));
      expect(quoted.startsWith('"') && quoted.endsWith('"')).toBe(true);
      const inner = quoted.slice(1, -1);
      // Read back by the C runtime, it gives the argument.
      expect(crtUnquote(quoted)).toBe(argument);
    },
  );

  test.each(hostile)('%p reaches an .exe unchanged and inert', (argument) => {
    const line = quoteCmdArgument(argument, false);
    expect(fullyEscaped(line)).toBe(true);
    expect(cmdUnescape(line).startsWith('"')).toBe(true);
  });
});

describe('windowsSpawnPlan', () => {
  const env = {
    PATH: 'C:\\Tools;C:\\Program Files\\nodejs',
    PATHEXT: '.COM;.EXE;.BAT;.CMD',
    ComSpec: 'C:\\Windows\\system32\\cmd.exe',
  };
  const files = new Set([
    'C:\\Program Files\\nodejs\\npm.cmd',
    'C:\\Tools\\bun.exe',
  ]);
  const exists = (path: string) => files.has(path);

  test('finds a command with PATH and PATHEXT', () => {
    expect(findWindowsCommand('npm', env, exists)).toBe(
      'C:\\Program Files\\nodejs\\npm.cmd',
    );
    expect(findWindowsCommand('bun', env, exists)).toBe('C:\\Tools\\bun.exe');
    expect(findWindowsCommand('yarn', env, exists)).toBeUndefined();
  });

  test('a .cmd shim runs through cmd.exe with an escaped, verbatim line', () => {
    const plan = windowsSpawnPlan(
      { command: 'npm', args: ['install', 'react@^18.0.0', 'bar@1|whoami'] },
      env,
      exists,
    );
    expect(plan).toEqual({
      file: 'C:\\Windows\\system32\\cmd.exe',
      args: [
        '/d',
        '/s',
        '/c',
        '"C:\\Program^ Files\\nodejs\\npm.cmd ^^^"install^^^" ^^^"react@^^^^18.0.0^^^" ^^^"bar@1^^^|whoami^^^""',
      ],
      windowsVerbatimArguments: true,
    });
  });

  test('an .exe starts directly, without cmd.exe', () => {
    expect(
      windowsSpawnPlan({ command: 'bun', args: ['add', 'a@^1'] }, env, exists),
    ).toEqual({
      file: 'C:\\Tools\\bun.exe',
      args: ['add', 'a@^1'],
      windowsVerbatimArguments: false,
    });
  });
});

describe('nitro-ui-kit add (install)', () => {
  const server = serveRegistries({ '/r': buildFixture('kit') });
  const registry = `${server.url.origin}/r`;
  afterAll(() => server.stop());

  /** Fake package managers that record their arguments in `log`, first on the PATH. */
  function fakePackageManagers(exitCode = 0) {
    const bin = tempDir();
    const log = join(bin, 'calls.log');
    for (const manager of ['bun', 'pnpm', 'yarn', 'npm']) {
      const script = join(bin, manager);
      writeFileSync(
        script,
        `#!/bin/sh\necho "${manager} $* (in $PWD)" >> "${log}"\nexit ${exitCode}\n`,
      );
      chmodSync(script, 0o755);
    }
    const env = { PATH: `${bin}:${process.env.PATH}` };
    const calls = () =>
      existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];
    return { env, calls };
  }

  test('installs the missing dependencies in one command', async () => {
    // A lockfile in the app, so a lockfile above the temp folder does not matter.
    const app = createApp(registry, undefined, {});
    writeFileSync(join(app, 'package-lock.json'), '{}');
    const { env, calls } = fakePackageManagers();
    const result = await runCli(['add', 'button'], { cwd: app, env });
    expect(result.status).toBe(0);
    expect(result.output).toContain(
      'Installing dependencies: npm install fixture-color@1.0.0',
    );
    expect(calls()).toEqual([`npm install fixture-color@1.0.0 (in ${app})`]);
  });

  test('uses the package manager of the lockfile', async () => {
    const app = createApp(registry, undefined, {});
    writeFileSync(join(app, 'bun.lock'), '');
    const { env, calls } = fakePackageManagers();
    await runCli(['add', 'button'], { cwd: app, env });
    expect(calls()).toEqual([`bun add fixture-color@1.0.0 (in ${app})`]);
  });

  test('installs nothing when the app already lists the package', async () => {
    const app = createApp(registry, undefined, { 'fixture-color': '0.9.0' });
    const { env, calls } = fakePackageManagers();
    const result = await runCli(['add', 'button'], { cwd: app, env });
    expect(result.status).toBe(0);
    expect(result.output).not.toContain('Installing');
    expect(calls()).toEqual([]);
  });

  test('a failed install stops with the command', async () => {
    const app = createApp(registry, undefined, {});
    writeFileSync(join(app, 'package-lock.json'), '{}');
    const { env } = fakePackageManagers(1);
    const result = await runCli(['add', 'button'], { cwd: app, env });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      'npm install fixture-color@1.0.0 exited with code 1.',
    );
  });
});
