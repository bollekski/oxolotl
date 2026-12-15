import { realpath } from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import type { ReadDebt } from "../../logic/work.contract/index.ts";

// `debts --path`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009). It knows no
// agent: each agent's read hook asks it and words the context itself.

const debtsSchemaVersion = 1;

/**
 * The file named by `--path`, relative to the project folder with `/` as separator. A path that
 * does not exist counts too, since its debts still apply. Throws for a file outside the project.
 */
export async function projectFileOf(
  projectDir: string,
  path: string,
  cwd: string,
): Promise<string> {
  const file = relative(projectDir, await realPathOf(resolve(cwd, path)));
  if (file === "" || file.startsWith("..") || isAbsolute(file)) {
    throw new Error(
      `${path} lies outside the project ${projectDir}. Name a file inside the project's repository.`,
    );
  }
  return file.split(sep).join("/");
}

/**
 * The path without symlinks and short names, as git names the project folder. Of a path that does
 * not exist, the part that does is resolved.
 */
async function realPathOf(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    const missing =
      error instanceof Error && "code" in error && error.code === "ENOENT";
    const parent = dirname(path);
    if (!missing || parent === path) throw error;
    return join(await realPathOf(parent), basename(path));
  }
}

export function renderDebtsJson(file: string, debts: ReadDebt[]): string {
  return `${JSON.stringify({ schemaVersion: debtsSchemaVersion, path: file, debts }, null, 2)}\n`;
}

/** One block per debt: `<id> (<size>): <title>`, then the body indented by two spaces. */
export function renderDebtsList(debts: ReadDebt[]): string {
  return debts
    .map((debt) => {
      const head = `${debt.id} (${debt.size ?? "-"}): ${debt.title}\n`;
      const body = debt.body
        .split("\n")
        .map((line) => (line === "" ? "" : `  ${line}`))
        .join("\n");
      return debt.body === "" ? head : `${head}${body}\n`;
    })
    .join("");
}
