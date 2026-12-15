import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  type Recording,
  recording,
  removeRunProject,
  runProject,
  runsOf,
  sessionsOf,
} from "./run-project.ts";

let project: string;
let rec: Recording;

beforeEach(async () => {
  project = await runProject();
  rec = recording(project);
});

afterEach(() => removeRunProject(project));

const pick = {
  item: "010-ready",
  agent: "agent-a",
  model: "model-a",
  effort: null,
  prompt: "Look at it.",
};

describe("step prompts", () => {
  it("renders the brief of every step of the built-in pipeline for the item", async () => {
    const prompts = await sessionsOf(project, rec).stepPrompts("010-ready");
    expect(prompts.map(({ pipeline, step }) => `${pipeline} ${step}`)).toEqual([
      "default build",
      "default verify",
    ]);
    expect(prompts[0]?.prompt).toContain("010-ready: ");
    expect(prompts[0]?.prompt).toContain("built 010-ready");
  });

  it("renders the brief a run gives the step, reporting to the user in place of the run's commands", async () => {
    const [build] = await sessionsOf(project, rec).stepPrompts("010-ready");
    await runsOf(project, rec).start({
      items: ["010-ready"],
      pipeline: "default",
      worktree: true,
      parallel: false,
      max: null,
      only: {},
      setups: {},
      coordinator: null,
    });
    const report =
      "\n- Then report the task as succeeded, whatever the result.";
    expect(build?.prompt.endsWith(report)).toBe(true);
    expect(build?.prompt).not.toContain("oxo run point");
    expect(rec.runner.plans[0]?.tasks[0]?.brief).toContain(
      `${build?.prompt.slice(0, -report.length)}\n- Before finishing, record each choice`,
    );
  });

  it("leaves out a pipeline with a finding", async () => {
    await mkdir(join(project, ".oxolotl/pipelines"), { recursive: true });
    await writeFile(
      join(project, ".oxolotl/pipelines/broken.json"),
      JSON.stringify({
        steps: [{ step: "no-such-step" }],
        fix: { step: "fix", rounds: 1 },
        merge: "human",
      }),
    );
    const prompts = await sessionsOf(project, rec).stepPrompts("010-ready");
    expect(prompts.map(({ pipeline }) => pipeline)).toEqual([
      "default",
      "default",
    ]);
  });
});

describe("single session", () => {
  it("starts in the given folder and changes nothing else", async () => {
    const started = await sessionsOf(project, rec).start({
      ...pick,
      place: { kind: "folder", path: "/somewhere" },
    });
    expect(started).toEqual({
      terminal: "term_session_1",
      folder: "/somewhere",
    });
    expect(rec.calls).toEqual(["launchAgent"]);
    expect(rec.runner.sessions).toEqual([
      {
        agent: "agent-a",
        model: "model-a",
        effort: null,
        prompt: "Look at it.",
        workspace: "/somewhere",
      },
    ]);
  });

  it("starts in a new worktree from the current branch", async () => {
    const started = await sessionsOf(project, rec).start({
      ...pick,
      place: { kind: "worktree" },
    });
    expect(started).toEqual({
      terminal: "term_session_1",
      folder: join(project, "worktree"),
    });
    expect(rec.runner.sessions).toEqual([
      expect.objectContaining({ item: "010-ready", base: "main" }),
    ]);
  });

  it("refuses a new worktree while the item's file is not committed", async () => {
    rec.checkouts.uncommitted = async (files) => files;
    await expect(
      sessionsOf(project, rec).start({ ...pick, place: { kind: "worktree" } }),
    ).rejects.toThrow(
      "Not committed: reqs/010-ready.md. The session's worktree starts from the last commit of main",
    );
    expect(rec.calls).toEqual([]);
  });
});
