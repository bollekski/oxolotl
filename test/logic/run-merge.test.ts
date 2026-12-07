import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RunCheckoutError } from "../../src/data/run-checkouts.contract/index.ts";
import { PipelineError } from "../../src/logic/pipeline.contract/index.ts";
import type { RunTask } from "../../src/logic/runner.contract/index.ts";
import {
  type Recording,
  recording,
  removeRunProject,
  runProject,
  runsOf,
} from "./run-project.ts";

// Merges runs started over a copy of test/fixtures/run with a fake runner and fake run checkouts.
let project: string;
let kept: Recording;

beforeEach(async () => {
  project = await runProject();
  kept = recording(project);
});
afterEach(() => removeRunProject(project));

const runs = () => runsOf(project, kept);

async function startedRun(worktree = true): Promise<RunTask[]> {
  await runs().start({
    items: ["010-ready"],
    pipeline: "default",
    worktree,
    parallel: false,
    max: null,
    only: {},
    setups: {},
    coordinator: null,
  });
  return kept.runner.tasks.get("run_1") ?? [];
}

async function finishedRun(): Promise<void> {
  for (const task of await startedRun()) task.state = "completed";
}

async function refusal(runId: string, reason: RegExp) {
  const merged = runs().merge(runId);
  await expect(merged).rejects.toThrow(PipelineError);
  await expect(merged).rejects.toThrow(reason);
  expect(kept.checkouts.merges).toEqual([]);
}

describe("run merge", () => {
  it("merges a finished run's branch into the branch it started from", async () => {
    await finishedRun();
    kept.evolution.answer = { outcome: "started", terminal: "term_coach" };
    expect(await runs().merge("run_1")).toEqual({
      runId: "run_1",
      branch: "run/x",
      base: "main",
      outcome: "merged",
      commit: "c0ffee1",
      coach: { outcome: "started", terminal: "term_coach" },
    });
    expect(kept.checkouts.merges).toEqual([{ base: "main", branch: "run/x" }]);
    expect(kept.evolution.folders).toEqual([project]);
  });

  it("reports the files of a conflict", async () => {
    await finishedRun();
    kept.checkouts.merge = async () => ({
      outcome: "conflict",
      files: ["a.ts"],
    });
    expect(await runs().merge("run_1")).toMatchObject({
      outcome: "conflict",
      files: ["a.ts"],
    });
    expect(kept.evolution.folders).toEqual([]);
  });

  it("refuses while the coordinator may still start an open task", async () => {
    await startedRun();
    await refusal(
      "run_1",
      /run_1 still works on "010-ready build", "010-ready verify"\. Wait/,
    );
  });

  it("refuses while a worker holds a task, also with the coordinator's terminal closed", async () => {
    const [build] = await startedRun();
    if (build !== undefined) build.worker = "term_w";
    kept.runner.closed.add("term_1");
    await refusal("run_1", /still works on "010-ready build"\./);
  });

  it("merges a stopped run, its coordinator closed and no task held", async () => {
    await startedRun();
    kept.runner.closed.add("term_1");
    expect(await runs().merge("run_1")).toMatchObject({ outcome: "merged" });
  });

  it("refuses a run it holds no record of and names the next step", async () => {
    await refusal("run_9", /no record of the run run_9.*Merge its branch/);
  });

  it("refuses a run without a worktree", async () => {
    await startedRun(false);
    await refusal("run_1", /without a branch of its own/);
  });

  it("passes git's refusal on as its own, word for word", async () => {
    await finishedRun();
    kept.checkouts.merge = async () => {
      throw new RunCheckoutError("No checkout has main. Check it out.");
    };
    await refusal("run_1", /^No checkout has main\. Check it out\.$/);
  });
});
