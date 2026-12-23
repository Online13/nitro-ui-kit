import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
 * The scenes of the first figure of the landing page (src/components/home-stack.astro): what
 * `add` copies for a component, and its source. Both are read from the kit at build time, so the
 * figure always shows what the CLI writes.
 */
const kit = join(process.cwd(), '../../packages/kit');

interface RegistryItem {
  name: string;
  title: string;
  registryDependencies: string[];
}

export interface Scene {
  name: string;
  /** The titles of the items `add` copies: the component, then what it needs. */
  items: string[];
  /** The source, with its imports as the CLI writes them in the default folders. */
  code: string;
  /** The lines that use another item of the kit: line number, from 1, to the file of that item. */
  uses: Map<number, string>;
}

const registry: { items: RegistryItem[] } = JSON.parse(
  readFileSync(join(kit, 'registry.json'), 'utf8'),
);

function findItem(name: string): RegistryItem {
  const item = registry.items.find((item) => item.name === name);
  if (!item) throw new Error(`No item ${name} in the registry of the kit.`);
  return item;
}

export function scene(name: string): Scene {
  // The loop also visits the names it adds, so it reaches the dependencies of the dependencies.
  const names = new Set([name]);
  for (const added of names)
    for (const needed of findItem(added).registryDependencies)
      names.add(needed);

  const code = readFileSync(join(kit, `components/${name}.tsx`), 'utf8')
    .trimEnd()
    .replaceAll("'@kit/components/", "'./")
    .replaceAll("'@kit/", "'../../");

  // The name of each imported component, and the file it comes from.
  const files = new Map<string, string>();
  for (const [, imported, file] of code.matchAll(
    /import \{([^}]*)\} from '\.\/([^']+)'/g,
  ))
    for (const part of imported.split(','))
      if (part.trim()) files.set(part.trim(), `${file}.tsx`);

  const uses = new Map<number, string>();
  for (const [index, line] of code.split('\n').entries()) {
    const from = /from '\.\/([^']+)'/.exec(line);
    const tag = /(?<![\w.])<(\w+)(?=[\s/>]|$)/.exec(line);
    const file = from ? `${from[1]}.tsx` : tag && files.get(tag[1]);
    if (file) uses.set(index + 1, file);
  }

  return {
    name,
    items: [...names].map((name) => findItem(name).title),
    code,
    uses,
  };
}
