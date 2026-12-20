import { execFile } from 'node:child_process';
import { gitHubFile, registryOf, shownRegistry } from './address.ts';
import { checkImports, checkNames, toBuiltItem } from './build.ts';
import { CliError } from './errors.ts';
import {
  FETCH_TIMEOUT_MS,
  fetchJson,
  fetchText,
  type Fetch,
  type ResolvedItem,
} from './resolve.ts';
import {
  CATALOG_FILE,
  parseCatalog,
  parseSourceIndex,
  type BuiltItem,
  type SourceIndex,
} from './schema.ts';

/** The source index, at the root of the repository. */
const INDEX_FILE = 'registry.json';

/** Gives the SHA of the last commit of the default branch of `owner/repo`. Tests replace it. */
export type HeadCommit = (repo: string) => Promise<string>;

/** A GitHub repository read at one commit. */
interface Repository {
  index: SourceIndex;
  /** The text of a file, `undefined` when the repository does not have it. */
  read: (path: string) => Promise<string | undefined>;
}

/**
 * A fetch that also answers the `github://owner/repo/<file>` URLs (see
 * `normalizeRegistry`), as a server that holds the built registry would: the
 * catalog for `index.json`, a built item for `<name>.json`, both made from the
 * `registry.json` and the sources of the repository.
 *
 * A repository is opened once: every file comes from the same commit, also when
 * someone pushes while the command runs.
 */
export function withGitHub(
  fetch: Fetch,
  headCommit: HeadCommit = gitHeadCommit,
): Fetch {
  const repositories = new Map<string, Promise<Repository>>();
  return async (url, init) => {
    const address = gitHubFile(url);
    if (!address) return fetch(url, init);
    const { repo, file } = address;
    let opening = repositories.get(repo);
    if (!opening) {
      opening = openRepository(repo, fetch, headCommit);
      repositories.set(repo, opening);
    }
    const repository = await opening;
    return Response.json(
      file === CATALOG_FILE
        ? repository.index
        : await buildItem(repo, file.replace(/\.json$/, ''), repository),
    );
  };
}

async function openRepository(
  repo: string,
  fetch: Fetch,
  headCommit: HeadCommit,
): Promise<Repository> {
  // The files are read at a commit, not at a branch: GitHub caches the files of a
  // branch for minutes, so they can be older than the last push.
  const commit = await headCommit(repo);
  const read = async (path: string) => {
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    const url = `https://raw.githubusercontent.com/${repo}/${commit}/${encoded}`;
    const { status, text } = await fetchText(url, fetch, FETCH_TIMEOUT_MS);
    if (status === 404) return undefined;
    if (status !== 200) {
      throw new CliError(`Cannot fetch ${url}: HTTP ${status}`);
    }
    return text;
  };

  const text = await read(INDEX_FILE);
  if (text === undefined) throw unreadable(repo);
  const source = `${INDEX_FILE} of ${repo}`;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new CliError(
      `The ${source} is not valid JSON: ${(error as Error).message}`,
    );
  }
  const index = parseSourceIndex(data, source);
  throwErrors(repo, checkNames(index.items));
  return { index, read };
}

/** Same error for the three cases: GitHub does not tell a private repository from a missing one. */
function unreadable(repo: string): CliError {
  return new CliError(
    `Cannot read the GitHub repository ${repo}: it does not exist, it is private, or it has no ${INDEX_FILE} at its root.`,
  );
}

function throwErrors(repo: string, errors: string[]): void {
  if (errors.length === 0) return;
  throw new CliError(
    `The registry ${repo} has errors:\n${errors.map((error) => `- ${error}`).join('\n')}`,
  );
}

async function buildItem(
  repo: string,
  name: string,
  { index, read }: Repository,
): Promise<BuiltItem> {
  const item = index.items.find((item) => item.name === name);
  if (!item) throw new CliError(`The registry ${repo} has no item "${name}".`);
  const errors: string[] = [];
  const files = await Promise.all(
    item.files.map(async (file) => {
      const content = await read(file.path);
      if (content === undefined) {
        errors.push(`Item "${name}": file ${file.path} does not exist.`);
      }
      return { ...file, content: content ?? '' };
    }),
  );
  throwErrors(repo, errors);
  return toBuiltItem(item, files);
}

/**
 * Checks the `@kit/*` imports of the resolved items that come from a GitHub
 * repository, with the rules of the build: no build has checked them. `fetch` is
 * the one of `withGitHub`.
 */
export async function checkGitHubImports(
  resolved: ResolvedItem[],
  fetch: Fetch,
): Promise<void> {
  const remote = new Map(resolved.map(({ url, item }) => [url, item]));
  const errors = new Map<string, string[]>();
  for (const { url, item } of resolved) {
    if (!gitHubFile(url)) continue;
    const registry = registryOf(url);
    const catalogUrl = `${registry}/${CATALOG_FILE}`;
    const catalog = parseCatalog(
      await fetchJson(catalogUrl, fetch, FETCH_TIMEOUT_MS),
      catalogUrl,
    );
    const items = new Map(catalog.items.map((item) => [item.name, item]));
    const repo = shownRegistry(registry);
    errors.set(repo, [
      ...(errors.get(repo) ?? []),
      ...checkImports(item, item.files, items, remote),
    ]);
  }
  for (const [repo, list] of errors) throwErrors(repo, list);
}

/** What git says, without credentials, of a repository that is private or does not exist. */
const NO_ACCESS = /could not read Username|Authentication failed|not found/i;

/** Asks GitHub with `git ls-remote`. `git` is the command to run. */
export function gitHeadCommit(repo: string, git = 'git'): Promise<string> {
  // Anonymous: no credential helper, no question, no window.
  const args = [
    '-c',
    'credential.helper=',
    'ls-remote',
    `https://github.com/${repo}.git`,
    'HEAD',
  ];
  const env = {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_ASKPASS: '',
    LC_ALL: 'C',
  };
  return new Promise((resolve, reject) => {
    execFile(
      git,
      args,
      { env, timeout: FETCH_TIMEOUT_MS },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            error.code === 'ENOENT'
              ? new CliError(
                  `Cannot read the GitHub repository ${repo}: git is not installed. Install git (https://git-scm.com), then run the command again.`,
                )
              : NO_ACCESS.test(stderr)
                ? unreadable(repo)
                : new CliError(
                    `Cannot read the GitHub repository ${repo}: ${
                      error.killed
                        ? `no answer after ${FETCH_TIMEOUT_MS / 1000} s.`
                        : stderr.trim() || error.message
                    }`,
                  ),
          );
          return;
        }
        // No line for HEAD: the repository has no commit.
        const commit = /^([0-9a-f]{40,64})\tHEAD$/m.exec(stdout)?.[1];
        if (commit) resolve(commit);
        else reject(unreadable(repo));
      },
    );
  });
}
