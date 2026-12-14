import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import packageJson from '../package.json' with { type: 'json' };
import {
  buildFixture,
  createApp,
  runCli,
  serveRegistries,
  tempDir,
} from './helpers.ts';

const PACKAGE = join(import.meta.dir, '..');
const DIST = join(PACKAGE, packageJson.bin['nitro-ui-kit']);

describe('Node build', () => {
  beforeAll(() => {
    const build = spawnSync(process.execPath, ['run', 'build'], {
      cwd: PACKAGE,
      encoding: 'utf8',
    });
    if (build.status !== 0) throw new Error(build.stderr);
  });

  const server = serveRegistries({ '/r': buildFixture('kit') });
  afterAll(() => server.stop());

  test('the bin is a single executable file for Node', () => {
    expect(readFileSync(DIST, 'utf8').startsWith('#!/usr/bin/env node\n')).toBe(
      true,
    );
    expect(statSync(DIST).mode & 0o111).not.toBe(0);
    expect(packageJson.files).toEqual(['dist']);
  });

  test('bundles its dependencies', () => {
    const source = readFileSync(DIST, 'utf8');
    expect(source).not.toMatch(/from ['"](zod|@clack\/prompts|diff)['"]/);
    expect(packageJson).not.toHaveProperty('dependencies');
  });

  test('prints its version', async () => {
    const result = await runCli(['--version'], { entry: DIST });
    expect(result.stdout.trim()).toBe(packageJson.version);
  });

  test('init then add work from the build', async () => {
    const app = createApp(`${server.url.origin}/r`);
    const init = await runCli(['init', '--yes'], { cwd: app, entry: DIST });
    expect(init.status).toBe(0);
    const add = await runCli(['add', 'button'], { cwd: app, entry: DIST });
    expect(add.status).toBe(0);
    expect(existsSync(join(app, 'src/theme/theme.ts'))).toBe(true);
    expect(
      readFileSync(join(app, 'src/components/ui/button.tsx'), 'utf8'),
    ).toContain("from './pressable'");
  });
});

describe('npm pack', () => {
  test('builds the CLI first, so the tarball has dist/index.js', () => {
    // As in a clean clone: no build yet.
    rmSync(join(PACKAGE, 'dist'), { recursive: true, force: true });
    const out = tempDir();
    const pack = spawnSync('npm', ['pack', '--pack-destination', out], {
      cwd: PACKAGE,
      encoding: 'utf8',
    });
    expect(pack.status).toBe(0);
    // The build prints to stdout too, so read the tarball itself.
    const tarball = join(out, `nitro-ui-kit-${packageJson.version}.tgz`);
    const list = spawnSync('tar', ['-tzf', tarball], { encoding: 'utf8' });
    expect(list.stdout.trim().split('\n').sort()).toEqual([
      'package/LICENSE',
      'package/README.md',
      'package/dist/index.js',
      'package/package.json',
    ]);
    // `npm pack` builds the CLI: slower than the default 5 seconds on a busy CI runner.
  }, 60_000);
});
