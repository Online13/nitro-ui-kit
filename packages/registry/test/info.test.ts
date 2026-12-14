import { afterAll, describe, expect, test } from 'bun:test';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import packageJson from '../package.json' with { type: 'json' };
import { buildRegistry } from '../src/build.ts';
import { CONFIG_FILE } from '../src/config.ts';
import {
  buildFixture,
  createApp,
  DEFAULT_FOLDERS,
  runCli,
  serveRegistries,
  tempDir,
} from './helpers.ts';

/** Writes the sources of a registry in a temp folder, builds it, and returns the folder of the built files. */
function buildRegistryOf(
  name: string,
  items: unknown[],
  files: Record<string, string>,
): string {
  const root = tempDir();
  writeFileSync(join(root, 'registry.json'), JSON.stringify({ name, items }));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const out = join(root, 'r');
  buildRegistry({ index: join(root, 'registry.json'), out });
  return out;
}

function component(name: string, paths = [`components/${name}.tsx`]) {
  return {
    name,
    type: 'component',
    title: name,
    description: `The ${name} component.`,
    files: paths.map((path) => ({ path, type: 'component' })),
  };
}

/** A registry without a homepage. Its `card` has two files. */
const acme = buildRegistryOf(
  'Acme UI',
  [
    component('label'),
    {
      ...component('card', ['components/card.tsx', 'components/card-body.tsx']),
      registryDependencies: ['label'],
    },
  ],
  {
    'components/label.tsx': 'export const Label = 1;\n',
    'components/card.tsx': 'export const Card = 1;\n',
    'components/card-body.tsx': 'export const CardBody = 1;\n',
  },
);

/** A registry whose catalog is not valid JSON, and one whose catalog is not a catalog. */
const broken = tempDir();
writeFileSync(join(broken, 'index.json'), '{ not json');
const invalid = tempDir();
writeFileSync(join(invalid, 'index.json'), JSON.stringify({ items: [] }));

const server = serveRegistries({
  '/r': buildFixture('kit'),
  '/acme/r': acme,
  // Serves built items, but no catalog.
  '/other/r': tempDir(),
  '/broken/r': broken,
  '/invalid/r': invalid,
});
afterAll(() => server.stop());

const KIT = `http://localhost:${server.port}/r`;
const ACME = `http://localhost:${server.port}/acme/r`;
const OTHER = `http://localhost:${server.port}/other/r`;

/** An app of the kit, with the given `registries` and files. */
function app(
  registries: Record<string, string> | undefined,
  files: string[] = [],
): string {
  const root = createApp(KIT);
  if (registries) {
    writeFileSync(
      join(root, CONFIG_FILE),
      JSON.stringify({ registry: KIT, folders: DEFAULT_FOLDERS, registries }),
    );
  }
  for (const file of files) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), '// in the app\n');
  }
  return root;
}

async function infoJson(cwd: string) {
  const result = await runCli(['info', '--json'], { cwd });
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout);
}

function kitItem(
  name: string,
  type: string,
  title: string,
  description: string,
  file: string,
  installed: boolean,
  registryDependencies: string[] = [],
) {
  return {
    name,
    type,
    title,
    description,
    installed,
    files: [file],
    registryDependencies,
  };
}

