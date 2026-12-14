import type { ReactNode } from 'react';
import { asMarkdown } from 'fumadocs-core/server';

/**
 * A grid of component names, for the Components introduction. Its children are a Markdown list
 * of links, one per component page. The Markdown output of the page keeps the list as it is.
 */
export function ComponentGrid({ children }: { children: ReactNode }) {
  if (asMarkdown()) return children;

  return (
    <div className="component-grid not-prose mt-3 mb-10 [&_ul]:grid [&_ul]:grid-cols-2 [&_ul]:gap-x-8 [&_ul]:gap-y-4 sm:[&_ul]:grid-cols-3 [&_a]:text-lg [&_a]:font-medium [&_a]:text-fd-foreground [&_a]:underline-offset-4 [&_a:hover]:underline">
      {children}
    </div>
  );
}
