import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { join } from "node:path";

export function digest(contents: Buffer | string): string {
  return createHash("sha256").update(contents).digest("hex");
}

export function absent(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export class SkillConflict extends Error {
  readonly path: string;

  constructor(path: string) {
    super(
      `${path}: this path is in the way of a bundled skill. Move or rename it and try again.`,
    );
    this.path = path;
  }
}

/**
 * Inspect each directory before following it, including agent directories and the ledger. `path` is
 * relative to the project, with `/` as separator.
 */
export async function inspect(
  projectDir: string,
  path: string,
): Promise<Buffer | null> {
  const segments = path.split("/");
  let current = projectDir;
  let relative = "";
  try {
    for (const [index, segment] of segments.entries()) {
      if (segment === "" || segment === "." || segment === "..")
        throw new SkillConflict(path);
      current = join(current, segment);
      relative = relative === "" ? segment : `${relative}/${segment}`;
      const entry = await lstat(current);
      if (
        index === segments.length - 1 ? !entry.isFile() : !entry.isDirectory()
      )
        throw new SkillConflict(relative);
    }
    return await readFile(current);
  } catch (error) {
    if (absent(error)) return null;
    throw error;
  }
}
