import { describe, expect, test } from 'bun:test';
import {
  chmodSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import {
  isGitHubRepo,
  itemUrl,
  normalizeRegistry,
  registryOf,
  shownRegistry,
} from '../src/address.ts';
import { run } from '../src/cli.ts';
import { readDiff } from '../src/commands/diff.ts';
import { readInfo } from '../src/commands/info.ts';
import { CONFIG_FILE, readConfig } from '../src/config.ts';
import { gitHeadCommit, withGitHub } from '../src/github.ts';
import {
  buildFixture,
  createApp,
  DEFAULT_FOLDERS,
  folderFetch,
  scriptedPrompter,
  tempDir,
} from './helpers.ts';

const KIT = 'https://kit.test/r';
const COMMIT = 'a'.repeat(40);
const RAW = `https://raw.githubusercontent.com/acme/ui/${COMMIT}`;

function item(name: string, extra: Record<string, unknown> = {}) {
  return {
    name,
    type: 'component',
    title: name,
    description: `The ${name} component.`,
    files: [{ path: `components/${name}.tsx`, type: 'component' }],
    ...extra,
  };
}

const THEME = {
  ...item('theme'),
  type: 'theme',
  files: [{ path: 'theme/theme.ts', type: 'theme' }],
};

/** The files of the repository `acme/ui`. Its `card` is built on its `label` and on the `pressable` of the kit. */
const FILES: Record<string, string> = {
  'registry.json': JSON.stringify({
    name: 'Acme UI',
    homepage: 'https://acme.test',
    items: [
      THEME,
      item('label'),
      item('card', {
        registryDependencies: ['label', `${KIT}/pressable.json`],
      }),
    ],
  }),
  'theme/theme.ts': 'export const colors = {};\n',
  'components/label.tsx': 'export const Label = 1;\n',
  'components/card.tsx': [
    "import { Pressable } from '@kit/components/pressable';",
    "import { Label } from '@kit/components/label';",
    "import { colors } from '@kit/theme/theme';",
    'export const Card = [Pressable, Label, colors];',
    '',
  ].join('\n'),
};

/** The same repository with another `registry.json` and other files. */
function withItems(
  items: unknown[],
  files: Record<string, string> = {},
): Record<string, string> {
  return {
    ...FILES,
    'registry.json': JSON.stringify({ name: 'Acme UI', items }),
    ...files,
  };
}

const kitFetch = folderFetch(buildFixture('kit'), KIT);

/** GitHub with one public repository, `acme/ui`, next to the kit registry. Records what is asked. */
function fakeGitHub(files: Record<string, string> = FILES) {
  const fetched: string[] = [];
  const opened: string[] = [];
  return {
    fetched,
    opened,
    fetch: async (url: string): Promise<Response> => {
      fetched.push(url);
      if (url.startsWith(`${KIT}/`)) return kitFetch(url);
      const content = url.startsWith(`${RAW}/`)
        ? files[decodeURIComponent(url.slice(RAW.length + 1))]
        : undefined;
      return content === undefined
        ? new Response('404: Not Found', { status: 404 })
        : new Response(content);
    },
    headCommit: async (repo: string) => {
      opened.push(repo);
      return COMMIT;
    },
  };
}

/** Runs the CLI and returns its exit code with what it printed on stdout. */
async function runHere(
  args: string[],
  options: Parameters<typeof run>[1],
): Promise<{ code: number; output: string }> {
  const write = process.stdout.write;
  let output = '';
  process.stdout.write = ((chunk: string) => {
    output += chunk;
    return true;
  }) as typeof process.stdout.write;
  try {
    return { code: await run(args, options), output };
  } finally {
    process.stdout.write = write;
  }
}

function read(app: string, path: string): string {
  return readFileSync(join(app, path), 'utf8');
}

function setRegistries(app: string, registries: Record<string, string>) {
  writeFileSync(
    join(app, CONFIG_FILE),
    JSON.stringify({ registry: KIT, folders: DEFAULT_FOLDERS, registries }),
  );
}

describe('addresses', () => {
  test('owner/repo is a GitHub repository', () => {
    for (const repo of ['acme/ui', 'Acme-1/my_ui.kit', 'acme/.github']) {
      expect(isGitHubRepo(repo)).toBe(true);
    }
    for (const other of [
      'acme',
      'acme/ui/card',
      'acme/',
      '/ui',
      'acme/..',
      '-acme/ui',
      'acme/u i',
      'acme/ui#main',
      'https://github.com/acme/ui',
    ]) {
      expect(isGitHubRepo(other)).toBe(false);
    }
  });

  test('a repository compares equal whatever its case, and is shown as owner/repo', () => {
    const registry = normalizeRegistry('Acme/UI');
    expect(registry).toBe(normalizeRegistry('acme/ui'));
    expect(registryOf(itemUrl('Acme/UI', 'card'))).toBe(registry);
    expect(shownRegistry(registry)).toBe('acme/ui');
    expect(shownRegistry('https://a.dev/r')).toBe('https://a.dev/r');
  });
});

describe('nitro-ui-kit add, GitHub repository', () => {
  test('copies an item and its dependencies, and writes owner/repo in the config', async () => {
    const app = createApp(KIT);
    const github = fakeGitHub();
    const prompter = scriptedPrompter(['acme']);
    const { code } = await runHere(['add', 'Acme/UI/card'], {
      cwd: app,
      prompter,
      ...github,
    });
    expect(code).toBe(0);
    expect(prompter.asked).toEqual(['Name for the registry acme/ui']);
    expect(readConfig(app).registries).toEqual({ acme: 'acme/ui' });
    expect(read(app, 'src/components/ui/acme/card.tsx')).toBe(
      [
        "import { Pressable } from '../pressable';",
        "import { Label } from './label';",
        "import { colors } from '../../../theme/theme';",
        'export const Card = [Pressable, Label, colors];',
        '',
      ].join('\n'),
    );
    expect(existsSync(join(app, 'src/components/ui/acme/label.tsx'))).toBe(
      true,
    );
    expect(existsSync(join(app, 'src/components/ui/pressable.tsx'))).toBe(true);
  });

  test('asks git once, and reads registry.json once', async () => {
    const github = fakeGitHub();
    await runHere(['add', 'acme/ui/card', 'acme/ui/label', '--yes'], {
      cwd: createApp(KIT),
      ...github,
    });
    expect(github.opened).toEqual(['acme/ui']);
    expect(
      github.fetched.filter((url) => url === `${RAW}/registry.json`),
    ).toHaveLength(1);
  });

  test('the name proposed is the name in registry.json, and the item is then added by it', async () => {
    const app = createApp(KIT);
    const options = { cwd: app, ...fakeGitHub() };
    expect((await runHere(['add', 'acme/ui/label', '-y'], options)).code).toBe(
      0,
    );
    expect(readConfig(app).registries).toEqual({ 'acme-ui': 'acme/ui' });
    expect((await runHere(['add', 'acme-ui/card', '-y'], options)).code).toBe(
      0,
    );
    expect(existsSync(join(app, 'src/components/ui/acme-ui/card.tsx'))).toBe(
      true,
    );
  });

  test('as the registry of the config, its files go to the folders themselves', async () => {
    const app = createApp('Acme/UI');
    const options = { cwd: app, ...fakeGitHub() };
    expect((await runHere(['add', 'label', '-y'], options)).code).toBe(0);
    // Same repository by its address: no name to ask.
    expect((await runHere(['add', 'acme/ui/label', '-y'], options)).code).toBe(
      0,
    );
    expect(readConfig(app).registries).toBeUndefined();
    expect(read(app, 'src/components/ui/label.tsx')).toBe(
      FILES['components/label.tsx']!,
    );
  });

  /** `add` with a repository that has an error: nothing is written. */
  async function failingAdd(
    files: Record<string, string>,
    argument = 'acme/ui/card',
  ) {
    const app = createApp(KIT);
    const before = read(app, CONFIG_FILE);
    const result = await runHere(['add', argument, '--yes'], {
      cwd: app,
      ...fakeGitHub(files),
    });
    expect(result.code).toBe(1);
    expect(read(app, CONFIG_FILE)).toBe(before);
    expect(readdirSync(app).sort()).toEqual([CONFIG_FILE, 'package.json']);
    return result.output;
  }

  test('a missing file stops before any write', async () => {
    const output = await failingAdd(
      withItems([
        item('card', {
          files: [
            { path: 'components/card.tsx', type: 'component' },
            { path: 'components/gone.tsx', type: 'component' },
          ],
        }),
      ]),
    );
    expect(output).toContain(
      'The registry acme/ui has errors:\n- Item "card": file components/gone.tsx does not exist.',
    );
  });

  test('an import that does not resolve stops before any write', async () => {
    const output = await failingAdd(withItems([THEME, item('card')]));
    expect(output).toContain(
      'Item "card": components/card.tsx imports "@kit/components/label"',
    );
    expect(output).toContain('"@kit/components/pressable"');
    expect(output).not.toContain('"@kit/theme/theme"');
  });

  test('an unknown item, and a dependency on one', async () => {
    expect(await failingAdd(FILES, 'acme/ui/nope')).toContain(
      'The registry acme/ui has no item "nope".',
    );
    expect(
      await failingAdd(
        withItems([item('card', { registryDependencies: ['gone'] })]),
      ),
    ).toContain('The registry acme/ui has no item "gone".');
  });

  test('two items with the same name, and a registry.json that is not valid', async () => {
    expect(
      await failingAdd(withItems([item('label'), item('label')])),
    ).toContain('Two items are named "label".');
    expect(await failingAdd({ 'registry.json': '{ nope' })).toContain(
      'The registry.json of acme/ui is not valid JSON',
    );
    expect(await failingAdd(withItems([{ name: 'card' }]))).toContain(
      'Invalid item "card" in registry.json of acme/ui',
    );
  });

  test('a repository without registry.json at its root', async () => {
    expect(await failingAdd({})).toContain(
      'Cannot read the GitHub repository acme/ui: it does not exist, it is private, or it has no registry.json at its root.',
    );
  });

  test('--dry-run writes nothing', async () => {
    const app = createApp(KIT);
    const { code, output } = await runHere(
      ['add', 'acme/ui/card', '--dry-run'],
      { cwd: app, ...fakeGitHub() },
    );
    expect(code).toBe(0);
    expect(output).toContain('src/components/ui/acme-ui/card.tsx');
    expect(output).not.toContain('github://');
    expect(readdirSync(app).sort()).toEqual([CONFIG_FILE, 'package.json']);
  });
});

describe('nitro-ui-kit init, GitHub repository', () => {
  test('--registry owner/repo is written in the config, and gives the theme', async () => {
    const app = tempDir();
    const { code } = await runHere(
      ['init', '--yes', '--no-agents', '--registry', 'acme/ui'],
      { cwd: app, ...fakeGitHub() },
    );
    expect(code).toBe(0);
    expect(readConfig(app).registry).toBe('acme/ui');
    expect(read(app, 'src/theme/theme.ts')).toBe(FILES['theme/theme.ts']!);
  });
});

describe('info and diff, GitHub repository', () => {
  test('info lists the items of registry.json, without reading their files', async () => {
    const app = createApp(KIT);
    setRegistries(app, { acme: 'acme/ui' });
    const github = fakeGitHub();
    const info = await readInfo(
      readConfig(app),
      app,
      withGitHub(github.fetch, github.headCommit),
    );
    expect(info.registries[1]).toMatchObject({
      name: 'acme',
      url: 'acme/ui',
      title: 'Acme UI',
      homepage: 'https://acme.test',
    });
    expect(info.registries[1]!.items.map(({ name }) => name)).toEqual([
      'acme/theme',
      'acme/label',
      'acme/card',
    ]);
    expect(github.fetched.some((url) => url.includes('/components/'))).toBe(
      false,
    );
  });

  test('info reports a repository it cannot read as the error of its registry', async () => {
    const app = createApp(KIT);
    setRegistries(app, { acme: 'acme/ui' });
    const github = fakeGitHub({});
    const info = await readInfo(
      readConfig(app),
      app,
      withGitHub(github.fetch, github.headCommit),
    );
    expect(info.registries[0]).not.toHaveProperty('error');
    expect(info.registries[1]).toMatchObject({
      url: 'acme/ui',
      error: expect.stringContaining('Cannot read the GitHub repository'),
    });
  });

  test('diff finds the changed file', async () => {
    const app = createApp(KIT);
    setRegistries(app, { acme: 'acme/ui' });
    const github = fakeGitHub();
    await runHere(['add', 'acme/card', '--yes'], { cwd: app, ...github });
    writeFileSync(join(app, 'src/components/ui/acme/label.tsx'), 'changed\n');
    const { items, errors } = await readDiff(readConfig(app), app, {
      prompter: scriptedPrompter([]),
      fetch: withGitHub(github.fetch, github.headCommit),
    });
    expect(errors).toEqual([]);
    expect(
      items.filter(({ changed }) => changed).map(({ name }) => name),
    ).toEqual(['acme/label']);
    expect(items.find(({ name }) => name === 'acme/label')!.usedBy).toEqual([
      'acme/card',
    ]);
  });
});

// The stub is a shell script.
describe.skipIf(process.platform === 'win32')('gitHeadCommit', () => {
  /** A `git` that runs `script`. */
  function stubGit(script: string): string {
    const path = join(tempDir(), 'git');
    writeFileSync(path, `#!/bin/sh\n${script}\n`);
    chmodSync(path, 0o755);
    return path;
  }

  test('gives the commit of HEAD, and asks for no credentials', async () => {
    const args = join(tempDir(), 'args');
    const git = stubGit(
      [
        `echo "$@ $GIT_TERMINAL_PROMPT" > ${args}`,
        `printf '${'b'.repeat(40)}\\trefs/heads/HEAD\\n'`,
        `printf '${COMMIT}\\tHEAD\\n'`,
      ].join('\n'),
    );
    expect(await gitHeadCommit('acme/ui', git)).toBe(COMMIT);
    expect(readFileSync(args, 'utf8')).toBe(
      '-c credential.helper= ls-remote https://github.com/acme/ui.git HEAD 0\n',
    );
  });

  test('a private or missing repository, and one without a commit', async () => {
    const unreadable = 'it does not exist, it is private, or it has no';
    const refused = stubGit(
      `echo "fatal: could not read Username for 'https://github.com': terminal prompts disabled" >&2; exit 128`,
    );
    await expect(gitHeadCommit('acme/ui', refused)).rejects.toThrow(unreadable);
    await expect(gitHeadCommit('acme/ui', stubGit('exit 0'))).rejects.toThrow(
      unreadable,
    );
  });

  test('another error of git is shown as it is', async () => {
    const offline = stubGit(
      'echo "fatal: Could not resolve host: github.com" >&2; exit 128',
    );
    await expect(gitHeadCommit('acme/ui', offline)).rejects.toThrow(
      'Cannot read the GitHub repository acme/ui: fatal: Could not resolve host: github.com',
    );
  });

  test('without git, says to install it', async () => {
    await expect(
      gitHeadCommit('acme/ui', join(tempDir(), 'no-git')),
    ).rejects.toThrow('git is not installed. Install git');
  });
});
