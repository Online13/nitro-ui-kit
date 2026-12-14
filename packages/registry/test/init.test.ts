import { afterAll, describe, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import {
  AGENTS_FILE,
  agentsBlock,
  BLOCK_END,
  BLOCK_START,
  CLAUDE_BLOCK,
  CLAUDE_FILE,
  planAgents,
  withBlock,
} from '../src/agents.ts';
import { run } from '../src/cli.ts';
import { init } from '../src/commands/init.ts';
import {
  CONFIG_FILE,
  invalidFolderReason,
  normalizeFolder,
  readConfig,
} from '../src/config.ts';
import {
  buildFixture,
  FIXTURES,
  folderFetch,
  runCli,
  scriptedPrompter,
  serveRegistries,
  tempDir,
} from './helpers.ts';

const DEFAULT_CONFIG = {
  registry: 'https://nitro-ui-kit.dev/r',
  folders: {
    component: 'src/components/ui',
    hook: 'src/hooks',
    theme: 'src/theme',
  },
};

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

const KIT = buildFixture('kit');
const THEME = readFileSync(join(FIXTURES, 'kit', 'theme', 'theme.ts'), 'utf8');
/** Serves the fixture kit at the default registry URL, for in-process runs. */
const fetch = folderFetch(KIT, DEFAULT_CONFIG.registry);

function writeConfigFile(app: string, config: unknown) {
  writeFileSync(join(app, CONFIG_FILE), JSON.stringify(config));
}

/** Answers of an `init` in a new app that keeps the three default folders. */
const KEEP_FOLDERS = [undefined, undefined, undefined];
const BLOCK = agentsBlock(DEFAULT_CONFIG.folders);
const AGENTS_QUESTION =
  'Write the kit instructions for coding agents in AGENTS.md?';

describe('nitro-ui-kit init, instructions for coding agents', () => {
  function readApp(app: string, file: string): string {
    return readFileSync(join(app, file), 'utf8');
  }

  test('--yes creates AGENTS.md with the block alone, and no CLAUDE.md', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '--yes'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readApp(app, AGENTS_FILE)).toBe(`${BLOCK}\n`);
    expect(existsSync(join(app, CLAUDE_FILE))).toBe(false);
  });

  test('the block names the folders of the config', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter(['app/ui', undefined, 'app/theme', true]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    const text = readApp(app, AGENTS_FILE);
    expect(text).toContain('source files of this app, in `app/ui`.');
    expect(text).toContain('come from `app/theme/theme.ts`.');
    expect(text).not.toContain('src/');
  });

  test('asks last, and writes nothing when the user declines', async () => {
    const app = tempDir();
    writeFileSync(join(app, CLAUDE_FILE), '# Mine\n');
    const prompter = scriptedPrompter([...KEEP_FOLDERS, false]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked.at(-1)).toBe(
      'Write the kit instructions for coding agents in AGENTS.md, and import AGENTS.md from CLAUDE.md, so Claude Code reads it?',
    );
    expect(existsSync(join(app, AGENTS_FILE))).toBe(false);
    expect(readApp(app, CLAUDE_FILE)).toBe('# Mine\n');
  });

  test('adds the block at the end of an existing AGENTS.md, and keeps the rest', async () => {
    const app = tempDir();
    writeFileSync(join(app, AGENTS_FILE), '# My app\n\nUse pnpm.\n\n\n');
    const prompter = scriptedPrompter([...KEEP_FOLDERS, true]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked.at(-1)).toBe(AGENTS_QUESTION);
    expect(readApp(app, AGENTS_FILE)).toBe(
      `# My app\n\nUse pnpm.\n\n${BLOCK}\n`,
    );
  });

  test('a second init replaces the block, and only the block', async () => {
    const app = tempDir();
    const old = `${BLOCK_START}\nold text\n${BLOCK_END}`;
    writeFileSync(join(app, AGENTS_FILE), `# Before\n\n${old}\n\n# After\n`);
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '--yes'], { cwd: app, prompter, fetch })).toBe(0);
    const text = readApp(app, AGENTS_FILE);
    expect(text).toBe(`# Before\n\n${BLOCK}\n\n# After\n`);
    expect(text.split(BLOCK_START)).toHaveLength(2);
  });

  test('does not ask when the block is up to date', async () => {
    const app = tempDir();
    writeConfigFile(app, DEFAULT_CONFIG);
    writeFileSync(join(app, AGENTS_FILE), `# Mine\n\n${BLOCK}\n`);
    const prompter = scriptedPrompter([false]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked).toEqual([
      `${CONFIG_FILE} already exists. Overwrite it?`,
    ]);
  });

  test('--no-agents writes neither file', async () => {
    const app = tempDir();
    writeFileSync(join(app, CLAUDE_FILE), '# Mine\n');
    const prompter = scriptedPrompter([]);
    expect(
      await run(['init', '--yes', '--no-agents'], {
        cwd: app,
        prompter,
        fetch,
      }),
    ).toBe(0);
    expect(existsSync(join(app, AGENTS_FILE))).toBe(false);
    expect(readApp(app, CLAUDE_FILE)).toBe('# Mine\n');
  });

  test('--no-agents is refused by other commands', async () => {
    const result = await runCli(['add', 'button', '--no-agents'], {
      cwd: tempDir(),
    });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      '--no-agents is an option of nitro-ui-kit init.',
    );
  });

  test('a CLAUDE.md that does not name AGENTS.md gets the import, once', async () => {
    const app = tempDir();
    writeFileSync(join(app, CLAUDE_FILE), '# Mine\n');
    const options = { cwd: app, prompter: scriptedPrompter([]), fetch };
    expect(await run(['init', '--yes'], options)).toBe(0);
    expect(readApp(app, CLAUDE_FILE)).toBe(`# Mine\n\n${CLAUDE_BLOCK}\n`);
    expect(CLAUDE_BLOCK).toContain('\n@AGENTS.md\n');
    expect(await run(['init', '--yes'], options)).toBe(0);
    expect(readApp(app, CLAUDE_FILE)).toBe(`# Mine\n\n${CLAUDE_BLOCK}\n`);
  });

  test('a CLAUDE.md that names AGENTS.md is left as it is', async () => {
    const app = tempDir();
    writeFileSync(join(app, CLAUDE_FILE), '@AGENTS.md\n');
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '--yes'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readApp(app, CLAUDE_FILE)).toBe('@AGENTS.md\n');
    expect(readApp(app, AGENTS_FILE)).toBe(`${BLOCK}\n`);
  });

  test('asks only for CLAUDE.md when AGENTS.md is up to date', async () => {
    const app = tempDir();
    writeFileSync(join(app, AGENTS_FILE), `${BLOCK}\n`);
    writeFileSync(join(app, CLAUDE_FILE), '# Mine\n');
    const prompter = scriptedPrompter([...KEEP_FOLDERS, true]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked.at(-1)).toBe(
      'Import AGENTS.md from CLAUDE.md, so Claude Code reads it?',
    );
    expect(readApp(app, CLAUDE_FILE)).toBe(`# Mine\n\n${CLAUDE_BLOCK}\n`);
  });

  test('a start marker without its end marker: the file is left as it is', async () => {
    const app = tempDir();
    const broken = `# Mine\n\n${BLOCK_START}\nhalf a block\n`;
    writeFileSync(join(app, AGENTS_FILE), broken);
    expect(planAgents(app, DEFAULT_CONFIG.folders)).toEqual({
      changes: [],
      unclosed: [AGENTS_FILE],
    });
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '--yes'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readApp(app, AGENTS_FILE)).toBe(broken);
  });

  test('withBlock keeps the line endings of the file', () => {
    const next = withBlock('# Mine\r\n', `${BLOCK_START}\nx\n${BLOCK_END}`);
    expect(next).toBe(`# Mine\r\n\r\n${BLOCK_START}\r\nx\r\n${BLOCK_END}\r\n`);
  });
});

