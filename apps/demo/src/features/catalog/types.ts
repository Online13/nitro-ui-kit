import type { ComponentRoute } from '../../routes/types';

/** One component of the kit, as Home lists it. */
export interface CatalogEntry {
  /** The screen of the component. */
  route: ComponentRoute;
  /** The component name, for example "IconButton". */
  title: string;
  /** What the component is for, in a few words. */
  description: string;
}

/** A section of Home: the components of one kind. */
export interface CatalogSection {
  /** The section of the docs sidebar, for example "Actions". */
  title: string;
  entries: readonly CatalogEntry[];
}
