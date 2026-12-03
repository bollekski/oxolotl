import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { ProjectSettingsError } from "../project-settings.contract/index.ts";

/** A JSON object and the file it came from, for messages. */
export type Mapping = { path: string; values: Record<string, unknown> };

/** The file's content, or null when it does not exist. */
export async function readIfPresent(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw new ProjectSettingsError(`${path}: cannot read the file.`, {
      cause: error,
    });
  }
}

/** The content of a file a folder listing named; throws when it vanished since. */
export async function readListed(path: string): Promise<string> {
  const source = await readIfPresent(path);
  if (source === null) {
    throw new ProjectSettingsError(`${path}: the file vanished while reading.`);
  }
  return source;
}

/** The top-level object of the file. */
export function parseMapping(source: string, path: string): Mapping {
  let document: unknown;
  try {
    document = JSON.parse(source);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ProjectSettingsError(
      `${path}: invalid JSON: ${reason}. Fix the file.`,
      { cause: error },
    );
  }
  return mappingOf(document, path, "the file");
}

/** The value as a mapping of keys; `what` names it in the message. */
export function mappingOf(value: unknown, path: string, what: string): Mapping {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw invalid(path, `${what} holds no mapping of keys`);
  }
  return { path, values: value as Record<string, unknown> };
}

/** A required string that is not blank. */
export function textOf(mapping: Mapping, key: string, where: string): string {
  const value = mapping.values[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw invalid(
      mapping.path,
      `${where}${key} is ${shown(value)}; write a text`,
    );
  }
  return value;
}

/** An optional string that is not blank; null when the key is missing. */
export function optionalTextOf(
  mapping: Mapping,
  key: string,
  where: string,
): string | null {
  return mapping.values[key] === undefined ? null : textOf(mapping, key, where);
}

/** An optional list of strings that are not blank; empty when the key is missing. */
export function textsOf(
  mapping: Mapping,
  key: string,
  where: string,
): string[] {
  const value = mapping.values[key];
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.some((entry) => typeof entry !== "string" || entry.trim() === "")
  ) {
    throw invalid(
      mapping.path,
      `${where}${key} is ${shown(value)}; write a list of texts, such as ["a", "b"]`,
    );
  }
  return value as string[];
}

export function invalid(path: string, problem: string): ProjectSettingsError {
  return new ProjectSettingsError(`${path}: ${problem}. Fix the file.`);
}

export function shown(value: unknown): string {
  return value === undefined ? "missing" : JSON.stringify(value);
}

/**
 * Writes the source to the file and creates its folder. `replace` creates or replaces the file;
 * `create` writes only a new file and resolves false for one that exists, checked by the write
 * itself, so a file another process created in between stays as it is.
 */
export async function writeSettingsFile(
  path: string,
  source: string,
  mode: "replace" | "create",
): Promise<boolean> {
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, source, {
      encoding: "utf8",
      flag: mode === "create" ? "wx" : "w",
    });
    return true;
  } catch (error) {
    if (
      mode === "create" &&
      error instanceof Error &&
      "code" in error &&
      error.code === "EEXIST"
    ) {
      return false;
    }
    throw new ProjectSettingsError(`${path}: cannot write the file.`, {
      cause: error,
    });
  }
}
