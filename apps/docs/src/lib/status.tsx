import type * as PageTree from 'fumadocs-core/page-tree';
import type { LoaderPlugin } from 'fumadocs-core/source';

/** A node of the page tree, with the `status` of its page or of its `meta.json`. */
type WithStatus<T> = T & { status?: unknown };

/**
 * Copies the `status` of a page (frontmatter) or of a folder (`meta.json`) to its node of the page
 * tree. The name of the node stays a plain string: the breadcrumbs, the Open Graph images, the
 * search and `llms.txt` read it. `withStatusTags` draws the tag, in the navigation only.
 */
export const statusPlugin: LoaderPlugin = {
  name: 'docs:status',
  transformPageTree: {
    file(node: WithStatus<PageTree.Item>, path) {
      const file = path ? this.storage.read(path) : undefined;
      if (file && 'status' in file.data) node.status = file.data.status;
      return node;
    },
    folder(node: WithStatus<PageTree.Folder>, _, metaPath) {
      const file = metaPath ? this.storage.read(metaPath) : undefined;
      if (file && 'status' in file.data) node.status = file.data.status;
      return node;
    },
  },
};

/** The page tree with a "New" tag after the name of each node that has `status: new`. */
export function withStatusTags(root: PageTree.Root): PageTree.Root {
  return { ...root, children: root.children.map(tagNode) };
}

function tagNode(node: PageTree.Node): PageTree.Node {
  const tagged = { ...node };
  if (tagged.type === 'folder') tagged.children = tagged.children.map(tagNode);
  if ((node as WithStatus<PageTree.Node>).status === 'new')
    tagged.name = (
      <>
        {node.name}
        <span className="docs-tag docs-new-tag">New</span>
      </>
    );
  return tagged;
}
