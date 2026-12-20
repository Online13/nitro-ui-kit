import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildRegistry, fetchRemoteDependencies } from '../src/build.ts';
import { registryOf } from '../src/address.ts';
import { run } from '../src/cli.ts';
import { CONFIG_FILE } from '../src/config.ts';
import {
  catalogName,
  invalidRegistryName,
  proposedName,
} from '../src/registries.ts';
import {
  buildFixture,
  createApp,
  scriptedPrompter,
  tempDir,
} from './helpers.ts';

const KIT = 'https://kit.test/r';
const ACME = 'https://registry.acme.test/r';
const OTHER = 'https://other.test/r';

/** A fetch that answers the files of built registries: `folders` maps a registry URL to its folder. */
function registriesFetch(folders: Record<string, string>) {
  return async (url: string): Promise<Response> => {
    for (const [base, folder] of Object.entries(folders)) {
      if (!url.startsWith(`${base}/`)) continue;
      try {
        return new Response(
          readFileSync(join(folder, url.slice(base.length + 1))),
        );
      } catch {
        break;
      }
    }
    return new Response('Not found', { status: 404 });
  };
}

function component(name: string, extra: Record<string, unknown> = {}) {
  return {
    name,
    type: 'component',
    title: name,
    description: `The ${name} component.`,
    files: [{ path: `components/${name}.tsx`, type: 'component' }],
    ...extra,
  };
}

/** Writes the sources of a registry in a temp folder. Returns the path of its index. */
function writeRegistry(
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
  return join(root, 'registry.json');
}

const kit = buildFixture('kit');
const kitFetch = registriesFetch({ [KIT]: kit });

/**
 * A registry named "Acme UI". Its `button` imports the `pressable` of the kit, its
 * own `label` and the theme of the app.
 */
const acmeIndex = writeRegistry(
  'Acme UI',
  [
    {
      name: 'theme',
      type: 'theme',
      title: 'Theme',
      description: 'The theme the components read.',
      files: [{ path: 'theme/theme.ts', type: 'theme' }],
    },
    component('label'),
    component('button', {
      registryDependencies: ['label', `${KIT}/pressable.json`],
    }),
  ],
  {
    'theme/theme.ts': 'export const colors = {};\n',
    'components/label.tsx': 'export const Label = 1;\n',
    'components/button.tsx': [
      "import { Pressable } from '@kit/components/pressable';",
      "import { Label } from '@kit/components/label';",
      "import { colors } from '@kit/theme/theme';",
      'export const Button = [Pressable, Label, colors];',
      '',
    ].join('\n'),
  },
);
const acme = join(dirname(acmeIndex), 'r');
buildRegistry({
  index: acmeIndex,
  out: acme,
  remote: await fetchRemoteDependencies(acmeIndex, kitFetch),
});

/** A second registry that also names itself "Acme UI", without a catalog. */
const other = tempDir();
writeFileSync(
  join(other, 'button.json'),
  JSON.stringify({
    ...component('button'),
    files: [
      {
        path: 'components/button.tsx',
        type: 'component',
        content: 'export const Button = 2;\n',
      },
    ],
  }),
);

const fetch = registriesFetch({ [KIT]: kit, [ACME]: acme, [OTHER]: other });

function read(app: string, path: string): string {
  return readFileSync(join(app, path), 'utf8');
}

function config(app: string): { registries?: Record<string, string> } {
  return JSON.parse(read(app, CONFIG_FILE));
}

