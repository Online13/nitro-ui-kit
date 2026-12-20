import { afterAll, describe, expect, test } from 'bun:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  argumentUrl,
  dependencyUrl,
  resolveItems,
  type Fetch,
} from '../src/resolve.ts';
import {
  buildFixture,
  createApp,
  runCli,
  serveRegistries,
  tempDir,
} from './helpers.ts';

const REGISTRY = 'https://kit.dev/r';

function item(name: string, registryDependencies?: string[]) {
  return {
    name,
    type: 'component',
    title: name,
    description: `The ${name} component.`,
    files: [{ path: `components/${name}.tsx`, type: 'component', content: '' }],
    ...(registryDependencies && { registryDependencies }),
  };
}

/** A fetch that serves `items` by URL and records the fetched URLs. */
function fakeFetch(
  items: Record<string, unknown>,
): Fetch & { calls: string[] } {
  const calls: string[] = [];
  const fetchItem = async (url: string) => {
    calls.push(url);
    if (!(url in items)) return new Response('Not found', { status: 404 });
    return Response.json(items[url]);
  };
  return Object.assign(fetchItem, { calls });
}

describe('argumentUrl', () => {
  test('a name points to the configured registry', () => {
    expect(argumentUrl('button', REGISTRY)).toBe(
      'https://kit.dev/r/button.json',
    );
    expect(argumentUrl('button', `${REGISTRY}/`)).toBe(
      'https://kit.dev/r/button.json',
    );
  });

  test('a URL stays as is', () => {
    expect(argumentUrl('https://other.dev/r/card.json', REGISTRY)).toBe(
      'https://other.dev/r/card.json',
    );
  });

  test('<owner>/<repo>/<item> is an item of a GitHub repository', () => {
    expect(argumentUrl('Acme/UI/card', REGISTRY, { acme: REGISTRY })).toBe(
      'github://acme/ui/card.json',
    );
  });

  test('anything else is rejected', () => {
    expect(() => argumentUrl('Button', REGISTRY)).toThrow(
      '"Button" is not an item name (kebab-case), a <registry>/<item> name, an item of a GitHub repository (<owner>/<repo>/<item>) or an http(s) URL.',
    );
    expect(() => argumentUrl('../button', REGISTRY)).toThrow();
    expect(() => argumentUrl('a/b/c/d', REGISTRY, { a: REGISTRY })).toThrow();
    expect(() => argumentUrl('acme/ui/Card', REGISTRY)).toThrow();
  });

  test('<registry>/<item> is looked up in the registry of that name', () => {
    const registries = { acme: 'https://acme.dev/r/' };
    expect(argumentUrl('acme/card', REGISTRY, registries)).toBe(
      'https://acme.dev/r/card.json',
    );
    expect(() => argumentUrl('nope/card', REGISTRY, registries)).toThrow(
      'No registry is named "nope" in the config. Its registries: acme. Add an item of a new registry by its URL, or by its GitHub repository: nitro-ui-kit add <url>, nitro-ui-kit add <owner>/<repo>/<item>',
    );
    expect(() => argumentUrl('nope/card', REGISTRY)).toThrow(
      'It names no registry yet.',
    );
  });
});

describe('dependencyUrl', () => {
  test('a bare name points to the registry of the declaring item', () => {
    expect(dependencyUrl('badge', 'https://other.dev/r/card.json')).toBe(
      'https://other.dev/r/badge.json',
    );
  });

  test('a URL stays as is', () => {
    expect(
      dependencyUrl(
        'https://kit.dev/r/text.json',
        'https://other.dev/r/card.json',
      ),
    ).toBe('https://kit.dev/r/text.json');
  });
});

