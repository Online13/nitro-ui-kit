import { describe, expect, test } from 'bun:test';
import { splitPinned, waitForPublished } from '../src/published.ts';

const LAYER = { name: 'nitro-ui-layer', version: '0.8.0' };
const SCOPED = { name: '@scope/pkg', version: '1.0.0' };

const published = (...versions: string[]) =>
  Response.json({
    versions: Object.fromEntries(versions.map((version) => [version, {}])),
  });

/**
 * Runs `waitForPublished` with a clock that only `delay` moves. `answer` gives the
 * response for a package name and the number of the try, from 1.
 */
async function run(
  versions: { name: string; version: string }[],
  answer: (name: string, attempt: number) => Response,
) {
  const urls: string[] = [];
  const delays: number[] = [];
  const attempts = new Map<string, number>();
  let time = 0;
  let error: Error | undefined;
  try {
    await waitForPublished(versions, {
      timeoutMs: 40_000,
      intervalMs: 15_000,
      now: () => time,
      delay: async (ms) => {
        delays.push(ms);
        time += ms;
      },
      fetch: async (input) => {
        const url = new URL(String(input));
        urls.push(url.href);
        const name = decodeURIComponent(url.pathname.slice(1));
        const attempt = (attempts.get(name) ?? 0) + 1;
        attempts.set(name, attempt);
        return answer(name, attempt);
      },
    });
  } catch (caught) {
    error = caught as Error;
  }
  return { urls, delays, attempts, error };
}

describe('splitPinned', () => {
  test('keeps the exact versions, once each', () => {
    expect(
      splitPinned([
        'nitro-ui-layer@0.8.0',
        '@scope/pkg@1.0.0',
        'nitro-ui-layer@0.8.0',
        'beta@2.0.0-beta.1',
      ]),
    ).toEqual({
      pinned: [LAYER, SCOPED, { name: 'beta', version: '2.0.0-beta.1' }],
      unpinned: [],
    });
  });

  test('sets apart the dependencies without an exact version', () => {
    const others = ['a', '@scope/b', 'c@^1.2.0', 'd@1.x', 'e@latest', 'f@1.2'];
    expect(splitPinned(others)).toEqual({ pinned: [], unpinned: others });
  });
});

describe('waitForPublished', () => {
  test('does not wait when every version is on npm', async () => {
    const { delays, error } = await run([LAYER, SCOPED], (name) =>
      name === LAYER.name ? published('0.7.0', '0.8.0') : published('1.0.0'),
    );
    expect(error).toBeUndefined();
    expect(delays).toEqual([]);
  });

  test('waits for a version that arrives, and asks again for that one only', async () => {
    const { urls, delays, attempts, error } = await run(
      [LAYER, SCOPED],
      (name, attempt) => {
        if (name === SCOPED.name) return published('1.0.0');
        return attempt < 3 ? published('0.7.0') : published('0.7.0', '0.8.0');
      },
    );
    expect(error).toBeUndefined();
    expect(delays).toEqual([15_000, 15_000]);
    expect(attempts.get(LAYER.name)).toBe(3);
    expect(attempts.get(SCOPED.name)).toBe(1);
    // Never the same URL twice, or the CDN of npm could repeat its old answer.
    expect(new Set(urls).size).toBe(urls.length);
  });

  test('fails at the timeout and names each missing version', async () => {
    const { delays, error } = await run(
      [LAYER, SCOPED, { name: 'here', version: '1.0.0' }],
      (name) => {
        if (name === SCOPED.name) return new Response('', { status: 404 });
        return name === 'here' ? published('1.0.0') : published('0.7.0');
      },
    );
    expect(delays).toEqual([15_000, 15_000, 10_000]);
    expect(error?.message).toBe(
      'Gave up after 40 seconds:\n' +
        '- nitro-ui-layer@0.8.0 is not on npm\n' +
        '- @scope/pkg@1.0.0 is not on npm',
    );
  });

  test('tries again after a network error and a server error', async () => {
    const { delays, error } = await run([LAYER], (_, attempt) => {
      if (attempt === 1) throw new Error('connection reset');
      if (attempt === 2) return new Response('', { status: 503 });
      return published('0.8.0');
    });
    expect(error).toBeUndefined();
    expect(delays).toHaveLength(2);
  });

  test('does not call a version missing when npm cannot be read', async () => {
    const { error } = await run([LAYER, SCOPED], (name) => {
      if (name === LAYER.name) throw new Error('connection reset');
      return new Response('', { status: 503 });
    });
    expect(error?.message).toContain(
      'nitro-ui-layer@0.8.0 could not be checked: connection reset',
    );
    expect(error?.message).toContain(
      '@scope/pkg@1.0.0 could not be checked: npm answered 503',
    );
    expect(error?.message).not.toContain('is not on npm');
  });
});