describe('nitro-ui-kit add, several registries', () => {
  test('a URL of a new registry asks for its name, and writes it in the config', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter([undefined]);
    const args = ['add', `${ACME}/button.json`];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked).toEqual([`Name for the registry ${ACME}`]);
    expect(config(app).registries).toEqual({ 'acme-ui': ACME });
  });

  test('the files of a named registry go to a subfolder, those of the default registry do not', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter(['acme']);
    const args = ['add', `${ACME}/button.json`];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    for (const path of [
      'src/components/ui/acme/button.tsx',
      'src/components/ui/acme/label.tsx',
      'src/components/ui/pressable.tsx',
      'src/hooks/use-press.ts',
    ]) {
      expect(existsSync(join(app, path))).toBe(true);
    }
    expect(existsSync(join(app, 'src/components/ui/button.tsx'))).toBe(false);
  });

  test('an import points to the folder of the registry that holds the file', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter(['acme']);
    const args = ['add', `${ACME}/button.json`];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    const button = read(app, 'src/components/ui/acme/button.tsx');
    expect(button).toContain("import { Pressable } from '../pressable';");
    expect(button).toContain("import { Label } from './label';");
    expect(button).toContain("import { colors } from '../../../theme/theme';");
  });

  test('<registry>/<item> adds an item of a named registry, with no question', async () => {
    const app = createApp(KIT);
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ ...config(app), registries: { acme: ACME } }),
    );
    const prompter = scriptedPrompter([]);
    const args = ['add', 'acme/label'];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    expect(existsSync(join(app, 'src/components/ui/acme/label.tsx'))).toBe(
      true,
    );
    expect(config(app).registries).toEqual({ acme: ACME });
  });

  test('the button of the kit and the button of another registry are in the app together', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter(['acme']);
    const args = ['add', 'button', `${ACME}/button.json`];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    expect(read(app, 'src/components/ui/button.tsx')).not.toBe(
      read(app, 'src/components/ui/acme/button.tsx'),
    );
  });

  test('--yes takes the name the registry gives itself', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter([]);
    const args = ['add', `${ACME}/label.json`, '--yes'];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    expect(config(app).registries).toEqual({ 'acme-ui': ACME });
    expect(existsSync(join(app, 'src/components/ui/acme-ui/label.tsx'))).toBe(
      true,
    );
  });

  test('--yes stops when the name is the name of another registry, and writes nothing', async () => {
    const app = createApp(KIT);
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ ...config(app), registries: { 'acme-ui': OTHER } }),
    );
    const before = read(app, CONFIG_FILE);
    const prompter = scriptedPrompter([]);
    const args = ['add', `${ACME}/label.json`, '--yes'];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(1);
    expect(read(app, CONFIG_FILE)).toBe(before);
    expect(existsSync(join(app, 'src/components/ui'))).toBe(false);
  });

  test('proposes another name when the name is taken, and refuses a taken one', async () => {
    const app = createApp(KIT);
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ ...config(app), registries: { 'acme-ui': OTHER } }),
    );
    const args = ['add', `${ACME}/label.json`];
    const taken = scriptedPrompter(['acme-ui']);
    expect(await run(args, { cwd: app, prompter: taken, fetch })).toBe(1);

    const prompter = scriptedPrompter([undefined]);
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    expect(config(app).registries).toEqual({
      'acme-ui': OTHER,
      'acme-ui-2': ACME,
    });
  });

  test('a registry without a catalog gets a name from its host', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter([]);
    const args = ['add', `${OTHER}/button.json`, '--yes'];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(0);
    expect(config(app).registries).toEqual({ other: OTHER });
    expect(read(app, 'src/components/ui/other/button.tsx')).toBe(
      'export const Button = 2;\n',
    );
  });

  test('a registry that has its name asks nothing the second time', async () => {
    const app = createApp(KIT);
    const first = scriptedPrompter(['acme']);
    const args = ['add', `${ACME}/label.json`];
    expect(await run(args, { cwd: app, prompter: first, fetch })).toBe(0);
    const prompter = scriptedPrompter([]);
    expect(
      await run(['add', `${ACME}/button.json`], { cwd: app, prompter, fetch }),
    ).toBe(0);
    expect(config(app).registries).toEqual({ acme: ACME });
  });

  test('a config without registries is not given the field', async () => {
    const app = createApp(KIT);
    const before = read(app, CONFIG_FILE);
    const prompter = scriptedPrompter([]);
    expect(await run(['add', 'text'], { cwd: app, prompter, fetch })).toBe(0);
    expect(read(app, CONFIG_FILE)).toBe(before);
  });

  test('an unknown registry name stops the command', async () => {
    const app = createApp(KIT);
    const prompter = scriptedPrompter([]);
    const args = ['add', 'acme/label'];
    expect(await run(args, { cwd: app, prompter, fetch })).toBe(1);
  });
});

