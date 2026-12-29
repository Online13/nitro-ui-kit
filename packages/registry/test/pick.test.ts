import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from '../src/cli.ts';
import {
  buildFixture,
  createApp,
  folderFetch,
  scriptedPrompter,
} from './helpers.ts';

const KIT = 'https://kit.test/r';
const kit = buildFixture('kit');
const fetch = folderFetch(kit, KIT);
const QUESTION = 'Which items do you want to add? Press a to check them all.';

const exists = (app: string, path: string) => existsSync(join(app, path));

describe('add without an item', () => {
  test('lists the components and the hooks of the registry, and marks the installed ones', async () => {
    const app = createApp(KIT);
    mkdirSync(join(app, 'src/components/ui'), { recursive: true });
    writeFileSync(join(app, 'src/components/ui/text.tsx'), 'export {};\n');
    const prompter = scriptedPrompter([['use-press']]);

    expect(await run(['add'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked).toEqual([QUESTION]);
    // The theme is not listed.
    expect(prompter.choices[0]).toEqual([
      { value: 'use-press', label: 'use-press' },
      { value: 'pressable', label: 'pressable' },
      { value: 'text', label: 'text (installed)' },
      { value: 'button', label: 'button' },
    ]);
  });

  test('adds the checked items with their dependencies, and only them', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter([['pressable', 'text']]);

    expect(await run(['add'], { cwd: app, prompter, fetch })).toBe(0);
    expect(exists(app, 'src/components/ui/pressable.tsx')).toBe(true);
    expect(exists(app, 'src/components/ui/text.tsx')).toBe(true);
    // A dependency of pressable.
    expect(exists(app, 'src/hooks/use-press.ts')).toBe(true);
    expect(exists(app, 'src/components/ui/button.tsx')).toBe(false);
  });

  test('with --dry-run, lists the items and writes nothing', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter([['button']]);

    expect(await run(['add', '--dry-run'], { cwd: app, prompter, fetch })).toBe(
      0,
    );
    expect(prompter.asked).toEqual([QUESTION]);
    expect(exists(app, 'src/components/ui/button.tsx')).toBe(false);
  });

  test.each([
    ['without a terminal', [], false],
    ['with --yes', ['--yes'], true],
  ])('stops %s, before it asks anything', async (_, options, interactive) => {
    const app = createApp(KIT);
    const prompter = { ...scriptedPrompter([]), interactive };

    expect(await run(['add', ...options], { cwd: app, prompter, fetch })).toBe(
      1,
    );
    expect(prompter.asked).toEqual([]);
    expect(exists(app, 'src/components/ui')).toBe(false);
  });

  test('stops when the catalog of the registry cannot be read', async () => {
    const app = createApp('https://missing.test/r');
    const prompter = scriptedPrompter([]);

    expect(await run(['add'], { cwd: app, prompter, fetch })).toBe(1);
    expect(prompter.asked).toEqual([]);
  });
});
