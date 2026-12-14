import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Config } from './config.ts';

/** The file coding agents read. `init` writes the kit instructions in it. */
export const AGENTS_FILE = 'AGENTS.md';
/** The file Claude Code reads in place of `AGENTS.md`. `init` never creates it. */
export const CLAUDE_FILE = 'CLAUDE.md';

export const BLOCK_START = '<!-- nitro-ui-kit:start -->';
export const BLOCK_END = '<!-- nitro-ui-kit:end -->';

/** The instructions for coding agents, between the two markers, with the folders of the config. */
export function agentsBlock(folders: Config['folders']): string {
  return `${BLOCK_START}

## nitro-ui-kit

This app uses [nitro-ui-kit](https://nitro-ui-kit.dev), a component kit for NitroUI. The kit is in alpha, like NitroUI: its components, its CLI and its registry format change between releases. Do not write kit or NitroUI code from memory.

- **Read the code first.** The kit components are source files of this app, in \`${folders.component}\`. Read the file of a component before you use it: it is the reference for its props and its parts. A subfolder holds the components of another registry.
- **See what is in the app.** Run \`npx nitro-ui-kit info --json\`: the registries of the app, the components each one offers, and which are installed.
- **Read the docs for the rest.** The index is https://nitro-ui-kit.dev/llms.txt. Each page has a markdown version, for example https://nitro-ui-kit.dev/docs/components/button.md.
- **Add a component with the CLI.** Run \`npx nitro-ui-kit add <name>\`. Do not write a kit component by hand, and do not copy one from another project. \`info\` lists the components.
- **Look before you overwrite.** \`add\` with \`--yes\` overwrites a component that is already in the app, and the changes this app made to it. Run \`npx nitro-ui-kit add <name> --diff\` first: it shows the lines that would change, and writes nothing.
- **Style with the theme tokens.** Colors, spacing, radius, typography and sizes come from \`${folders.theme}/theme.ts\`. Do not write a color or a size as a literal value.
- **This is NitroUI, not React Native.** Use the NitroUI primitives and the kit components. A React Native API or package does not work here unless the NitroUI docs say so.
- **Assemble components from their parts.** A kit component is built from parts you arrange, such as \`Button\` with \`ButtonText\`. Look at the parts the file exports before you add a prop.

The folders are in \`nitro-ui-kit.config.json\`. \`nitro-ui-kit init\` writes this block and updates it: change the text outside the markers, not inside.

${BLOCK_END}`;
}

/** The block of `CLAUDE.md`: it imports `AGENTS.md`, so the instructions stay in one file. */
export const CLAUDE_BLOCK = `${BLOCK_START}
@${AGENTS_FILE}
${BLOCK_END}`;

/**
 * The text of a file once it holds `block`: `undefined` when it already does.
 * - no file (`undefined`), or an empty one: the block alone;
 * - a file with the two markers: what is between them is replaced;
 * - a file without them: the block is added at the end.
 * A start marker without an end marker after it gives `'unclosed'`: where the
 * block stops is not known, so the file must stay as it is.
 */
export function withBlock(
  text: string | undefined,
  block: string,
): string | undefined | 'unclosed' {
  if (text === undefined || text.trim() === '') return `${block}\n`;
  // Written with the line endings of the file.
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const local = block.replaceAll('\n', eol);

  const start = text.indexOf(BLOCK_START);
  let next: string;
  if (start === -1) {
    next = `${text.trimEnd()}${eol}${eol}${local}${eol}`;
  } else {
    const end = text.indexOf(BLOCK_END, start);
    if (end === -1) return 'unclosed';
    next = text.slice(0, start) + local + text.slice(end + BLOCK_END.length);
  }
  return next === text ? undefined : next;
}

/** A change `init` makes for coding agents. */
export interface AgentsChange {
  file: string;
  /** Whether the file is new, gets the block, or has its block replaced. */
  action: 'create' | 'add' | 'update';
  text: string;
}

export interface AgentsPlan {
  changes: AgentsChange[];
  /** Files with a start marker and no end marker: left as they are. */
  unclosed: string[];
}

function read(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
}

function change(
  file: string,
  text: string | undefined,
  block: string,
  plan: AgentsPlan,
): void {
  const next = withBlock(text, block);
  if (next === undefined) return;
  if (next === 'unclosed') {
    plan.unclosed.push(file);
    return;
  }
  plan.changes.push({
    file,
    action:
      text === undefined
        ? 'create'
        : text.includes(BLOCK_START)
          ? 'update'
          : 'add',
    text: next,
  });
}

/**
 * What `init` has to write so that coding agents read the kit instructions:
 * - `AGENTS.md` gets the block of instructions;
 * - a `CLAUDE.md` that exists and does not name `AGENTS.md` gets a block that
 *   imports it. A `CLAUDE.md` that names it already is left as it is, and so is
 *   an app without `CLAUDE.md`.
 * Nothing is written here: see `writeAgentsPlan`.
 */
export function planAgents(
  cwd: string,
  folders: Config['folders'],
): AgentsPlan {
  const plan: AgentsPlan = { changes: [], unclosed: [] };
  change(AGENTS_FILE, read(join(cwd, AGENTS_FILE)), agentsBlock(folders), plan);

  const claude = read(join(cwd, CLAUDE_FILE));
  if (claude !== undefined) {
    const outside = withoutBlock(claude);
    if (outside === 'unclosed') {
      plan.unclosed.push(CLAUDE_FILE);
    } else if (!outside.includes(AGENTS_FILE)) {
      change(CLAUDE_FILE, claude, CLAUDE_BLOCK, plan);
    }
  }
  return plan;
}

/** The text of a file without its block, to see what the app itself wrote. */
function withoutBlock(text: string): string | 'unclosed' {
  const start = text.indexOf(BLOCK_START);
  if (start === -1) return text;
  const end = text.indexOf(BLOCK_END, start);
  if (end === -1) return 'unclosed';
  return text.slice(0, start) + text.slice(end + BLOCK_END.length);
}

export function writeAgentsPlan(cwd: string, plan: AgentsPlan): void {
  for (const { file, text } of plan.changes) {
    writeFileSync(join(cwd, file), text);
  }
}
