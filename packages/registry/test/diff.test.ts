import { afterAll, describe, expect, test } from 'bun:test';
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { buildRegistry, fetchRemoteDependencies } from '../src/build.ts';
import { run } from '../src/cli.ts';
import { readDiff } from '../src/commands/diff.ts';
import { CONFIG_FILE, readConfig } from '../src/config.ts';
import {
  buildFixture,
  createApp,
  runCli,
  scriptedPrompter,
  serveRegistries,
  tempDir,
} from './helpers.ts';

const KIT = 'https://kit.test/r';
const ACME = 'https://registry.acme.test/r';
const GONE = 'https://gone.test/r';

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

const kit = buildFixture('kit');

/** A registry whose `card` is built on its own `label` and on the `pressable` of the kit. */
const acmeRoot = tempDir();
const acmeFiles: Record<string, string> = {
  'registry.json': JSON.stringify({
    name: 'acme',
    items: [
      {
        name: 'label',
        type: 'component',
        title: 'Label',
        description: 'A label.',
        files: [{ path: 'components/label.tsx', type: 'component' }],
      },
      {
        name: 'card',
        type: 'component',
        title: 'Card',
        description: 'A card.',
        files: [{ path: 'components/card.tsx', type: 'component' }],
        registryDependencies: ['label', `${KIT}/pressable.json`],
      },
    ],
  }),
  'components/label.tsx': 'export const Label = 1;\n',
  'components/card.tsx': [
    "import { Pressable } from '@kit/components/pressable';",
    "import { Label } from '@kit/components/label';",
    'export const Card = [Pressable, Label];',
    '',
  ].join('\n'),
};
for (const [path, content] of Object.entries(acmeFiles)) {
  mkdirSync(dirname(join(acmeRoot, path)), { recursive: true });
  writeFileSync(join(acmeRoot, path), content);
}
const acme = join(acmeRoot, 'r');
buildRegistry({
  index: join(acmeRoot, 'registry.json'),
  out: acme,
  remote: await fetchRemoteDependencies(
    join(acmeRoot, 'registry.json'),
    registriesFetch({ [KIT]: kit }),
  ),
});

const fetch = registriesFetch({ [KIT]: kit, [ACME]: acme });

/** An app with `button` of the kit and `card` of acme, added by the CLI. */
async function app(): Promise<string> {
  const cwd = createApp(KIT);
  const prompter = scriptedPrompter([]);
  const args = ['add', 'button', `${ACME}/card.json`, '--yes'];
  expect(await run(args, { cwd, prompter, fetch })).toBe(0);
  return cwd;
}

function diffOf(cwd: string, fetchItem = fetch) {
  return readDiff(readConfig(cwd), cwd, {
    prompter: scriptedPrompter([]),
    fetch: fetchItem,
  });
}

function append(cwd: string, path: string, text: string) {
  writeFileSync(join(cwd, path), readFileSync(join(cwd, path), 'utf8') + text);
}

