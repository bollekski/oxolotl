import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import type { RunHooks } from "../../src/data/run-checkouts.contract/index.ts";
import { createPipelines, createRuns } from "../../src/logic/pipeline/index.ts";
import { WorkError } from "../../src/logic/work.contract/index.ts";
import { recording, workAt } from "./run-project.ts";
import { untouched } from "./run-stubs.ts";

const projectDir = join(import.meta.dirname, "../fixtures/run");
const item = "010-ready";

describe("run hooks", () => {
  it("ends the run and warns when the work tree cannot be read for feature.completed", async () => {
    const started: string[] = [];
    const warnings: string[] = [];
    const hooks: RunHooks = {
      duringStart: (_run, start) => start(),
      settings: async () => [],
      head: async () => "c0ffee1",
      warn: (message) => warnings.push(message),
      start: async (_folder, { event }) => {
        started.push(event);
      },
    };
    const { runner, checkouts } = recording(projectDir);
    runner.tasks.set("run_1", [
      {
        taskId: "task_1",
        title: `${item} build`,
        state: "completed",
        worker: null,
      },
    ]);
    const settings = createJsonProjectSettings({ projectDir });
    const runs = createRuns({
      ...untouched,
      cli: "oxo",
      hooks,
      settings,
      pipelines: createPipelines(settings),
      runner,
      work: {
        ...workAt(projectDir, checkouts),
        status: async () => {
          throw new WorkError("The tracker does not answer.");
        },
      },
      checkouts: {
        ...untouched.checkouts,
        recordOf: async (runId) => ({
          runId,
          checkout: projectDir,
          coordinator: "term_1",
          branches: null,
          canaryTasks: [],
          setups: { coordinator: null, steps: {} },
          hooks: {
            folder: projectDir,
            branch: "main",
            base: "main",
            merge: "human",
            lastItem: item,
            commands: [
              { on: "feature.completed", command: "echo feature" },
              { on: "run.ended", command: "echo ended" },
            ],
          },
        }),
      },
      evolution: { canaries: async () => [] },
      reports: {
        load: async () => null,
        save: async () => ({ file: "report.md", commit: "c0ffee1" }),
      },
    });
    await runs.finish(item, "default", "run_1", "tasks_completed");
    expect(started).toEqual(["run.ended"]);
    expect(warnings).toEqual([
      "Cannot report feature.completed for run run_1. The tracker does not answer.",
    ]);
  });
});