describe('nitro-ui-kit init', () => {
  test('--yes writes the config with the default folders and adds the theme', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '--yes'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
    expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe(THEME);
  });

  test('stops without a terminal and without --yes, and writes nothing', async () => {
    const app = tempDir();
    const result = await runCli(['init'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      'Run nitro-ui-kit init --yes to use the defaults.',
    );
    expect(readdirSync(app)).toEqual([]);
  });

  test('asks for each target folder, and adds the theme to its folder', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter(['./app/ui/', undefined, 'app\\theme']);
    expect(
      await run(['init', '--no-agents'], { cwd: app, prompter, fetch }),
    ).toBe(0);
    expect(prompter.asked).toEqual([
      'Folder for components',
      'Folder for hooks',
      'Folder for the theme',
    ]);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      ...DEFAULT_CONFIG,
      folders: { component: 'app/ui', hook: 'src/hooks', theme: 'app/theme' },
    });
    expect(existsSync(join(app, 'app/theme/theme.ts'))).toBe(true);
  });

  test('the folder prompts refuse a folder outside the app root', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter([]);
    const refusals: (string | undefined)[] = [];
    prompter.text = async ({ initialValue, validate }) => {
      refusals.push(validate?.('../ui'));
      return initialValue;
    };
    expect(
      await run(['init', '--no-agents'], { cwd: app, prompter, fetch }),
    ).toBe(0);
    expect(refusals).toEqual(
      Array(3).fill('Use a folder inside the app root, without ".."'),
    );
  });

  test('keeps an existing config when the user declines, and adds the theme with it', async () => {
    const app = tempDir();
    const config = {
      ...DEFAULT_CONFIG,
      folders: { ...DEFAULT_CONFIG.folders, theme: 'styles' },
    };
    writeConfigFile(app, config);
    const before = readFileSync(join(app, CONFIG_FILE), 'utf8');
    const prompter = scriptedPrompter([false]);
    expect(
      await run(['init', '--no-agents'], { cwd: app, prompter, fetch }),
    ).toBe(0);
    expect(prompter.asked).toEqual([
      `${CONFIG_FILE} already exists. Overwrite it?`,
    ]);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(before);
    expect(existsSync(join(app, 'styles/theme.ts'))).toBe(true);
  });

  test('overwrites an existing config when the user agrees, keeping its registry', async () => {
    const app = tempDir();
    const registry = 'http://localhost:4321/r';
    writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
    const prompter = scriptedPrompter([true, 'ui', 'hooks', 'theme']);
    expect(
      await run(['init', '--no-agents'], {
        cwd: app,
        prompter,
        fetch: folderFetch(KIT, registry),
      }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      registry,
      folders: { component: 'ui', hook: 'hooks', theme: 'theme' },
    });
    expect(existsSync(join(app, 'theme/theme.ts'))).toBe(true);
  });

  test('--yes keeps a valid existing config as it is, and adds the theme', async () => {
    const app = tempDir();
    const registry = 'http://localhost:4321/r';
    const text = `${JSON.stringify({
      registry,
      folders: { component: 'app/ui', hook: 'app/hooks', theme: 'app/theme' },
    })}\n`;
    writeFileSync(join(app, CONFIG_FILE), text);
    const prompter = scriptedPrompter([]);
    expect(
      await run(['init', '-y'], {
        cwd: app,
        prompter,
        fetch: folderFetch(KIT, registry),
      }),
    ).toBe(0);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(text);
    expect(readFileSync(join(app, 'app/theme/theme.ts'), 'utf8')).toBe(THEME);
  });

  test('--yes replaces an invalid config with the defaults', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), '{}');
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '-y'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
  });

  test('says that the config is not valid, and stops when the user keeps it', async () => {
    const app = tempDir();
    const text = '{"registry":"http://localhost:4000/r"}';
    writeFileSync(join(app, CONFIG_FILE), text);
    const prompter = scriptedPrompter([false]);
    const context = {
      cwd: app,
      args: [],
      yes: false,
      agents: true,
      prompter,
      fetch,
    };
    expect(init(context)).rejects.toThrow(
      `Kept ${CONFIG_FILE}, which is not valid. Correct it, or run nitro-ui-kit init again to replace it.`,
    );
    expect(prompter.asked).toEqual([
      `${CONFIG_FILE} is not valid. Replace it?`,
    ]);
    expect(
      await run(['init', '--no-agents'], { cwd: app, prompter, fetch }),
    ).toBe(1);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(text);
    expect(readdirSync(app)).toEqual([CONFIG_FILE]);
  });

  test('--yes keeps the registry of an invalid config, when the registry is valid', async () => {
    const app = tempDir();
    const registry = 'https://registry.example.com/r';
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify({ registry }));
    const prompter = scriptedPrompter([]);
    const sameKit = folderFetch(KIT, registry);
    expect(
      await run(['init', '-y'], { cwd: app, prompter, fetch: sameKit }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      ...DEFAULT_CONFIG,
      registry,
    });
  });

  test('replacing an invalid config keeps its registry, and drops a registry that is not a URL', async () => {
    const registry = 'https://registry.example.com/r';
    const sameKit = folderFetch(KIT, registry);
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify({ registry }));
    const prompter = scriptedPrompter([true, 'ui', 'hooks', 'theme']);
    expect(
      await run(['init', '--no-agents'], {
        cwd: app,
        prompter,
        fetch: sameKit,
      }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      registry,
      folders: { component: 'ui', hook: 'hooks', theme: 'theme' },
    });

    const other = tempDir();
    writeFileSync(join(other, CONFIG_FILE), '{"registry":"ftp://x"}');
    expect(
      await run(['init', '-y'], {
        cwd: other,
        prompter: scriptedPrompter([]),
        fetch,
      }),
    ).toBe(0);
    expect(readJson(join(other, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
  });

  test('asks before overwriting a theme the app has changed', async () => {
    const app = tempDir();
    writeConfigFile(app, DEFAULT_CONFIG);
    mkdirSync(join(app, 'src/theme'), { recursive: true });
    writeFileSync(join(app, 'src/theme/theme.ts'), 'mine');
    const prompter = scriptedPrompter([false, false]);
    expect(
      await run(['init', '--no-agents'], { cwd: app, prompter, fetch }),
    ).toBe(0);
    expect(prompter.asked[1]).toBe(
      'src/theme/theme.ts already exists. Overwrite it?',
    );
    expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe('mine');
  });

  test('rejects arguments', async () => {
    const result = await runCli(['init', 'button'], { cwd: tempDir() });
    expect(result.status).toBe(1);
    expect(result.output).toContain('takes no arguments');
  });

  describe('on Node, against a served registry', () => {
    const server = serveRegistries({ '/r': KIT, '/empty/r': tempDir() });
    afterAll(() => server.stop());

    test('init --yes adds the theme from the registry of the config', async () => {
      const app = tempDir();
      const registry = `${server.url.origin}/r`;
      writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
      const result = await runCli(['init', '--yes'], { cwd: app });
      expect(result.status).toBe(0);
      expect(result.output).toContain('Adding the kit theme');
      expect(result.output).toContain('src/theme/theme.ts');
      expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe(THEME);
    });

    test('init --yes keeps a theme the app has changed, and says how to replace it', async () => {
      const app = tempDir();
      const registry = `${server.url.origin}/r`;
      writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
      mkdirSync(join(app, 'src/theme'), { recursive: true });
      writeFileSync(join(app, 'src/theme/theme.ts'), 'mine');
      const result = await runCli(['init', '--yes'], { cwd: app });
      expect(result.status).toBe(0);
      expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe(
        'mine',
      );
      expect(result.output).toContain(
        'Kept as they are (already in the app, init --yes does not overwrite the theme):',
      );
      expect(result.output).toContain('src/theme/theme.ts (theme)');
      expect(result.output).toContain('nitro-ui-kit add <item>');
    });

    test('a registry without a theme stops init after writing the config', async () => {
      const app = tempDir();
      const registry = `${server.url.origin}/empty/r`;
      writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
      const result = await runCli(['init', '--yes'], { cwd: app });
      expect(result.status).toBe(1);
      expect(result.output).toContain(`Cannot fetch ${registry}/theme.json`);
      expect(readJson(join(app, CONFIG_FILE))).toEqual({
        ...DEFAULT_CONFIG,
        registry,
      });
    });
  });
});

