import { readFileSync } from "node:fs";
import type { Product } from "../../cross-cutting/product.model/index.ts";
import type { Document } from "../document-store.contract/index.ts";

export const readDocument = (document: Document, product: Product): string =>
  `${product.name}: ${readFileSync(document.path, "utf8")}`;