describe('resolveItems', () => {
  test('resolves items and their dependencies, arguments first', async () => {
    const fetchItem = fakeFetch({
      [`${REGISTRY}/button.json`]: item('button', ['pressable', 'text']),
      [`${REGISTRY}/pressable.json`]: item('pressable', ['use-press']),
      [`${REGISTRY}/text.json`]: item('text'),
      [`${REGISTRY}/use-press.json`]: item('use-press'),
    });
    const resolved = await resolveItems(['button'], REGISTRY, fetchItem);
    expect(resolved.map(({ item }) => item.name)).toEqual([
      'button',
      'pressable',
      'text',
      'use-press',
    ]);
    expect(resolved[1]?.url).toBe(`${REGISTRY}/pressable.json`);
  });

  describe('requested and dependency items', () => {
    const fetchItem = () =>
      fakeFetch({
        [`${REGISTRY}/button.json`]: item('button', ['pressable', 'text']),
        [`${REGISTRY}/pressable.json`]: item('pressable', ['use-press']),
        [`${REGISTRY}/text.json`]: item('text'),
        [`${REGISTRY}/use-press.json`]: item('use-press'),
        'https://other.dev/r/card.json': item('card', ['badge']),
        'https://other.dev/r/badge.json': item('badge'),
      });
    const flags = (
      resolved: { item: { name: string }; requested: boolean }[],
    ) =>
      Object.fromEntries(
        resolved.map(({ item, requested }) => [item.name, requested]),
      );

    test('named items are requested; direct and transitive dependencies are not', async () => {
      const resolved = await resolveItems(['button'], REGISTRY, fetchItem());
      expect(flags(resolved)).toEqual({
        button: true,
        pressable: false,
        text: false,
        'use-press': false,
      });
    });

    test('an item both named and depended on is requested', async () => {
      const resolved = await resolveItems(
        ['button', 'text', 'use-press'],
        REGISTRY,
        fetchItem(),
      );
      expect(flags(resolved)).toEqual({
        button: true,
        text: true,
        'use-press': true,
        pressable: false,
      });
    });

    test('an item named by URL is requested, as is the same item by name', async () => {
      const resolved = await resolveItems(
        ['https://other.dev/r/card.json', `${REGISTRY}/text.json`],
        REGISTRY,
        fetchItem(),
      );
      expect(flags(resolved)).toEqual({ card: true, text: true, badge: false });
      const again = await resolveItems(
        ['button', `${REGISTRY}/text.json`],
        REGISTRY,
        fetchItem(),
      );
      expect(flags(again).text).toBe(true);
    });
  });

  test('fetches each URL once', async () => {
    const fetchItem = fakeFetch({
      [`${REGISTRY}/button.json`]: item('button', ['text']),
      [`${REGISTRY}/chip.json`]: item('chip', ['text']),
      [`${REGISTRY}/text.json`]: item('text'),
    });
    const resolved = await resolveItems(
      ['button', 'chip', 'button', `${REGISTRY}/text.json`],
      REGISTRY,
      fetchItem,
    );
    expect(resolved.map(({ item }) => item.name)).toEqual([
      'button',
      'chip',
      'text',
    ]);
    expect(fetchItem.calls.toSorted()).toEqual([
      `${REGISTRY}/button.json`,
      `${REGISTRY}/chip.json`,
      `${REGISTRY}/text.json`,
    ]);
  });

  test('stops on cycles', async () => {
    const fetchItem = fakeFetch({
      [`${REGISTRY}/a.json`]: item('a', ['b']),
      [`${REGISTRY}/b.json`]: item('b', ['a']),
    });
    const resolved = await resolveItems(['a'], REGISTRY, fetchItem);
    expect(resolved.map(({ item }) => item.name)).toEqual(['a', 'b']);
    expect(fetchItem.calls).toHaveLength(2);
  });

  test('a bare dependency of a third-party item stays in its registry', async () => {
    const other = 'https://other.dev/r';
    const fetchItem = fakeFetch({
      [`${other}/card.json`]: item('card', ['badge', `${REGISTRY}/text.json`]),
      [`${other}/badge.json`]: item('badge'),
      [`${REGISTRY}/text.json`]: item('text'),
    });
    const resolved = await resolveItems(
      [`${other}/card.json`],
      REGISTRY,
      fetchItem,
    );
    expect(resolved.map(({ url }) => url)).toEqual([
      `${other}/card.json`,
      `${other}/badge.json`,
      `${REGISTRY}/text.json`,
    ]);
  });

  test('an invalid item stops with its URL and the schema error', async () => {
    const fetchItem = fakeFetch({
      [`${REGISTRY}/button.json`]: item('button', ['text']),
      [`${REGISTRY}/text.json`]: { ...item('text'), files: [] },
    });
    const error = resolveItems(['button'], REGISTRY, fetchItem);
    await expect(error).rejects.toThrow(`Invalid item ${REGISTRY}/text.json`);
    await expect(error).rejects.toThrow('at files');
  });

  test('a missing item stops with its URL', async () => {
    await expect(
      resolveItems(['nope'], REGISTRY, fakeFetch({})),
    ).rejects.toThrow(
      `Cannot fetch ${REGISTRY}/nope.json: HTTP 404 (no such item)`,
    );
  });

  test('a network error stops with the URL', async () => {
    const failing: Fetch = async () => {
      throw new TypeError('fetch failed', {
        cause: new Error('getaddrinfo ENOTFOUND kit.dev'),
      });
    };
    await expect(resolveItems(['button'], REGISTRY, failing)).rejects.toThrow(
      `Cannot fetch ${REGISTRY}/button.json: getaddrinfo ENOTFOUND kit.dev`,
    );
  });

  test('a registry that does not answer stops after the timeout', async () => {
    const stalled: Fetch = (_url, init) =>
      new Promise((_resolve, reject) =>
        init?.signal?.addEventListener('abort', () =>
          reject(init.signal?.reason),
        ),
      );
    await expect(
      resolveItems(['button'], REGISTRY, stalled, 50),
    ).rejects.toThrow(
      `Cannot fetch ${REGISTRY}/button.json: no answer after 0.05 s.`,
    );
  });

  test('the timeout covers real fetch, headers and body', async () => {
    const server = Bun.serve({
      port: 0,
      idleTimeout: 0,
      fetch(request) {
        // `/headers/`: never answers. `/body/`: sends headers, never ends the body.
        if (new URL(request.url).pathname.startsWith('/headers/')) {
          return new Promise<Response>(() => {});
        }
        return new Response(new ReadableStream({ start() {} }));
      },
    });
    try {
      for (const path of ['headers', 'body']) {
        const registry = `${server.url.origin}/${path}`;
        await expect(
          resolveItems(['button'], registry, fetch, 200),
        ).rejects.toThrow(
          `Cannot fetch ${registry}/button.json: no answer after 0.2 s.`,
        );
      }
    } finally {
      server.stop(true);
    }
  });

  test('a response that is not JSON stops with the URL', async () => {
    const html: Fetch = async () => new Response('<html>');
    await expect(resolveItems(['button'], REGISTRY, html)).rejects.toThrow(
      `${REGISTRY}/button.json is not valid JSON.`,
    );
  });
});