describe('nitro-ui-kit info --json', () => {
  test('prints the config, the registries and their items, and nothing else on stdout', async () => {
    const cwd = app({ acme: ACME, other: OTHER }, [
      'src/theme/theme.ts',
      'src/components/ui/button.tsx',
      'src/components/ui/acme/label.tsx',
      'src/components/ui/acme/card.tsx',
    ]);
    const result = await runCli(['info', '--json'], { cwd });
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    const info = JSON.parse(result.stdout);
    expect(result.stdout).toBe(`${JSON.stringify(info, null, 2)}\n`);
    expect(info).toEqual({
      version: packageJson.version,
      config: {
        registry: KIT,
        folders: DEFAULT_FOLDERS,
        registries: { acme: ACME, other: OTHER },
      },
      registries: [
        {
          name: null,
          url: KIT,
          title: 'fixture-kit',
          homepage: 'https://example.com',
          items: [
            kitItem(
              'theme',
              'theme',
              'Theme',
              'Fixture theme.',
              'src/theme/theme.ts',
              true,
            ),
            kitItem(
              'use-press',
              'hook',
              'usePress',
              'Fixture hook.',
              'src/hooks/use-press.ts',
              false,
            ),
            kitItem(
              'pressable',
              'component',
              'Pressable',
              'Fixture pressable.',
              'src/components/ui/pressable.tsx',
              false,
              ['use-press'],
            ),
            kitItem(
              'text',
              'component',
              'Text',
              'Fixture text.',
              'src/components/ui/text.tsx',
              false,
            ),
            kitItem(
              'button',
              'component',
              'Button',
              'Fixture button.',
              'src/components/ui/button.tsx',
              true,
              ['pressable', 'text'],
            ),
          ],
        },
        {
          name: 'acme',
          url: ACME,
          title: 'Acme UI',
          homepage: null,
          items: [
            {
              name: 'acme/label',
              type: 'component',
              title: 'label',
              description: 'The label component.',
              installed: true,
              files: ['src/components/ui/acme/label.tsx'],
              registryDependencies: [],
            },
            {
              name: 'acme/card',
              type: 'component',
              title: 'card',
              description: 'The card component.',
              installed: false,
              files: [
                'src/components/ui/acme/card.tsx',
                'src/components/ui/acme/card-body.tsx',
              ],
              registryDependencies: ['acme/label'],
            },
          ],
        },
        {
          name: 'other',
          url: OTHER,
          error: `Cannot fetch ${OTHER}/index.json: HTTP 404`,
          items: [],
        },
      ],
    });
  });

  test('config.registries is {} when the config has none', async () => {
    const info = await infoJson(app(undefined));
    expect(info.config.registries).toEqual({});
    expect(info.registries).toHaveLength(1);
  });

  test('an item is installed only when all its files exist', async () => {
    const card = async (files: string[]) =>
      (await infoJson(app({ acme: ACME }, files))).registries[1].items[1];
    expect((await card(['src/components/ui/acme/card.tsx'])).installed).toBe(
      false,
    );
    expect(
      (await card(['src/components/ui/acme/card-body.tsx'])).installed,
    ).toBe(false);
    expect(
      (
        await card([
          'src/components/ui/acme/card.tsx',
          'src/components/ui/acme/card-body.tsx',
        ])
      ).installed,
    ).toBe(true);
  });

  test('an item of a named registry is installed only in the subfolder of its registry', async () => {
    const label = async (files: string[]) =>
      (await infoJson(app({ acme: ACME }, files))).registries[1].items[0];
    // The files of the default registry are in the folder itself.
    expect((await label(['src/components/ui/label.tsx'])).installed).toBe(
      false,
    );
    expect((await label(['src/components/ui/acme/label.tsx'])).installed).toBe(
      true,
    );
  });

  test('a folder at the target path is not an installed file', async () => {
    const cwd = app(undefined);
    mkdirSync(join(cwd, 'src/components/ui/text.tsx'), { recursive: true });
    const info = await infoJson(cwd);
    expect(info.registries[0].items[3]).toMatchObject({
      name: 'text',
      installed: false,
    });
  });

  test('a registry without a catalog is listed with its error, and the command succeeds', async () => {
    const info = await infoJson(app({ other: OTHER }));
    expect(info.registries[1]).toEqual({
      name: 'other',
      url: OTHER,
      error: `Cannot fetch ${OTHER}/index.json: HTTP 404`,
      items: [],
    });
    expect(info.registries[0].items).toHaveLength(5);
  });

  test('a catalog that is not JSON, or not a catalog, is an error of its registry', async () => {
    const broken = `http://localhost:${server.port}/broken/r`;
    const invalid = `http://localhost:${server.port}/invalid/r`;
    const info = await infoJson(app({ broken, invalid }));
    expect(info.registries[1].error).toBe(
      `${broken}/index.json is not valid JSON.`,
    );
    expect(info.registries[2].error).toStartWith(
      `Invalid catalog ${invalid}/index.json:`,
    );
    expect(info.registries[2].items).toEqual([]);
  });

  test('a registry that cannot be reached is an error of its registry', async () => {
    // Nothing listens on port 1.
    const down = 'http://127.0.0.1:1/r';
    const info = await infoJson(app({ down }));
    expect(info.registries[1].error).toStartWith(
      `Cannot fetch ${down}/index.json:`,
    );
  });

  test('changes no file', async () => {
    const cwd = app({ acme: ACME }, ['src/components/ui/button.tsx']);
    const before = readdirSync(cwd, { recursive: true });
    const config = readFileSync(join(cwd, CONFIG_FILE), 'utf8');
    await infoJson(cwd);
    expect(await runCli(['info'], { cwd })).toMatchObject({ status: 0 });
    expect(readdirSync(cwd, { recursive: true })).toEqual(before);
    expect(readFileSync(join(cwd, CONFIG_FILE), 'utf8')).toBe(config);
  });
});

