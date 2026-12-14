import {
  type SerializedPageTree,
  useFumadocsLoader,
} from 'fumadocs-core/source/client';
import type { TOCItemType } from 'fumadocs-core/toc';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import {
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/notebook/page';
import type { GetLayoutTabsOptions } from 'fumadocs-ui/layouts/shared';
import { Provider, type ProviderProps } from '@/components/provider';
import { baseOptions } from '@/lib/layout.shared';

// Tabs whose section is not written yet: a "Soon" tag, and the tab is not a link.
const soonTabs = new Set(['/docs/agent']);

const tabs: GetLayoutTabsOptions = {
  transform: (tab) =>
    soonTabs.has(tab.url)
      ? {
          ...tab,
          title: (
            <>
              {tab.title}
              <span className="docs-soon-tag">Soon</span>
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
  toc,
  markdownUrl,
  githubUrl,
  children,
  ...props
}: DocsProps) {
  const data = useFumadocsLoader({ tree });
  const base = baseOptions({ showVersion: true });

  return (
    <Provider {...props}>
      <DocsLayout
        {...base}
        tree={data.tree}
        // Root folders become tabs, on their own row under the header.
        tabMode="navbar"
        tabs={tabs}
        // The logo and the search sit in a full-width header, not in the sidebar.
        nav={{ ...base.nav, mode: 'top' }}
      >
        <DocsPage toc={toc}>
          <DocsTitle>{title}</DocsTitle>
          <DocsDescription>{description}</DocsDescription>
          <div className="flex flex-row gap-2 items-center border-b -mt-4 pb-6">
            <MarkdownCopyButton markdownUrl={markdownUrl} />
            <ViewOptionsPopover
              markdownUrl={markdownUrl}
              githubUrl={githubUrl}
            />
          </div>
          {children}
        </DocsPage>
      </DocsLayout>
    </Provider>
  );
}
