import type { ReactNode } from 'react';
import { asMarkdown } from 'fumadocs-core/server';

/**
 * A long task list with short items, in columns, for the Roadmap. Its children are a Markdown task
 * list. There are as many columns as the page has room for, each wide enough for the longest
 * component name. On a phone the text is smaller, so that two columns fit. The Markdown output of
 * the page keeps the list as it is.
 */
export function TaskGrid({ children }: { children: ReactNode }) {
  if (asMarkdown()) return children;

  return (
    <div className="max-sm:text-sm [&_ul]:grid [&_ul]:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] sm:[&_ul]:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] [&_ul]:gap-x-4 [&_ul]:gap-y-2 [&_li]:m-0 [&_li]:p-0">
      {children}
    </div>
  );
}
