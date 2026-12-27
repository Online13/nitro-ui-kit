import semver from 'semver';
import { CliError } from './errors.ts';
import { packageName } from './install.ts';
import type { Fetch } from './resolve.ts';

const NPM_REGISTRY = 'https://registry.npmjs.org';

/** The npm metadata package managers read to install: smaller than the full one. */
const INSTALL_METADATA = 'application/vnd.npm.install-v1+json';

export interface PinnedVersion {
  name: string;
  version: string;
}

/**
 * Splits dependencies into the exact versions, and the others: no version, a range
 * or a tag. Those name no single version to look for. Without duplicates.
 */
export function splitPinned(dependencies: string[]): {
  pinned: PinnedVersion[];
  unpinned: string[];
} {
  const pinned: PinnedVersion[] = [];
  const unpinned: string[] = [];
  for (const dependency of new Set(dependencies)) {
    const name = packageName(dependency);
    const version = semver.valid(dependency.slice(name.length + 1));
    if (version === null) unpinned.push(dependency);
    else pinned.push({ name, version });
  }
  return { pinned, unpinned };
}

export interface WaitOptions {
  /** How long to wait for the missing versions, in total. */
  timeoutMs: number;
  /** Time between two checks. */
  intervalMs: number;
  log?: (message: string) => void;
  fetch?: Fetch;
  delay?: (ms: number) => Promise<void>;
  now?: () => number;
}

/**
 * Returns once every version is on npm, at once when they all are. Throws a
 * `CliError` that names each version still missing after `timeoutMs`, and each one
 * that could not be checked, with the reason.
 */
export async function waitForPublished(
  versions: PinnedVersion[],
  {
    timeoutMs,
    intervalMs,
    log = () => {},
    fetch: fetchMetadata = fetch,
    delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now = Date.now,
  }: WaitOptions,
): Promise<void> {
  const deadline = now() + timeoutMs;
  let pending = versions;
  while (true) {
    const problems = await Promise.all(
      pending.map((version) => findProblem(version, fetchMetadata)),
    );
    pending = pending.filter((_, index) => problems[index] !== undefined);
    if (pending.length === 0) return;

    const list = problems
      .filter((problem) => problem !== undefined)
      .map((problem) => `- ${problem}`)
      .join('\n');
    const remaining = deadline - now();
    if (remaining <= 0) {
      throw new CliError(
        `Gave up after ${Math.round(timeoutMs / 1000)} seconds:\n${list}`,
      );
    }
    log(`Waiting for npm:\n${list}`);
    await delay(Math.min(intervalMs, remaining));
  }
}

/** Why a version cannot be counted as published, or `undefined` when it is on npm. */
async function findProblem(
  { name, version }: PinnedVersion,
  fetchMetadata: Fetch,
): Promise<string | undefined> {
  const label = `${name}@${version}`;
  // npm's CDN keeps an answer for 5 minutes: a new query string goes past it.
  const url = `${NPM_REGISTRY}/${name.replace('/', '%2F')}?t=${crypto.randomUUID()}`;
  try {
    const response = await fetchMetadata(url, {
      headers: { accept: INSTALL_METADATA },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) return `${label} is not on npm`;
    if (!response.ok) {
      return `${label} could not be checked: npm answered ${response.status}`;
    }
    const { versions } = (await response.json()) as {
      versions: Record<string, unknown>;
    };
    return Object.hasOwn(versions, version)
      ? undefined
      : `${label} is not on npm`;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `${label} could not be checked: ${reason}`;
  }
}
