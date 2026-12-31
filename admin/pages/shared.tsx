import type { CollectionKey, Content } from '../../cms/schema';

/** An entry of any collection, seen by its fields. */
export type Obj = Record<string, unknown> & { id: string; visible: boolean };
/** Opens a screen of the dashboard. */
export const go = (path: string) => {
  location.hash = `/${path}`;
};
/** The entries of one collection. */
export const list = (c: Content, k: CollectionKey) => c[k] as unknown as Obj[];
/** The title of a screen, and a sentence about it. */
export const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="head">
    <h1 tabIndex={-1}>{title}</h1>
    {children && <p>{children}</p>}
  </div>
);
