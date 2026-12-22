import type { ReactNode } from 'react';
import { asMarkdown } from 'fumadocs-core/server';

/**
 * The sections of the Components introduction, in two columns, or three where there is room. They
 * fill a column from top to bottom, then the next one. The Markdown output of the page keeps only
 * the headings and the lists.
 */
export function ComponentColumns({ children }: { children: ReactNode }) {
  if (asMarkdown()) return children;

  return (
    <div className="@container mt-2">
      <div className="columns-2 gap-x-6 @xl:columns-3 @xl:gap-x-8">
        {children}
      </div>
    </div>
  );
}

/** A section: its heading, then a Markdown list of links, one per component page. */
export function ComponentSection({ children }: { children: ReactNode }) {
  if (asMarkdown()) return children;

  return (
    <section className="component-section break-inside-avoid pb-12">
      {children}
    </section>
  );
}
