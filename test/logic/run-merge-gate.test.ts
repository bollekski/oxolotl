import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SkillMap } from "../../src/data/project-settings.contract/index.ts";
import type { RunRequest } from "../../src/logic/pipeline.contract/index.ts";
import {
  recording,
  removeRunProject,
  runProject,
  runsOf,
  workAt,
} from "./run-project.ts";

const story = "010-ready";
const second = "050-bug";
const request: RunRequest = {
  items: [story],
  pipeline: "default",
  worktree: true,
  parallel: false,
  max: null,
  only: {},
  setups: {},
  coordinator: null,
};

let project: string;
beforeEach(async () => {
  project = await runProject();
});
afterEach(() => removeRunProject(project));

async function pipelineFile(
  folder: string,
  merge: "auto" | "human",
  reviews: { step: string; deps: string[] }[] = [],
) {
  const pipelines = join(folder, ".oxolotl", "pipelines");
  await mkdir(pipelines, { recursive: true });
  await writeFile(
    join(pipelines, "default.json"),
    JSON.stringify({
      steps: [
        { step: "build" },
        { step: "verify", deps: ["build"] },
        ...reviews,
      ],
      fix: { step: "fix", rounds: 2 },
      merge,
    }),
  );
}

describe("run steps", () => {
  it("plans exactly the steps the pipeline lists, a reviewing verify step under its own name", async () => {
    const steps = join(project, ".oxolotl", "steps");
    await mkdir(steps, { recursive: true });
    await writeFile(
      join(steps, "pumuckl.md"),
      "---\nkind: verify\n---\n\nCheck the criteria of {id}, review the code and fix the findings yourself.\n",
    );
    const pipelines = join(project, ".oxolotl", "pipelines");
    await mkdir(pipelines, { recursive: true });
    await writeFile(
      join(pipelines, "default.json"),
      JSON.stringify({
        steps: [{ step: "build" }, { step: "pumuckl", deps: ["build"] }],
        merge: "human",
      }),
    );
    const kept = recording(project);
    await runsOf(project, kept).start(request);
    const tasks = kept.runner.plans[0]?.tasks;
    expect(tasks?.map(({ title, deps }) => ({ title, deps }))).toEqual([
      { title: `${story} build`, deps: [] },
      { title: `${story} pumuckl`, deps: [`${story} build`] },
    ]);
    expect(tasks?.[1]?.brief).toContain(
      "review the code and fix the findings yourself",
    );
  });
});

