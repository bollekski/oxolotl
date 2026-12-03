import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { DocumentStoreError } from "../document-store.contract/index.ts";
import {
  codeOf,
  decisionsDir,
  docsDir,
  readIfFile,
  splitDocument,
} from "./resolve.ts";

// The North Star sits at the project root, beside the README, not under docs/.
const northStarFile = "north-star.md";

export async function readTags(projectDir: string) {
  const kinds = new Set<string>();
  const categories = new Set<string>();
  const northStar = await readTag(join(projectDir, northStarFile), "kind");
  if (northStar !== undefined) kinds.add(northStar);
  for await (const file of documentFiles(projectDir, docsDir)) {
    const kind = await readTag(file, "kind");
    if (kind !== undefined) kinds.add(kind);
  }

  const decisions = join(projectDir, decisionsDir);
  for (const entry of await entriesOf(decisions)) {
    if (!entry.isFile() || !/^\d{4}-.+\.md$/.test(entry.name)) continue;
    const category = await readTag(join(decisions, entry.name), "category");
    if (category !== undefined) categories.add(category);
  }
  return { kinds, categories };
}

async function* documentFiles(
  projectDir: string,
  dir: string,
): AsyncGenerator<string> {
  const path = join(projectDir, dir);
  for (const entry of await entriesOf(path)) {
    const child = `${dir}/${entry.name}`;
    if (child === decisionsDir) continue;
    if (entry.isDirectory()) yield* documentFiles(projectDir, child);
    if (entry.isFile() && entry.name.endsWith(".md"))
      yield join(path, entry.name);
  }
}

async function entriesOf(path: string) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (codeOf(error) === "ENOENT") return [];
    throw new DocumentStoreError(
      `${path}: cannot list the records. Check the directory and its permissions.`,
      { cause: error },
    );
  }
}

async function readTag(
  path: string,
  key: "kind" | "category",
): Promise<string | undefined> {
  const source = await readIfFile(path);
  if (source === null) return undefined;
  const { frontmatter } = splitDocument(source);
  const scalar = new RegExp(
    `^${key}:\\s*(?:"([^"]+)"|'([^']+)'|([^\\s#]+))\\s*(?:#.*)?$`,
  );
  for (const line of frontmatter) {
    const match = scalar.exec(line);
    if (match !== null) return match[1] ?? match[2] ?? match[3];
  }
  return undefined;
}
