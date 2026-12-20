import { isHttpUrl } from './schema.ts';

/**
 * The address of a registry, as the config and the command line give it, is an
 * http(s) URL or a GitHub repository, `owner/repo`. Inside the CLI it is always a
 * URL: a repository becomes `github://owner/repo`, and its item `card`
 * `github://owner/repo/card.json`, so both kinds of registry resolve the same way.
 * The fetch of `withGitHub` answers these URLs. They are never shown, written in
 * the config, or accepted from a user or a registry.
 */
const GITHUB_PROTOCOL = 'github:';

const GITHUB_OWNER = /^[a-z0-9][a-z0-9-]*$/i;
const GITHUB_REPO = /^(?!\.{1,2}$)[a-z0-9._-]+$/i;

/** `owner/repo`. */
export function isGitHubRepo(value: string): boolean {
  const [owner, repo, ...rest] = value.split('/');
  return (
    rest.length === 0 &&
    GITHUB_OWNER.test(owner ?? '') &&
    GITHUB_REPO.test(repo ?? '')
  );
}

/** What the config accepts as a registry: an http(s) URL, or `owner/repo`. */
export function isRegistryAddress(value: string): boolean {
  return isHttpUrl(value) || isGitHubRepo(value);
}

/**
 * The URL of a registry, without trailing slashes, so the same registry always
 * compares equal. GitHub ignores the case of `owner/repo`: it is in lowercase.
 */
export function normalizeRegistry(registry: string): string {
  const url = isGitHubRepo(registry)
    ? `${GITHUB_PROTOCOL}//${registry.toLowerCase()}`
    : registry;
  return new URL(url).href.replace(/\/+$/, '');
}

/** The URL of an item of a registry. */
export function itemUrl(registry: string, name: string): string {
  return new URL(`${normalizeRegistry(registry)}/${name}.json`).href;
}

/** The registry of a built item: the folder of its URL. `https://a.dev/r/card.json` gives `https://a.dev/r`. */
export function registryOf(itemUrl: string): string {
  return normalizeRegistry(new URL('.', itemUrl).href);
}

/** A registry URL as the user knows it, and as the config holds it: `owner/repo` for a GitHub repository. */
export function shownRegistry(registry: string): string {
  return gitHubFile(`${registry}/`)?.repo ?? registry;
}

/** The repository and the file name of a `github://owner/repo/file` URL, `undefined` for another URL. */
export function gitHubFile(
  url: string,
): { repo: string; file: string } | undefined {
  const prefix = `${GITHUB_PROTOCOL}//`;
  if (!url.startsWith(prefix)) return undefined;
  const [owner, repo, ...file] = url.slice(prefix.length).split('/');
  return { repo: `${owner}/${repo}`, file: file.join('/') };
}