describe("run merge gate", () => {
  it.each([
    ["changes", "verified"],
    ["verified", "changes"],
  ] as const)(
    "blocks automatic merge after %s then %s and repeats both reviews",
    async (first, last) => {
      const steps = join(project, ".oxolotl", "steps");
      await mkdir(steps, { recursive: true });
      await writeFile(
        join(steps, "review.md"),
        "---\nkind: verify\n---\n\nReview {id}.\n",
      );
      await pipelineFile(project, "auto", [
        { step: "review", deps: ["verify"] },
      ]);
      const { kept, run, advance } = await started([story]);
      const work = workAt(run.worktree.path, kept.checkouts);
      await writeFile(
        join(run.worktree.path, "reqs", `${story}.md`),
        "---\ntype: story\nreview: required\nbuilt: abc1234\n---\n# Ready\n\n- [x] Met\n",
      );
      const verdicts = {
        changes: work.markChanges,
        verified: work.markVerified,
      };
      await verdicts[first](story, "abc1234", "verify");
      const lastVerdict = verdicts[last](story, "abc1234", "review");
      if (last === "verified")
        await expect(lastVerdict).rejects.toThrow(
          /stands until the next build/,
        );
      else await lastVerdict;
      expect((await work.content(story)).delivery).toBe("unmet");
      complete(kept, run.runId, story);
      kept.runner.addTasks = async (id, tasks) => {
        expect(tasks.map(({ key, deps }) => ({ key, deps }))).toEqual([
          { key: "fix-1", deps: [] },
          { key: "verify-1", deps: ["fix-1"] },
          { key: "review-1", deps: ["verify-1"] },
        ]);
        const listed = kept.runner.tasks.get(id);
        if (!listed) throw new Error(`Missing run ${id}`);
        return tasks.map(({ key, title }) => {
          listed.push({ taskId: key, title, state: "open", worker: null });
          return { key, taskId: key };
        });
      };
      await expect(advance(story)).resolves.toMatchObject({
        outcome: "fix_round",
      });
      expect(kept.checkouts.merges).toEqual([]);
      await work.markBuilt(story, "def5678");
      expect((await work.content(story)).delivery).toBe("built");
      await work.markVerified(story, "def5678", "verify");
      await expect(advance(story)).resolves.toMatchObject({
        outcome: "tasks_open",
      });
      await work.markVerified(story, "def5678", "review");
      complete(kept, run.runId, story);
      expect((await work.content(story)).delivery).toBe("verified");
      await expect(advance(story)).resolves.toMatchObject({ outcome: "done" });
      expect(kept.checkouts.merges).toEqual([
        { base: "main", branch: "run/x" },
      ]);
    },
  );

  it.each(["auto", "human"] as const)(
    "applies merge: %s after the whole run has passed",
    async (merge) => {
      await pipelineFile(project, merge);
      const { kept, run, advance } = await started([story, second]);
      await verified(story);
      complete(kept, run.runId, story);
      await expect(advance(story)).resolves.toMatchObject({ outcome: "done" });
      expect(kept.checkouts.merges).toEqual([]);
      await verified(second);
      complete(kept, run.runId, second);
      kept.evolution.answer = { outcome: "started", terminal: "term_coach" };
      await expect(advance(second)).resolves.toEqual({
        story: second,
        outcome: "done",
        coach:
          merge === "auto"
            ? { outcome: "started", terminal: "term_coach" }
            : null,
        mergeSkill: null,
      });
      expect(kept.checkouts.merges).toEqual(
        merge === "auto" ? [{ base: "main", branch: "run/x" }] : [],
      );
      expect(kept.evolution.folders).toEqual(merge === "auto" ? [project] : []);
    },
  );

  it("leaves merge manual when an item skipped verify", async () => {
    await pipelineFile(project, "auto");
    const { kept, run, advance } = await started([story, second], {
      verify: [second],
    });
    complete(kept, run.runId, story);
    complete(kept, run.runId, second);
    await verified(second);
    await advance(second);
    expect(kept.checkouts.merges).toEqual([]);
  });

  it("uses the merge gate of the checkout that started the run", async () => {
    await pipelineFile(project, "human");
    const { kept, run, advance } = await started([story]);
    await pipelineFile(run.worktree.path, "auto");
    await verified(story);
    complete(kept, run.runId, story);
    await advance(story);
    expect(kept.checkouts.merges).toEqual([]);
  });

  it("does not merge while a task of the run failed, even with a recorded verdict", async () => {
    await pipelineFile(project, "auto");
    const { kept, run, advance } = await started([story]);
    await verified(story);
    complete(kept, run.runId, story);
    const build = kept.runner.tasks.get(run.runId)?.[0];
    if (build === undefined) throw new Error("The fake holds no build task");
    build.state = "failed";
    await expect(advance(story)).rejects.toThrow(/failed/);
    expect(kept.checkouts.merges).toEqual([]);
  });

  it("leaves the branch unmerged under merge: auto and names the mapped merge skill with branch and base", async () => {
    await pipelineFile(project, "auto");
    await mapSkills(project, { merge: "land" });
    const { kept, run, advance } = await started([story]);
    await verified(story);
    complete(kept, run.runId, story);
    await expect(advance(story)).resolves.toEqual({
      story,
      outcome: "done",
      coach: null,
      mergeSkill: { invocation: "/land", branch: "run/x", base: "main" },
    });
    expect(kept.checkouts.merges).toEqual([]);
    expect(kept.evolution.folders).toEqual([]);
  });

  it("uses the merge skill mapping of the checkout that started the run", async () => {
    await pipelineFile(project, "auto");
    const { kept, run, advance } = await started([story]);
    await mapSkills(run.worktree.path, { merge: "land" });
    await verified(story);
    complete(kept, run.runId, story);
    await expect(advance(story)).resolves.toMatchObject({ mergeSkill: null });
    expect(kept.checkouts.merges).toHaveLength(1);
  });

  it.each([{ skills: {} }, { skills: { merge: "land" } }])(
    "refuses to merge a verdict that exists only in the working tree, skills $skills",
    async ({ skills }) => {
      await pipelineFile(project, "auto");
      await mapSkills(project, skills);
      const { kept, run, advance } = await started([story], {}, [
        `reqs/${story}.md`,
      ]);
      await verified(story);
      complete(kept, run.runId, story);
      await expect(advance(story)).rejects.toThrow(
        "requires committed verdicts",
      );
      expect(kept.checkouts.merges).toEqual([]);
    },
  );
});

async function started(
  items: string[],
  only: RunRequest["only"] = {},
  uncommitted: string[] = [],
) {
  const kept = recording(project);
  const [run] = await runsOf(project, kept).start({ ...request, items, only });
  if (run === undefined) throw new Error("start started no run");
  const worktree = run.worktree.path;
  await cp(join(project, ".oxolotl"), join(worktree, ".oxolotl"), {
    recursive: true,
  });
  const runs = runsOf(worktree, {
    runner: kept.runner,
    evolution: kept.evolution,
    checkouts: {
      ...kept.checkouts,
      current: async () => run.worktree,
      uncommitted: async () => uncommitted,
    },
  });
  return {
    kept,
    run,
    advance: (id: string) => runs.advance(id, "default"),
  };
}

async function mapSkills(folder: string, skills: SkillMap) {
  const file = join(folder, ".oxolotl", "oxolotl.json");
  const settings = JSON.parse(await readFile(file, "utf8"));
  await writeFile(file, JSON.stringify({ ...settings, skills }));
}

async function verified(id: string) {
  await writeFile(
    join(project, "worktree", "reqs", `${id}.md`),
    "---\ntype: story\nreview: required\nbuilt: abc1234\nverified: abc1234 verifier\n---\n# Verified\n\n- [x] Met\n",
  );
}

function complete(
  kept: ReturnType<typeof recording>,
  run: string,
  item: string,
) {
  const tasks = kept.runner.tasks.get(run);
  if (tasks === undefined) throw new Error(`The fake holds no run ${run}`);
  for (const task of tasks) {
    if (task.title.startsWith(`${item} `)) task.state = "completed";
  }
}