describe('nitro-ui-kit init --registry', () => {
  const server = serveRegistries({ '/r': KIT, '/other/r': KIT });
  afterAll(() => server.stop());
  const registry = `${server.url.origin}/r`;
  const custom = {
    registry: `${server.url.origin}/other/r`,
    folders: { component: 'app/ui', hook: 'app/hooks', theme: 'app/theme' },
  };

  test('sets the registry of a new config, and the theme comes from it', async () => {
    const app = tempDir();
    const result = await runCli(['init', '--yes', '--registry', registry], {
      cwd: app,
    });
    expect(result.status).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      ...DEFAULT_CONFIG,
      registry,
    });
    expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe(THEME);
  });

  test('with --yes, replaces the registry of an existing config and keeps its folders', async () => {
    const app = tempDir();
    writeConfigFile(app, custom);
    const result = await runCli(['init', '-y', '--registry', registry], {
      cwd: app,
    });
    expect(result.status).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({ ...custom, registry });
    expect(existsSync(join(app, 'app/theme/theme.ts'))).toBe(true);
  });

  test('replaces the registry when the user keeps the existing config', async () => {
    const app = tempDir();
    writeConfigFile(app, custom);
    const prompter = scriptedPrompter([false]);
    expect(
      await run(['init', '--no-agents', '--registry', registry], {
        cwd: app,
        prompter,
      }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({ ...custom, registry });
  });

  test('is written when the user overwrites the existing config', async () => {
    const app = tempDir();
    writeConfigFile(app, custom);
    const prompter = scriptedPrompter([true, 'ui', 'hooks', 'theme']);
    expect(
      await run(['init', '--no-agents', '--registry', registry], {
        cwd: app,
        prompter,
      }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      registry,
      folders: { component: 'ui', hook: 'hooks', theme: 'theme' },
    });
  });

  test('without the flag, the existing registry is kept', async () => {
    const app = tempDir();
    writeConfigFile(app, custom);
    const result = await runCli(['init', '-y'], { cwd: app });
    expect(result.status).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual(custom);
  });

  test.each(['localhost:4321/r', 'file:///tmp/r', 'not a url'])(
    'rejects %p like the config field, and writes nothing',
    async (value) => {
      const app = tempDir();
      const result = await runCli(['init', '--yes', '--registry', value], {
        cwd: app,
      });
      expect(result.status).toBe(1);
      expect(result.output).toContain(`Invalid --registry "${value}"`);
      expect(result.output).toContain('Must be an http(s) URL');
      expect(existsSync(join(app, CONFIG_FILE))).toBe(false);
    },
  );

  test('is refused by other commands', async () => {
    const result = await runCli(['add', 'button', '--registry', registry], {
      cwd: tempDir(),
    });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      '--registry is an option of nitro-ui-kit init.',
    );
  });
});

