import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { contextFile } from "../src/cross-cutting/product.model/index.ts";

// A ProjectContext file as init writes it: every key oxolotl requires, with what a test changes.

export const completeSettings = {
  schemaVersion: 1,
  work: "reqs",
  stages: [],
  verify: {},
  principles: [],
  skills: {},
};

/** The JSON of a complete ProjectContext file with the given keys replaced or added. */
export function settingsJson(overrides: object = {}): string {
  return `${JSON.stringify({ ...completeSettings, ...overrides })}\n`;
}

/** Writes the ProjectContext file of the project in projectDir, creating its folder. */
export async function writeContextFile(
  projectDir: string,
  content: string,
): Promise<void> {
  const path = join(projectDir, contextFile);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}