describe('nitro-ui-kit info', () => {
  test('lists the installed items, then the others, for each registry, and says how to add one', async () => {
    const cwd = app({ acme: ACME, other: OTHER }, [
      'src/theme/theme.ts',
      'src/components/ui/button.tsx',
      'src/components/ui/acme/label.tsx',
    ]);
    const result = await runCli(['info'], { cwd });
    expect(result.status).toBe(0);
    const lines = result.stdout.split('\n').map((line) => line.trimEnd());
    const at = (text: string) => lines.findIndex((line) => line.endsWith(text));
    expect(at(`${KIT}, the registry of the config`)).toBeGreaterThan(-1);
    expect(at('Installed: theme, button')).toBe(
      at(`${KIT}, the registry of the config`) + 1,
    );
    expect(at('Not installed: use-press, pressable, text')).toBe(
      at('Installed: theme, button') + 1,
    );
    expect(at(`acme: ${ACME}`)).toBeGreaterThan(-1);
    expect(at('Installed: acme/label')).toBe(at(`acme: ${ACME}`) + 1);
    expect(at('Not installed: acme/card')).toBe(at(`acme: ${ACME}`) + 2);
    expect(at(`other: ${OTHER}`)).toBeGreaterThan(-1);
    expect(at(`Cannot fetch ${OTHER}/index.json: HTTP 404`)).toBe(
      at(`other: ${OTHER}`) + 1,
    );
    expect(lines.filter((line) => line !== '').at(-1)).toEndWith(
      'Add an item with nitro-ui-kit add <item>.',
    );
  });

  test('says none when a registry has no installed item', async () => {
    const result = await runCli(['info'], { cwd: app(undefined) });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Installed: none');
  });

  test('without a config, stops with the message of add', async () => {
    const cwd = tempDir();
    const add = await runCli(['add', 'button'], { cwd });
    const message = `No ${CONFIG_FILE} in ${cwd}. Run nitro-ui-kit init first.`;
    expect(add.output).toContain(message);
    for (const args of [['info'], ['info', '--json']]) {
      const result = await runCli(args, { cwd });
      expect(result.status).toBe(1);
      expect(result.output).toContain(message);
    }
  });

  test('takes no arguments', async () => {
    const result = await runCli(['info', 'button'], { cwd: app(undefined) });
    expect(result.status).toBe(1);
    expect(result.output).toContain('nitro-ui-kit info takes no arguments.');
  });

  test('--json is refused by init and add', async () => {
    for (const args of [
      ['init', '--json'],
      ['add', 'button', '--json'],
    ]) {
      const result = await runCli(args, { cwd: app(undefined) });
      expect(result.status).toBe(1);
      expect(result.output).toContain(
        '--json is an option of nitro-ui-kit info and nitro-ui-kit diff.',
      );
    }
  });
});