describe('folders', () => {
  test.each([
    '',
    '  ',
    '/abs/ui',
    'C:/ui',
    '..',
    '../outside',
    'src/../../outside',
    'src\\..\\..\\outside',
  ])('rejects %p', (folder) => {
    expect(invalidFolderReason(folder)).toBeString();
  });

  test.each([
    ['src/ui', 'src/ui'],
    ['./src/ui/', 'src/ui'],
    ['src\\ui', 'src/ui'],
    ['.', '.'],
  ])('normalizes %p to %p', (folder, expected) => {
    expect(invalidFolderReason(folder)).toBeUndefined();
    expect(normalizeFolder(folder)).toBe(expected);
  });
});

describe('readConfig', () => {
  test('reads a config, with the default registry when it is left out', async () => {
    const app = tempDir();
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ folders: DEFAULT_CONFIG.folders }),
    );
    expect(readConfig(app)).toEqual(DEFAULT_CONFIG);
  });

  test('tells the user to run init when there is no config', async () => {
    expect(() => readConfig(tempDir())).toThrow('Run nitro-ui-kit init first.');
  });

  test('rejects a folder outside the app root', () => {
    const app = tempDir();
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({
        folders: { ...DEFAULT_CONFIG.folders, component: '../outside' },
      }),
    );
    expect(() => readConfig(app)).toThrow('at folders.component');
  });

  test('names the invalid field', () => {
    const app = tempDir();
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ folders: { component: 'ui', hook: 'hooks' } }),
    );
    expect(() => readConfig(app)).toThrow('folders.theme');
  });
});
