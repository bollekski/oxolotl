import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { StoredRun } from "../../src/data/run-store.contract/index.ts";
import { createJsonRunStore } from "../../src/data/run-store.json/index.ts";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "oxolotl-run-store-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const run = (runId: string, created: string): StoredRun => ({
  runId,
  objective: "a: A",
  created,
  worktree: { path: "/w", branch: "b" },
  tasks: [],
  news: [],
  questions: 0,
});

describe("JSON run store", () => {
  it("lists runs newest first and reads none for an unknown id", async () => {
    const store = createJsonRunStore({ dir });
    await store.add(run("run_old", "2026-12-01T00:00:00.000Z"));
    await store.add(run("run_new", "2026-12-02T00:00:00.000Z"));
    expect((await store.list()).map((stored) => stored.runId)).toEqual([
      "run_new",
      "run_old",
    ]);
    expect(await store.read("run_none")).toBeNull();
  });

  it("loses no change when updates of one run overlap", async () => {
    const store = createJsonRunStore({ dir });
    await store.add(run("run_1", "2026-12-01T00:00:00.000Z"));
    await Promise.all(
      Array.from({ length: 20 }, () =>
        store.update("run_1", (stored) => ({
          run: { ...stored, questions: stored.questions + 1 },
          result: undefined,
        })),
      ),
    );
    expect((await store.read("run_1"))?.questions).toBe(20);
  });

  it("refuses a second run of the same id", async () => {
    const store = createJsonRunStore({ dir });
    await store.add(run("run_1", "2026-12-01T00:00:00.000Z"));
    await expect(
      store.add(run("run_1", "2026-12-02T00:00:00.000Z")),
    ).rejects.toThrow(/already holds the run run_1/);
  });

  it("names the run file that holds no JSON", async () => {
    await writeFile(join(dir, "run_1.json"), "{");
    await expect(createJsonRunStore({ dir }).read("run_1")).rejects.toThrow(
      /run_1\.json holds no JSON/,
    );
  });
});
