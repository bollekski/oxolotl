import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { ReadDebt } from "../../logic/work.contract/index.ts";

// `debts --path`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009). It knows no
// agent: each agent's read hook asks it and words the context itself.

const debtsSchemaVersion = 1;

/**
 * The file named by `--path`, relative to the project folder with `/` as separator. A path that
 * does not exist is taken as written, since its debts still apply. Throws for a file outside the
 * project.
 */
export async function projectFileOf(
  projectDir: string,
  path: string,
  cwd: string,
): Promise<string> {
  const absolute = await realpath(resolve(cwd, path)).catch(
    (error: unknown) => {
      if (error instanceof Error && "code" in error && error.code === "ENOENT")
        return resolve(cwd, path);
      throw error;
    },
  );
  const file = relative(projectDir, absolute);
  if (file === "" || file.startsWith("..") || isAbsolute(file)) {
    throw new Error(
      `${path} lies outside the project ${projectDir}. Name a file inside the project's repository.`,
    );
  }
  return file.split(sep).join("/");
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
