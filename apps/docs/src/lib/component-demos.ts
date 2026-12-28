import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The top preview of a component page as HTML, for the wall of the landing page
// (src/components/home-hero.astro). It is read from the page at build time, so a demo is written once.

const folder = join(process.cwd(), 'content/docs/(components)/components');

/** The mockup of the top preview of `<name>.mdx`, without its callouts. */
export function componentDemo(name: string): string {
  const page = readFileSync(join(folder, `${name}.mdx`), 'utf8');
  const match = /<PhonePreview[^>]*>([\s\S]*?)<\/PhonePreview>/.exec(page);
  if (!match) throw new Error(`No preview in ${name}.mdx.`);
  return (
    match[1]
      .replaceAll('className=', 'class=')
      // The only objects are those of a `style`. As in React, a number is in pixels, except in a
      // custom property.
      .replace(/style=\{\{([^}]*)\}\}/g, (_, body: string) => {
        const style = body
          .split(',')
          .map((entry) => entry.replaceAll("'", '').trim())
          .map((entry) => entry.replace(/^(\w+: *\d+)$/, '$1px'))
          .filter(Boolean)
          .join(';');
        return `style="${style}"`;
      })
      .replace(/\{' '\}/g, ' ')
      .replace(/<(?!img\b)(\w+)([^<>]*?)\s*\/>/g, '<$1$2></$1>')
      .replace(
        /<span\s+class="kit-callout"[^>]*>\s*<span[^>]*>[^<]*<\/span>\s*<\/span>/g,
        '',
      )
      // A container query box has no width of its own: the figure in it sets the size here.
      .replaceAll('class="kit-callouts"', '')
  );
}
