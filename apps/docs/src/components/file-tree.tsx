import { asMarkdown } from 'fumadocs-core/server';

interface Entry {
  name: string;
  folder: boolean;
  children: Entry[];
}

/** The text without its empty lines and the indent its lines have in common. */
function dedent(text: string) {
  const lines = text.split('\n').filter((line) => line.trim());
  const indent = Math.min(...lines.map((line) => line.search(/\S/)));
  return lines.map((line) => line.slice(indent).trimEnd());
}

/** Reads a tree written as text: two spaces per level, and a `/` at the end of a folder. */
function parse(lines: string[]): Entry[] {
  const root: Entry[] = [];
  // The list of entries of each level, down to the last folder read.
  const levels = [root];
  for (const line of lines) {
    const name = line.trim();
    const level = line.search(/\S/) / 2;
    if (!levels[level]) throw new Error(`FileTree: wrong indent at "${name}"`);
    const entry = { name, folder: name.endsWith('/'), children: [] };
    levels[level].push(entry);
    levels.length = level + 1;
    if (entry.folder) levels.push(entry.children);
  }
  return root;
}

function Entries({ entries, added }: { entries: Entry[]; added: string[] }) {
  return (
    <ul>
      {entries.map(({ name, folder, children }) => (
        <li key={name}>
          <span
            data-folder={folder ? '' : undefined}
            data-added={added.includes(name) ? '' : undefined}
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              {folder ? (
                <path d="M1.75 4c0-.7.55-1.25 1.25-1.25h3l1.5 1.75H13c.7 0 1.25.55 1.25 1.25V12c0 .7-.55 1.25-1.25 1.25H3c-.7 0-1.25-.55-1.25-1.25V4Z" />
              ) : (
                <path d="M9 1.75H4.5c-.7 0-1.25.55-1.25 1.25v10c0 .7.55 1.25 1.25 1.25h7c.7 0 1.25-.55 1.25-1.25V5.5L9 1.75Zm0 0V5.5h3.75" />
              )}
            </svg>
            {name}
          </span>
          {children.length > 0 && <Entries entries={children} added={added} />}
        </li>
      ))}
    </ul>
  );
}

/**
 * A tree of files and folders. `tree` is the text of the tree: see `parse`. In a page, indent every
 * line of it by four spaces: MDX removes two of them from each line, and would flatten the tree
 * without them. The Markdown output of the page has that text, in a code block.
 * `added` names the entries to mark as new: only the landing page has a style for them.
 */
export function FileTree({
  tree,
  added = [],
}: {
  tree: string;
  added?: string[];
}) {
  const lines = dedent(tree);
  if (asMarkdown()) return `\`\`\`txt\n${lines.join('\n')}\n\`\`\``;

  return (
    <div className="file-tree not-prose">
      <Entries entries={parse(lines)} added={added} />
    </div>
  );
}