describe('nitro-ui-kit diff', () => {
  test('items as add wrote them do not differ, in a named registry too', async () => {
    const cwd = await app();
    const { items, errors } = await diffOf(cwd);
    expect(errors).toEqual([]);
    expect(items.map((item) => item.name)).toEqual([
      'use-press',
      'pressable',
      'text',
      'button',
      'acme/label',
      'acme/card',
    ]);
    expect(items.filter((item) => item.changed)).toEqual([]);
    expect(items.find((item) => item.name === 'acme/card')?.files).toEqual([
      { path: 'src/components/ui/acme/card.tsx', changed: false },
    ]);
  });

  test('a changed file makes its item differ, with the installed items built on it', async () => {
    const cwd = await app();
    append(cwd, 'src/components/ui/pressable.tsx', '// mine\n');
    const { items } = await diffOf(cwd);
    expect(items.filter((item) => item.changed)).toEqual([
      {
        name: 'pressable',
        changed: true,
        files: [{ path: 'src/components/ui/pressable.tsx', changed: true }],
        usedBy: ['button', 'acme/card'],
      },
    ]);
  });

  test('an item of a named registry is compared with the file of that registry', async () => {
    const cwd = await app();
    append(cwd, 'src/components/ui/acme/label.tsx', '// mine\n');
    const changed = (await diffOf(cwd)).items.filter((item) => item.changed);
    expect(changed.map((item) => [item.name, item.usedBy])).toEqual([
      ['acme/label', ['acme/card']],
    ]);
  });

  test('an item that is not installed is not compared, and is not in usedBy', async () => {
    const cwd = await app();
    rmSync(join(cwd, 'src/components/ui/button.tsx'));
    append(cwd, 'src/components/ui/pressable.tsx', '// mine\n');
    const { items } = await diffOf(cwd);
    expect(items.map((item) => item.name)).not.toContain('button');
    expect(items.find((item) => item.name === 'pressable')?.usedBy).toEqual([
      'acme/card',
    ]);
  });

  test('a registry that cannot be read is an error, and the others are compared', async () => {
    const cwd = await app();
    const config = JSON.parse(readFileSync(join(cwd, CONFIG_FILE), 'utf8'));
    writeFileSync(
      join(cwd, CONFIG_FILE),
      JSON.stringify({
        ...config,
        registries: { ...config.registries, gone: GONE },
      }),
    );
    const { items, errors } = await diffOf(cwd);
    expect(errors).toEqual([
      {
        registry: 'gone',
        url: GONE,
        error: `Cannot fetch ${GONE}/index.json: HTTP 404`,
      },
    ]);
    expect(items).toHaveLength(6);
  });

  test('an app with nothing installed has nothing to compare', async () => {
    const { items, errors } = await diffOf(createApp(KIT));
    expect({ items, errors }).toEqual({ items: [], errors: [] });
  });

  test('takes no arguments, and names add --diff', async () => {
    const result = await runCli(['diff', 'button'], { cwd: createApp(KIT) });
    expect(result.status).toBe(1);
    expect(result.output).toContain('nitro-ui-kit add <item> --diff');
  });
});

describe('nitro-ui-kit diff, on Node', () => {
  const server = serveRegistries({ '/r': kit });
  const registry = `${server.url.origin}/r`;
  afterAll(() => server.stop());

  async function appWithButton(): Promise<string> {
    const cwd = createApp(registry);
    expect((await runCli(['add', 'button'], { cwd })).status).toBe(0);
    return cwd;
  }

  function files(cwd: string): string[] {
    return (readdirSync(cwd, { recursive: true }) as string[]).sort();
  }

  test('--json prints the JSON and nothing else, and changes no file', async () => {
    const cwd = await appWithButton();
    append(cwd, 'src/components/ui/text.tsx', '// mine\n');
    const before = files(cwd);
    const result = await runCli(['diff', '--json'], { cwd });
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    const json = JSON.parse(result.stdout);
    expect(result.stdout).toBe(`${JSON.stringify(json, null, 2)}\n`);
    expect(json.errors).toEqual([]);
    expect(
      json.items.find((item: { changed: boolean }) => item.changed),
    ).toEqual({
      name: 'text',
      changed: true,
      files: [{ path: 'src/components/ui/text.tsx', changed: true }],
      usedBy: ['button'],
    });
    expect(files(cwd)).toEqual(before);
  });

  test('lists the items that differ, their files and who uses them', async () => {
    const cwd = await appWithButton();
    append(cwd, 'src/components/ui/text.tsx', '// mine\n');
    const { output, status } = await runCli(['diff'], { cwd });
    expect(status).toBe(0);
    expect(output).toContain(
      'Compared 4 installed items with their registries',
    );
    expect(output).toContain('Differ from their registry:');
    expect(output).toContain('text, used by button');
    expect(output).toContain('src/components/ui/text.tsx');
    expect(output).toContain('nitro-ui-kit add <item> --diff');
  });

  test('says so when nothing differs', async () => {
    const cwd = await appWithButton();
    const { output, status } = await runCli(['diff'], { cwd });
    expect(status).toBe(0);
    expect(output).toContain(
      'Every installed item has the files of its registry.',
    );
  });

  test('stops without a config, like add', async () => {
    const result = await runCli(['diff'], { cwd: tempDir() });
    expect(result.status).toBe(1);
    expect(result.output).toContain('Run nitro-ui-kit init first.');
  });
});
