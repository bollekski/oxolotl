import { defaultDocsFolder } from "../../cross-cutting/product.model/index.ts";
import type {
  DocumentCatalog,
  DocumentStore,
} from "../document-store.contract/index.ts";
import { readTags } from "./catalog.ts";
import { resolveRef } from "./resolve.ts";

type MarkdownDocumentStoreSettings = {
  projectDir: string;
  docsFolder?: () => Promise<string>;
};

/** Markdown documents and numbered decisions in the project's documentation tree. */
export function createMarkdownDocumentStore({
  projectDir,
  docsFolder = async () => defaultDocsFolder,
}: MarkdownDocumentStoreSettings): DocumentStore & DocumentCatalog {
  return {
    resolve: async (ref) => resolveRef(projectDir, await docsFolder(), ref),
    tags: async () => readTags(projectDir, await docsFolder()),
  };
}
