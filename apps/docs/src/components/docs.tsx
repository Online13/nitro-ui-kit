import {
  type SerializedPageTree,
  useFumadocsLoader,
} from 'fumadocs-core/source/client';
import type { TOCItemType } from 'fumadocs-core/toc';
import { useMemo } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import {
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/notebook/page';
import type { GetLayoutTabsOptions } from 'fumadocs-ui/layouts/shared';
import { ChristmasDecor } from '@/components/christmas-decor';
import { ChristmasHeaderLights } from '@/components/christmas-lights';
import { Provider, type ProviderProps } from '@/components/provider';
import { baseOptions } from '@/lib/layout.shared';
import { withStatusTags } from '@/lib/status';

// Tabs whose section is not written yet: a "Soon" tag, and the tab is not a link.
const soonTabs = new Set<string>();

const tabs: GetLayoutTabsOptions = {
  transform: (tab) =>
    soonTabs.has(tab.url)
      ? {
          ...tab,
          title: (
            <>
              {tab.title}
              <span className="docs-tag">Soon</span>
            </>
          ),
          props: {
            'aria-disabled': true,
            tabIndex: -1,
            onClick: (event) => event.preventDefault(),
            className: 'docs-soon-tab',
          },
        }
      : tab,
};

export interface DocsProps extends ProviderProps {
  tree: SerializedPageTree;
  title: string;
  description?: string;
  /** The npm package the page depends on: its name, in backticks in the description, links to npm. */
  npm?: string;
  toc: TOCItemType[];
  markdownUrl: string;
  githubUrl: string;
}

/**
 * The React island of docs pages, the content is passed as children.
 */
export function Docs({
  tree,
  title,
  description,
  npm,
  toc,
  markdownUrl,
  githubUrl,
  children,
  ...props
}: DocsProps) {
  const data = useFumadocsLoader({ tree });
  const taggedTree = useMemo(() => withStatusTags(data.tree), [data.tree]);
  const base = baseOptions();

  return (
    <Provider {...props}>
      <DocsLayout
        {...base}
        tree={taggedTree}
        // Root folders become tabs, on their own row under the header.
        tabMode="navbar"
        tabs={tabs}
        // The logo and the search sit in a full-width header, not in the sidebar.
        nav={{ ...base.nav, mode: 'top' }}
      >
        <ChristmasHeaderLights />
        <DocsPage toc={toc}>
          <DocsTitle>{title}</DocsTitle>
          <DocsDescription>
            {description && <Description text={description} npm={npm} />}
          </DocsDescription>
          <div className="docs-rule flex flex-row gap-2 items-center -mt-4 pb-6">
            <MarkdownCopyButton markdownUrl={markdownUrl} />
            <ViewOptionsPopover
              markdownUrl={markdownUrl}
              githubUrl={githubUrl}
            />
          </div>
          {children}
          <ChristmasDecor name="gifts" />
        </DocsPage>
      </DocsLayout>
    </Provider>
  );
}

/** The description, with the name of the npm package as a link to its npm page. */
function Description({ text, npm }: { text: string; npm?: string }) {
  if (!npm) return text;
  return text.split(`\`${npm}\``).flatMap((part, index) =>
    index === 0
      ? [part]
      : [
          <a
            key={index}
            className="docs-npm-link"
            href={`https://www.npmjs.com/package/${npm}`}
            target="_blank"
            rel="noreferrer"
          >
            {npm}
          </a>,
          part,
        ],
  );
}
