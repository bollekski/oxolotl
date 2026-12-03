import { execFileSync } from "node:child_process";
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import type {
  Edit,
  FileChange,
  PlanMigration,
} from "../../logic/migration.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// `migrate`: reads an rqm project, lets the logic plan the lift, and writes it. The JSON is the
// versioned contract of docs/cli-json.md (ADR-0009).

const migrateSchemaVersion = 1;

/**
 * The link through which rqm loaded every debt as a rule file of Claude Code. The read hook of
 * 030-debt-read-hook replaces it, and the new frontmatter of a debt would load it in every session.
 */
const debtRuleLink = ".claude/rules/debt";

export type Migration = {
  projectDir: string;
  workDir: string;
  head: string;
  plan: PlanMigration;
};

/** The changes that lift the project; throws when it has uncommitted changes. */
export async function plannedChanges(
  migration: Migration,
): Promise<FileChange[]> {
  const { projectDir, workDir, head, plan } = migration;
  requireCleanTree(projectDir);
  const files = await markdownBelow(projectDir, workDir);
  const sources = await Promise.all(
    files.map(async (file) => ({
      file,
      source: await readFile(join(projectDir, file), "utf8"),
    })),
  );
  const link = (await isLink(join(projectDir, debtRuleLink)))
    ? [
        {
          file: debtRuleLink,
          action: "delete",
          edits: [{ edit: "delete" }],
        } satisfies FileChange,
      ]
    : [];
  return [...plan({ workDir, files: sources, head }), ...link];
}

// The migration cannot be undone but by git, so it starts only from a committed tree.
function requireCleanTree(projectDir: string): void {
  const dirty = execFileSync("git", ["status", "--porcelain"], {
    cwd: projectDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
    .split("\n")
    .filter((line) => line.trim() !== "");
  if (dirty.length > 0) {
    throw new Error(
      `The project has uncommitted changes, so git could not undo the migration: ${dirty.map((line) => line.slice(3)).join(", ")}. Commit or stash them, then run migrate again.`,
    );
  }
}

/** Every Markdown file below the work store, relative to the project root, dot entries left out. */
async function markdownBelow(
  projectDir: string,
  folder: string,
): Promise<string[]> {
  const entries = await readdir(join(projectDir, folder), {
    withFileTypes: true,
  });
  const nested = await Promise.all(
    entries
      .filter((entry) => !entry.name.startsWith("."))
      .map((entry) => {
        const path = `${folder}/${entry.name}`;
        if (entry.isDirectory()) return markdownBelow(projectDir, path);
        return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
      }),
  );
  return nested.flat();
}

async function isLink(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isSymbolicLink();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

/** Writes the changes in order; a move refuses to overwrite its target. */
export async function applyChanges(
  projectDir: string,
  changes: FileChange[],
): Promise<void> {
  for (const change of changes) {
    const path = join(projectDir, change.file);
    if (change.action === "rewrite")
      await writeFile(path, change.source, "utf8");
    if (change.action === "move") {
      const target = join(projectDir, change.to);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, change.source, { encoding: "utf8", flag: "wx" });
      await unlink(path);
    }
    if (change.action === "delete") await unlink(path);
  }
}

export function renderMigrateJson(
  changes: FileChange[],
  dryRun: boolean,
): string {
  const files = changes.map(({ file, edits }) => ({ file, edits }));
  return `${JSON.stringify({ schemaVersion: migrateSchemaVersion, dryRun, files }, null, 2)}\n`;
}

export function renderMigrateList(
  changes: FileChange[],
  dryRun: boolean,
  texts: Texts,
): string {
  if (changes.length === 0) return `${texts.migrateNothing}\n`;
  const lines = changes.flatMap(({ file, edits }) => [
    file,
    ...edits.map((edit) => `  ${editLine(edit, texts)}`),
  ]);
  const summary = dryRun
    ? texts.migratePlanned(changes.length)
    : texts.migrated(changes.length);
  return `${[...lines, summary].join("\n")}\n`;
}

function editLine(edit: Edit, texts: Texts): string {
  const word = texts.migrateEdit[edit.edit] as (edit: Edit) => string;
  return word(edit);
}