describe('nitro-ui-kit add (resolve)', () => {
  const server = serveRegistries({
    '/r': buildFixture('kit'),
    '/other/r': buildFixture('third-party'),
  });
  const registry = `${server.url.origin}/r`;
  afterAll(() => server.stop());

  test('resolves an item and its dependencies from the configured registry', async () => {
    const app = createApp(registry);
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.output).toContain(
      'Resolved 4 items: button, pressable, text, use-press',
    );
    expect(result.status).toBe(0);
  });

  test('resolves an item of a third-party registry by URL', async () => {
    const app = createApp(registry);
    const result = await runCli(
      ['add', `${server.url.origin}/other/r/card.json`, 'text'],
      { cwd: app },
    );
    expect(result.output).toContain('Resolved 3 items: card, text, badge');
    expect(result.status).toBe(0);
  });

  test('stops when an item does not exist', async () => {
    const app = createApp(registry);
    const result = await runCli(['add', 'nope'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.output).toContain(`Cannot fetch ${registry}/nope.json`);
  });

  test('stops and tells the user to run init without a config', async () => {
    const result = await runCli(['add', 'button'], { cwd: tempDir() });
    expect(result.status).toBe(1);
    expect(result.output).toContain('Run nitro-ui-kit init first.');
  });

  test('stops when no item is named', async () => {
    const result = await runCli(['add'], { cwd: createApp(registry) });
    expect(result.status).toBe(1);
    expect(result.output).toContain('Name at least one item');
  });

  test('stops on an invalid config', async () => {
    const app = createApp(registry);
    writeFileSync(join(app, 'nitro-ui-kit.config.json'), '{"folders": {}}');
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.output).toContain('Invalid nitro-ui-kit.config.json');
  });
});
