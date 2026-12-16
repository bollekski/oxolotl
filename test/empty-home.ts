import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The home folder of every test, so none touches the developer's own; vitest.config.ts sets it. */
export const emptyHome = join(tmpdir(), `oxolotl-home-${process.pid}`);

// Vitest runs its config and the global setup in one process, so both name the same folder.
export function setup(): void {
  mkdirSync(emptyHome, { recursive: true });
}

export function teardown(): void {
  rmSync(emptyHome, { recursive: true, force: true });
}
