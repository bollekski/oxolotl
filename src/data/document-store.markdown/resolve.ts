import { basename, join } from "node:path";
import type { StoredDocument } from "../document-store.contract/index.ts";
import { decisionFiles } from "./catalog.ts";
import { readIfFile, splitDocument } from "./markdown.ts";

const decisionRef = /^ADR-(\d{4})$/;

export async function resolveRef(
  projectDir: string,
  docsFolder: string,
  ref: string,
): Promise<StoredDocument | null> {
  const file = await fileOf(projectDir, docsFolder, ref);
  if (file === null) return null;
  const source = await readIfFile(join(projectDir, file));
  return source === null ? null : documentOf(file, source);
}

async function fileOf(
  projectDir: string,
  docsFolder: string,
  ref: string,
): Promise<string | null> {
  const number = decisionRef.exec(ref)?.[1];
  if (number !== undefined) {
    return (
      (await decisionFiles(projectDir, docsFolder, number)).get(number)?.file ??
      null
    );
  }
  const prefix = `${docsFolder}/`;
  if (!ref.startsWith(prefix) || !ref.endsWith(".md") || ref.includes("\\"))
    return null;
  const segments = ref.slice(prefix.length).split("/");
  return segments.some(
    (segment) => segment === "" || segment === "." || segment === "..",
  )
    ? null
    : ref;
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
