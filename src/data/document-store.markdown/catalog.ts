import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { DocumentStoreError } from "../document-store.contract/index.ts";
import { codeOf, readIfFile, splitDocument } from "./markdown.ts";

const markdownFile = /\.md$/;
const decisionName = /(?:^|\/)(\d{4})-.+\.md$/;

type Decision = { file: string; category: string };

export async function readTags(projectDir: string, docsFolder: string) {
  const kinds = new Set<string>();
  const decisions = new Map<string, Decision>();
  for (const entry of await entriesOf(projectDir)) {
    if (!entry.isFile() || !markdownFile.test(entry.name)) continue;
    const { kind } = await tagsOf(join(projectDir, entry.name));
    if (kind === "north-star") kinds.add(kind);
  }
  for await (const file of documentFiles(projectDir, docsFolder)) {
    const { kind, category } = await tagsOf(join(projectDir, file));
    if (kind !== undefined) kinds.add(kind);
    const number = decisionName.exec(file)?.[1];
    if (number !== undefined && category !== undefined) {
      addDecision(decisions, number, { file, category });
    }
  }
  return {
    kinds,
    categories: new Set(
      [...decisions.values()].map(({ category }) => category),
    ),
  };
}

export async function decisionFiles(
  projectDir: string,
  docsFolder: string,
  number: string,
) {
  const decisions = new Map<string, Decision>();
  for await (const file of documentFiles(projectDir, docsFolder)) {
    if (decisionName.exec(file)?.[1] !== number) continue;
    const { category } = await tagsOf(join(projectDir, file));
    if (category !== undefined)
      addDecision(decisions, number, { file, category });
  }
  return decisions;
}

function addDecision(
  decisions: Map<string, Decision>,
  number: string,
  decision: Decision,
) {
  const previous = decisions.get(number);
  if (previous !== undefined) {
    throw new DocumentStoreError(
      `${previous.file} and ${decision.file} share the number ${number}. Give each decision its own number.`,
    );
  }
  decisions.set(number, decision);
}

async function* documentFiles(
  projectDir: string,
  folder: string,
): AsyncGenerator<string> {
  for (const entry of await entriesOf(join(projectDir, folder))) {
    const child = `${folder}/${entry.name}`;
    if (entry.isDirectory()) yield* documentFiles(projectDir, child);
    if (entry.isFile() && markdownFile.test(entry.name)) yield child;
  }
}

async function entriesOf(path: string) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (codeOf(error) === "ENOENT") return [];
    throw new DocumentStoreError(
      `${path}: cannot list the records. Check the directory and its permissions.`,
      {
        cause: error,
      },
    );
  }
}

async function tagsOf(path: string) {
  const source = await readIfFile(path);
  if (source === null) return { kind: undefined, category: undefined };
  const { frontmatter } = splitDocument(source);
  return {
    kind: tagOf(frontmatter, "kind"),
    category: tagOf(frontmatter, "category"),
  };
}

function tagOf(
  frontmatter: string[],
  key: "kind" | "category",
): string | undefined {
  const scalar = new RegExp(
    `^${key}:\\s*(?:"([^"]+)"|'([^']+)'|([^\\s#]+))\\s*(?:#.*)?$`,
  );
  for (const line of frontmatter) {
    const match = scalar.exec(line);
    if (match !== null) return match[1] ?? match[2] ?? match[3];
  }
  return undefined;
}
