// Documents and decisions (docs/domain-model.md, "Documents" and "Decisions").

/** A document or decision as stored. */
export type StoredDocument = {
  /** The file that holds it, relative to the project folder, with `/` as separator. */
  file: string;
  /** The H1 of the body; the file name without `.md` when there is none. */
  title: string;
  /** The body after the frontmatter. */
  content: string;
};

export interface DocumentStore {
  /**
   * The target of a reference: a path relative to the project folder under `docs/`, such as
   * `docs/architecture.md`, or a decision as `ADR-NNNN`. Null when the reference has neither form or
   * no target.
   */
  resolve(ref: string): Promise<StoredDocument | null>;
}

export interface DocumentCatalog {
  /** The kinds of the project's documents and the categories of its decisions. */
  tags(): Promise<{
    kinds: ReadonlySet<string>;
    categories: ReadonlySet<string>;
  }>;
}

/** Base error of the document store: a file that cannot be read or decisions that share a number. */
export class DocumentStoreError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "DocumentStoreError";
  }
}
