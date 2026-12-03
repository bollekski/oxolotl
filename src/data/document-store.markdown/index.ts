import type {
  DocumentCatalog,
  DocumentStore,
} from "../document-store.contract/index.ts";
import { resolveRef } from "./resolve.ts";
import { readTags } from "./tags.ts";

type MarkdownDocumentStoreSettings = {
  /** The folder that holds `docs/`. */
  projectDir: string;
};

/** Documents as Markdown under `docs/` of the project, decisions as `docs/adr/NNNN-slug.md`. */
export function createMarkdownDocumentStore(
  settings: MarkdownDocumentStoreSettings,
): DocumentStore & DocumentCatalog {
  return {
    resolve: (ref) => resolveRef(settings.projectDir, ref),
    tags: () => readTags(settings.projectDir),
  };
}
