import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import {
  DocumentStoreError,
  type StoredDocument,
} from "../document-store.contract/index.ts";

// The two forms of a reference: a Markdown path under docs/, or ADR-NNNN for docs/adr/NNNN-*.md.

export const docsDir = "docs";
export const decisionsDir = `${docsDir}/adr`;
const documentPath = /^docs\/(?:[^/\\]+\/)*[^/\\]+\.md$/;
const decisionRef = /^ADR-(\d{4})$/;

export async function resolveRef(
  projectDir: string,
  ref: string,
): Promise<StoredDocument | null> {
  const file = await fileOf(projectDir, ref);
  if (file === null) return null;
  const source = await readIfFile(join(projectDir, file));
  return source === null ? null : documentOf(file, source);
}

async function fileOf(projectDir: string, ref: string): Promise<string | null> {
  if (documentPath.test(ref)) {
    return ref.split("/").some((segment) => segment === "." || segment === "..")
      ? null
      : ref;
  }
  const number = decisionRef.exec(ref)?.[1];
  return number === undefined ? null : decisionFile(projectDir, number);
}

async function decisionFile(
  projectDir: string,
  number: string,
): Promise<string | null> {
  const names = (await listDecisions(projectDir)).filter(
    (name) => name.startsWith(`${number}-`) && name.endsWith(".md"),
  );
  if (names.length > 1) {
    throw new DocumentStoreError(
      `${decisionsDir}: ${names.join(", ")} share the number ${number}. Give each decision its own number.`,
    );
  }
  const [name] = names;
  return name === undefined ? null : `${decisionsDir}/${name}`;
}

async function listDecisions(projectDir: string): Promise<string[]> {
  const path = join(projectDir, decisionsDir);
  try {
    return await readdir(path);
  } catch (error) {
    if (codeOf(error) === "ENOENT") return [];
    throw new DocumentStoreError(`${path}: cannot list the decisions.`, {
      cause: error,
    });
  }
}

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

function documentOf(file: string, source: string): StoredDocument {
  const { content } = splitDocument(source);
  return {
    file,
    title: headingOf(content) ?? basename(file, ".md"),
    content,
  };
}

// The first H1 outside a code fence, where a # line is a comment, not a heading.
function headingOf(content: string): string | undefined {
  let fenced = false;
  for (const line of content.split("\n")) {
    if (line.startsWith("```") || line.startsWith("~~~")) fenced = !fenced;
    else if (!fenced && line.startsWith("# ")) return line.slice(2).trim();
  }
  return undefined;
}

// Frontmatter is optional here: an H1 and a paragraph are a valid decision.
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
