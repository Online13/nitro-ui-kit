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
  installCommand,
  missingDependencies,
  packageName,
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
    expect(detectPackageManager(tempDir())).toBe('npm');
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

describe('nui-kit add (install)', () => {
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

  test('installs the missing dependencies with npm when there is no lockfile', async () => {
    const app = createApp(registry, undefined, {});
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
    const { env } = fakePackageManagers(1);
    const result = await runCli(['add', 'button'], { cwd: app, env });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      'npm install fixture-color@1.0.0 exited with code 1.',
    );
  });
});
