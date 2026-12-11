import { readFile } from "node:fs/promises";
import { DocumentStoreError } from "../document-store.contract/index.ts";

// A missing file or a folder is no target; any other failure is.
export async function readIfFile(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    const code = codeOf(error);
    if (code === "ENOENT" || code === "EISDIR" || code === "ENOTDIR") {
      return null;
    }
    throw new DocumentStoreError(`${path}: cannot read the document.`, {
      cause: error,
    });
  }
}

export function codeOf(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

// Ordinary documents can omit frontmatter.
export function splitDocument(source: string): {
  frontmatter: string[];
  content: string;
} {
  const content = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = content.split("\n");
  const end = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  return end === -1
    ? { frontmatter: [], content }
    : {
        frontmatter: lines.slice(1, end),
        content: lines.slice(end + 1).join("\n"),
      };
}