describe('registry names', () => {
  test('registryOf is the folder of an item URL', () => {
    expect(registryOf('https://a.dev/r/card.json')).toBe('https://a.dev/r');
    expect(registryOf('https://a.dev/card.json')).toBe('https://a.dev');
  });

  test('proposedName uses the name of the catalog, else the host', () => {
    expect(proposedName('Acme UI', ACME)).toBe('acme-ui');
    expect(proposedName(undefined, 'https://registry.acme.dev/r')).toBe('acme');
    expect(proposedName('***', 'http://localhost:3000/r')).toBe('localhost');
    expect(proposedName(undefined, 'http://127.0.0.1:3000/r')).toBe(
      '127-0-0-1',
    );
  });

  test('a name is kebab-case', () => {
    expect(invalidRegistryName('acme-ui')).toBeUndefined();
    expect(invalidRegistryName('Acme')).toBeDefined();
    expect(invalidRegistryName('a/b')).toBeDefined();
    expect(invalidRegistryName('..')).toBeDefined();
  });

  test('catalogName reads index.json, and gives nothing without it', async () => {
    expect(await catalogName(ACME, fetch)).toBe('Acme UI');
    expect(await catalogName(OTHER, fetch)).toBeUndefined();
  });
});

describe('buildRegistry, several registries', () => {
  function buildError(index: string, remote?: Map<string, never>): string {
    try {
      buildRegistry({ index, out: join(dirname(index), 'r'), remote });
    } catch (error) {
      return (error as Error).message;
    }
    throw new Error('Expected the build to fail');
  }

  test('writes the catalog: the name of the registry and its items without their source', () => {
    const catalog = JSON.parse(readFileSync(join(acme, 'index.json'), 'utf8'));
    expect(catalog.name).toBe('Acme UI');
    expect(catalog.items[2]).toEqual({
      name: 'button',
      type: 'component',
      title: 'button',
      description: 'The button component.',
      files: [{ path: 'components/button.tsx', type: 'component' }],
      registryDependencies: ['label', `${KIT}/pressable.json`],
    });
  });

  test('an item cannot be named index', () => {
    const index = writeRegistry('test', [component('index')], {
      'components/index.tsx': '',
    });
    expect(buildError(index)).toContain('An item cannot be named "index"');
  });

  test('without the items of the other registries, the import of one of their files fails', () => {
    expect(buildError(acmeIndex)).toContain(
      'components/button.tsx imports "@kit/components/pressable", which is not a file of the item',
    );
  });

  test('refuses an import that two dependencies could answer', async () => {
    const index = writeRegistry(
      'test',
      [
        component('pressable'),
        component('button', {
          registryDependencies: ['pressable', `${KIT}/pressable.json`],
        }),
      ],
      {
        'components/pressable.tsx': '',
        'components/button.tsx': "import '@kit/components/pressable';\n",
      },
    );
    const remote = await fetchRemoteDependencies(index, kitFetch);
    expect(buildError(index, remote as Map<string, never>)).toContain(
      `imports "@kit/components/pressable", which is a file of several items: "pressable", ${KIT}/pressable.json.`,
    );
  });

  test('a dependency by URL that cannot be fetched stops the build', async () => {
    const index = writeRegistry(
      'test',
      [component('a', { registryDependencies: [`${KIT}/nope.json`] })],
      { 'components/a.tsx': '' },
    );
    expect(fetchRemoteDependencies(index, kitFetch)).rejects.toThrow(
      `Cannot fetch ${KIT}/nope.json`,
    );
  });
});
