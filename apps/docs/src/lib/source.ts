import { getCollection } from 'astro:content';
import { llms, loader } from 'fumadocs-core/source';
import { toFumadocsSource } from '@fumadocs/astro/source';
import { docsRoute } from './shared';
import { statusPlugin } from './status';

export const source = loader({
  source: toFumadocsSource(
    await getCollection('docs'),
    await getCollection('meta'),
  ),
  baseUrl: docsRoute,
  plugins: [statusPlugin],
});

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText('processed')}`,
});

/**
 * The first thing an agent reads in `/llms.txt`, under its title: the kit is in
 * alpha, so what a model remembers of it is not reliable.
 */
export const LLMS_NOTICE =
  '> nitro-ui-kit is in alpha, like NitroUI. Its components, its CLI and its registry format change between releases. Read these pages before you write code that uses the kit, and do not rely on what you remember of it. A kit component is a source file of the app: read that file for its props and its parts.';

/** A file for agents, see `docsLlms.files()`. `/llms.txt` gets the alpha notice. */
export async function serveLlms(path: string): Promise<Response | undefined> {
  const response = await docsLlms.serve(path);
  if (response === undefined || path !== '/llms.txt') return response;
  const [title, ...rest] = (await response.text()).split('\n');
  return new Response([title, '', LLMS_NOTICE, ...rest].join('\n'), {
    headers: response.headers,
  });
}
