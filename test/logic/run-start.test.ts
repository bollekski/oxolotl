import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import type {
  AgentSetup,
  ProjectSettings,
  SkillMap,
  StepSettings,
} from "../../src/data/project-settings.contract/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import { briefOf, taskBriefOf } from "../../src/logic/pipeline/brief.ts";
import {
  PipelineError,
  type RunRequest,
} from "../../src/logic/pipeline.contract/index.ts";
import {
  type Runner,
  RunnerError,
} from "../../src/logic/runner.contract/index.ts";
import { createOrcaRunner } from "../../src/logic/runner.orca/index.ts";
import type { ItemContent } from "../../src/logic/work.contract/index.ts";
import { vendorBrands } from "../architecture/brands.ts";
import { writePipeline } from "../cli/project.ts";
import { herdrRunnerOver } from "./herdr-runner.ts";
import {
  type Recording,
  recording,
  removeRunProject,
  runProject,
  runsOf,
} from "./run-project.ts";
import { pluginCli } from "./run-stubs.ts";

// Starts runs over a copy of test/fixtures/run; a fake runner keeps the plan, fake run checkouts
// keep the commits and records.
let project: string;
let kept: Recording;

beforeEach(async () => {
  project = await runProject();
  kept = recording(project);
});
afterEach(() => removeRunProject(project));

const runs = (settings?: ProjectSettings) => runsOf(project, kept, settings);

const request = (
  items: string[],
  over: Partial<RunRequest> = {},
): RunRequest => ({
  items,
  pipeline: "default",
  worktree: true,
  parallel: false,
  max: null,
  only: {},
  setups: {},
  coordinator: null,
  ...over,
});

async function planOf(items: string[], over: Partial<RunRequest> = {}) {
  await runs().start(request(items, over));
  const plan = kept.runner.plans.at(-1);
  if (plan === undefined) throw new Error("start created no run");
  return plan;
}

async function coordinatorBrief(
  items: string[],
  over: Partial<RunRequest> = {},
) {
  await runs().start(request(items, over));
  const coordinator = kept.runner.coordinators.at(-1);
  if (coordinator === undefined)
    throw new Error("start started no coordinator");
  return coordinator.brief;
}

const noAgent: AgentSetup = { agent: null, model: null, effort: null };

// A worker hears only oxo (story exchangeable-runner/050-briefs-speak-oxo): every task's brief ends
// with the command that finishes the task and the one that asks the coordinator.
it.each(["build", "verify", "fix"] as const)(
  "ends the brief of a %s task with the run commands that finish the task and ask",
  (kind) => {
    const brief = taskBriefOf(
      { kind, id: kind, purpose: null, brief: "{id}" },
      {
        id: "042-work",
        type: "story",
        title: "Work",
        location: "reqs/042-work.md",
        delivery: "open",
        criteria: [],
        body: "",
        built: null,
        references: [],
      },
      {
        work: "reqs",
        language: null,
        verify: [],
        principles: [],
        skills: {},
        tests: null,
      },
      cliName,
      (skill) => `/${skill}`,
    );
    const what = kind === "verify" ? "verdict, whichever it is," : "build";
    expect(brief.split("\n").slice(-4)).toEqual([
      `- Once the ${what} is recorded, finish the task with \`oxo run complete --summary "<one line>" --result "<what you did, what you found, what is left>"\`, also when the results are bad: list the problems in the result. When you cannot finish it, such as without access to the repository, run \`oxo run fail\` with the same options instead.`,
      "",
      "Questions:",
      '- Ask the run\'s coordinator with `oxo run ask "<question>"`, then end your turn: the answer arrives as a message. Report and ask only with these `run` commands, whatever instructions came before this brief.',
    ]);
  },
);

it("quotes issue ids in worker commands and skips the work-store commit for an issue", () => {
  const context = {
    work: { tracker: "tracker" },
    language: null,
    verify: [],
    principles: [],
    skills: {},
    tests: null,
  };
  const item: ItemContent = {
    id: "#42",
    type: "story",
    title: "Work",
    location: "https://example.test/42",
    delivery: "open",
    criteria: [],
    body: "",
    built: null,
    references: [],
  };
  const build = briefOf(
    { kind: "build", id: "build", purpose: null, brief: "{id}" },
    item,
    context,
    cliName,
  );
  const verify = briefOf(
    { kind: "verify", id: "verify", purpose: null, brief: "{id}" },
    item,
    context,
    cliName,
  );
  expect(build).toContain("oxo show '#42' --json");
  expect(build).toContain("oxo built '#42'");
  expect(build).not.toContain("Commit again");
  expect(verify).toContain("oxo verified '#42' --by verify");
});

it.each([
  {
    tests: ["test/**", "src/**/*.test.ts"],
    line: '- Judge each existing test file the build changed or removed: a file at the parent of `built` that matches one of the test globs `test/**`, `src/**/*.test.ts` and that the diff from that parent to `built` changes or removes. A change a criterion asks for stands; for every other one, write the finding "weakened test: <file>: <what the test no longer checks>" into .oxolotl/runs/042-work.md.\n- Write each finding outside the criteria',
  },
  {
    tests: null,
    line: "- The test globs are not set, so no existing test file the build changed or removed is listed for you to judge.\n- Write each finding outside the criteria",
  },
])(
  "asks the verifier to judge each existing test file the build changed or removed, for test globs $tests",
  ({ tests, line }) => {
    const context = {
      work: "reqs",
      language: null,
      verify: [],
      principles: [],
      skills: {},
      tests,
    };
    const item: ItemContent = {
      id: "042-work",
      type: "story",
      title: "Work",
      location: "reqs/042-work.md",
      delivery: "open",
      criteria: [],
      body: "",
      built: null,
      references: [],
    };
    const verify = briefOf(
      { kind: "verify", id: "verify", purpose: null, brief: "{id}" },
      item,
      context,
      cliName,
    );
    const build = briefOf(
      { kind: "build", id: "build", purpose: null, brief: "{id}" },
      item,
      context,
      cliName,
    );
    expect(verify).toContain(line);
    expect(build).not.toContain("test globs");
  },
);

it("starts a brief with the skill's invocation as its first line, before the project's language", () => {
  const context = {
    work: { tracker: "tracker" },
    language: "de",
    verify: [],
    principles: [],
    skills: { verify: "plugin:check" },
    tests: null,
  };
  const item: ItemContent = {
    id: "#42",
    type: "story",
    title: "Work",
    location: "https://example.test/42",
    delivery: "open",
    criteria: [],
    body: "",
    built: null,
    references: [],
  };
  const brief = taskBriefOf(
    { kind: "verify", id: "verify", purpose: null, brief: "{id}" },
    item,
    context,
    cliName,
    (skill) => `/${skill}`,
  );
  expect(brief).toMatch(
    /^\/plugin:check\n\nWrite everything in the language de\.\n\n#42\n/,
  );
});

// The skill a step starts (docs/domain-model.md, ProjectContext): the purpose a step names, else
// the choice by kind; a build or fix step starts the item's own skill first.
it.each([
  {
    step: "verify with purpose review",
    kind: "verify",
    purpose: "review",
    own: "tdd",
    first: "/code-review",
  },
  {
    step: "build with purpose review",
    kind: "build",
    purpose: "review",
    own: null,
    first: "/code-review",
  },
  {
    step: "build with purpose review",
    kind: "build",
    purpose: "review",
    own: "tdd",
    first: "/tdd",
  },
  {
    step: "fix with purpose review",
    kind: "fix",
    purpose: "review",
    own: "tdd",
    first: "/tdd",
  },
  {
    step: "build without purpose",
    kind: "build",
    purpose: null,
    own: null,
    first: "/story-skill",
  },
  {
    step: "verify without purpose",
    kind: "verify",
    purpose: null,
    own: "tdd",
    first: "/verify-skill",
  },
  {
    step: "fix without purpose",
    kind: "fix",
    purpose: null,
    own: "tdd",
    first: "/tdd",
  },
  {
    step: "fix without purpose",
    kind: "fix",
    purpose: null,
    own: null,
    first: "/fix-skill",
  },
] as const)(
  "starts the brief of a $step with $first when the item's own skill is $own",
  ({ kind, purpose, own, first }) => {
    const brief = taskBriefOf(
      { kind, id: kind, purpose, brief: "{id}" },
      skillItem(own),
      skillContext({
        story: "story-skill",
        verify: "verify-skill",
        fix: "fix-skill",
        review: "code-review",
      }),
      cliName,
      (skill) => `/${skill}`,
    );
    expect(brief.split("\n")[0]).toBe(first);
  },
);

it("starts the brief of a fix step without purpose with no skill when neither the item nor skills.fix names one", () => {
  const brief = taskBriefOf(
    { kind: "fix", id: "fix", purpose: null, brief: "{id}" },
    skillItem(null),
    skillContext({ story: "story-skill", verify: "verify-skill" }),
    cliName,
    (skill) => `/${skill}`,
  );
  expect(brief.split("\n")[0]).toBe("042-work");
});

function skillItem(own: string | null): ItemContent {
  return {
    id: "042-work",
    type: "story",
    title: "Work",
    location: "reqs/042-work.md",
    delivery: "open",
    criteria: [],
    body: "",
    built: null,
    references: [],
    effectiveSkill:
      own === null
        ? { name: "story-skill", source: "map" }
        : { name: own, source: "item" },
  };
}

function skillContext(skills: Record<string, string>) {
  return {
    work: "reqs",
    language: null,
    verify: [],
    principles: [],
    skills,
    tests: null,
  };
}

type TestStep = { id: string; kind: "build" | "verify"; deps: string[] };

// A pipeline "custom" of these steps and a fix step, each with a step file of its own.
function pipelineWith(
  steps: TestStep[],
  coordinator: AgentSetup = noAgent,
): ProjectSettings {
  const settings = createJsonProjectSettings({ projectDir: project });
  const files: StepSettings[] = [
    ...steps.map(({ id, kind }) => ({ id, kind })),
    { id: "fix", kind: "fix" as const },
  ].map(({ id, kind }) => ({
    id,
    kind,
    file: `.oxolotl/steps/${id}.md`,
    purpose: null,
    brief: id === "fix" ? "f" : id,
    ...noAgent,
  }));
  return {
    context: () => settings.context(),
    scale: () => settings.scale(),
    steps: async () => files,
    writePipeline: () => Promise.reject(new Error("not written")),
    writeStep: () => Promise.reject(new Error("not written")),
    createPipeline: () => Promise.reject(new Error("not written")),
    createStep: () => Promise.reject(new Error("not written")),
    pipelines: async () => [
      {
        name: "custom",
        file: ".oxolotl/pipelines/custom.json",
        coordinator,
        steps: steps.map(({ id, deps }) => ({ step: id, deps })),
        fix: { step: "fix", rounds: 1 },
        merge: "human",
      },
    ],
  };
}

const step = (
  id: string,
  deps: string[],
  kind: "build" | "verify" = "build",
): TestStep => ({ id, kind, deps });

const inProject = (file: string) => readFile(join(project, file), "utf8");
const inWorktree = (file: string) => inProject(join("worktree", file));

describe("run start's coordinator", () => {
  it("starts exactly one coordinator after the tasks and the review commit, with the agent, model and effort of the pipeline's coordinator", async () => {
    const settings = pipelineWith(
      [step("build", []), step("verify", ["build"], "verify")],
      { agent: "codex", model: "model-x", effort: "high" },
    );
    await runs(settings).start(request(["010-ready"], { pipeline: "custom" }));
    expect(kept.calls).toEqual(["create", "commit", "startCoordinator"]);
    expect(kept.runner.coordinators).toEqual([
      expect.objectContaining({
        runId: "run_1",
        worktree: join(project, "worktree"),
        agent: "codex",
        model: "model-x",
        effort: "high",
      }),
    ]);
  });

  it("briefs the coordinator with run, item and tasks in the project's language", async () => {
    const brief = await coordinatorBrief(["010-ready"]);
    expect(brief).toMatch(/^Write everything in the language de\./);
    expect(brief).toContain("run_1");
    expect(brief).toContain("- 010-ready: Ready story");
    expect(brief).toContain("task_1 build (the runner's default agent)");
    expect(brief).toContain(
      "task_2 verify (the runner's default agent; after 010-ready build)",
    );
  });

  it.each([
    {
      name: "Orca",
      runner: () =>
        createOrcaRunner({
          cli: "orca",
          repoDir: project,
          agents: kept.agents,
        }),
      instruction:
        "end your turn. A notification of worker news starts your next turn. On that notification, run `oxo run wait run_1 --json --timeout 10`",
    },
    {
      name: "herdr",
      runner: () => herdrRunnerOver(project),
      instruction: "block in `oxo run wait run_1 --json`",
    },
  ])(
    "gives the $name coordinator its wait instruction and only run commands",
    async ({ runner, instruction }) => {
      kept.runner.coordinatorWait = runner().coordinatorWait;
      const brief = await coordinatorBrief(["010-ready"]);
      expect(brief).toContain(instruction);
      for (const command of [
        "`oxo run ready run_1 --json`",
        "`oxo run dispatch run_1 <task> --json`",
        '`oxo run answer run_1 <questionId> "<answer>"`',
        "`oxo run advance 010-ready --pipeline default --json --run run_1`",
      ])
        expect.soft(brief).toContain(command);
      expect(brief).toContain("list ready tasks again to start its dependents");
      const words = new Set(brief.toLowerCase().match(/[a-z]+/g));
      expect(
        [...vendorBrands, "hc", "orchestration", "inbox", "check"].filter(
          (word) => words.has(word),
        ),
      ).toEqual([]);
    },
  );

  it("tells the coordinator to call run advance after every verify", async () => {
    const brief = await coordinatorBrief(["010-ready"]);
    expect(brief).toContain("After each verify task, run");
    expect(brief).toContain(
      "oxo run advance 010-ready --pipeline default --json",
    );
  });

  it("quotes pipeline and verify step names as single arguments in the briefs", async () => {
    await writePipeline(
      project,
      {
        build: { kind: "build", brief: "Build this item." },
        "peer's-review": { kind: "verify", brief: "Review this item." },
      },
      {
        steps: [{ step: "build" }, { step: "peer's-review", deps: ["build"] }],
        merge: "human",
      },
      "team review",
    );
    const brief = await coordinatorBrief(["010-ready"], {
      pipeline: "team review",
      worktree: false,
    });
    expect
      .soft(brief)
      .toContain("oxo run advance 010-ready --pipeline 'team review' --json");
    expect
      .soft(brief)
      .toContain("oxo run defer 010-ready --pipeline 'team review'");
    const verify = kept.runner.plans[0]?.tasks[1]?.brief;
    expect
      .soft(verify)
      .toContain("oxo verified 010-ready --by 'peer'\\''s-review'");
    expect
      .soft(verify)
      .toContain("oxo changes 010-ready --by 'peer'\\''s-review'");
  });

  it("starts an item's tasks only once run advance answered done for the item before", async () => {
    const brief = await coordinatorBrief(["010-ready", "050-bug"]);
    expect(brief).toContain(
      "An item is done on `done` from advance, or after all its tasks if it has no verify step",
    );
    expect(brief).toContain("oxo run advance <id> --pipeline default --json");
  });

  it("tells a coordinator of a run without verify step nothing about run advance", async () => {
    const brief = await coordinatorBrief(["010-ready", "050-bug"], {
      only: { verify: [] },
    });
    expect(brief).not.toContain("run advance");
    expect(brief).toMatch(
      /oxo run finish <id> \S+ tasks_completed --pipeline default/,
    );
    expect(brief).toContain("end the run after the last item.");
  });

  it("names the checkout and its branch without a worktree", async () => {
    const brief = await coordinatorBrief(["010-ready"], { worktree: false });
    expect(brief).toContain(`in checkout ${project} on branch main`);
  });

  it("passes the runner's refusal to start the coordinator on, after the run was created", async () => {
    const refusing: Runner = {
      ...kept.runner,
      startCoordinator: async () => {
        throw new RunnerError("agent_launch_failed", "launch refused");
      },
    };
    const started = runsOf(project, {
      ...kept,
      runner: { ...kept.runner, ...refusing },
    }).start(request(["010-ready"]));
    await expect(started).rejects.toMatchObject({
      code: "agent_launch_failed",
    });
    expect(kept.calls).toEqual(["create", "commit"]);
  });

  it("frames user decisions around the item title, open criteria and answers", async () => {
    const brief = await coordinatorBrief(["010-ready"]);
    expect(brief).toContain(
      "Name the item's title, the exact open criteria (or say none remain)",
    );
    expect(brief).toContain(".oxolotl/runs/010-ready.md");
    expect(brief).toContain("present only the decision and its answers");
    expect(brief).toContain(
      "provide evidence, record your own verdict, stop, or defer the item",
    );
    expect(brief).toContain(
      "first repeat `oxo built 010-ready --sha <sha>` with its stored build, then run `oxo verified 010-ready --by <user>`",
    );
    expect(brief).toContain("stop or defer the item");
    expect(brief).toContain("oxo run defer 010-ready --pipeline default");
    expect(brief).toMatch(
      /oxo run finish 010-ready \S+ stopped --pipeline default/,
    );
  });

  it("fits a three-item run in 11 lines, including language and auto-merge", async () => {
    await writePipeline(
      project,
      {
        build: { kind: "build", brief: "Build this item." },
        verify: { kind: "verify", brief: "Review this item." },
      },
      {
        steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
        merge: "auto",
      },
    );
    const brief = await coordinatorBrief([
      "010-ready",
      "050-bug",
      "todos/later",
    ]);
    expect(brief).toContain("The last successful advance merges the branch.");
    expect(brief).toContain("task_3 build (the runner's default agent)");
    expect(brief).not.toContain("no_progress");
    expect(brief).not.toContain("round_open");
    expect(brief.split("\n")).toHaveLength(11);
  });
});

describe("run start's plan", () => {
  it("plans one task per step of the pipeline, with the pipeline's deps", async () => {
    const plan = await planOf(["010-ready"]);
    expect(plan.items).toEqual(["010-ready"]);
    expect(plan.objective).toBe("010-ready: Ready story");
    expect(plan.tasks.map(({ title, deps }) => ({ title, deps }))).toEqual([
      { title: "010-ready build", deps: [] },
      { title: "010-ready verify", deps: ["010-ready build"] },
    ]);
  });

  it("plans the items one after another in one run without a worktree, in the order listed", async () => {
    const plan = await planOf(["010-ready", "todos/later", "debt/shortcut"], {
      worktree: false,
    });
    expect(plan.objective).toBe(
      "010-ready todos/later debt/shortcut: Ready story, Later todo, Shortcut",
    );
    expect(plan.tasks.map(({ title, deps }) => [title, deps])).toEqual([
      ["010-ready build", []],
      ["010-ready verify", ["010-ready build"]],
      ["todos/later build", ["010-ready verify"]],
      ["todos/later verify", ["todos/later build"]],
      ["debt/shortcut build", ["todos/later verify"]],
      ["debt/shortcut verify", ["debt/shortcut build"]],
    ]);
  });

  it("plans the build steps alone when only keeps the verify step from every item, a dep through it kept", async () => {
    const settings = pipelineWith([
      step("build", []),
      step("check", ["build"], "verify"),
      step("polish", ["check"]),
    ]);
    await runs(settings).start(
      request(["010-ready", "050-bug"], {
        pipeline: "custom",
        only: { check: [] },
      }),
    );
    expect(
      kept.runner.plans[0]?.tasks.map(({ title, deps }) => [title, deps]),
    ).toEqual([
      ["010-ready build", []],
      ["010-ready polish", ["010-ready build"]],
      ["050-bug build", ["010-ready polish"]],
      ["050-bug polish", ["050-bug build"]],
    ]);
  });

  it("briefs each task with the item, the content of its refs, the principles and the gates, in the project's language", async () => {
    for (const { brief } of (await planOf(["010-ready"])).tasks) {
      expect(brief).toMatch(/^Write everything in the language de\./);
      expect(brief).toContain("010-ready: Ready story");
      expect(brief).toContain("- [ ] First criterion");
      expect(brief).toContain("- [x] Second criterion");
      expect(brief).toContain("--- docs/brief.md (docs/brief.md) ---");
      expect(brief).toContain("The brief of the ready story.");
      expect(brief).toContain("- Fail loud.");
      expect(brief).toContain("- test: npm test");
      expect(brief).not.toMatch(/\{(story|refs|principles|verify)\}/);
    }
  });

  it("calls the CLI in every brief with the command the host gives", async () => {
    await runsOf(project, kept, undefined, pluginCli).start(
      request(["010-ready", "todos/later"], { worktree: false }),
    );
    const briefs = [
      ...(kept.runner.plans.at(-1)?.tasks ?? []).map(({ brief }) => brief),
      kept.runner.coordinators.at(-1)?.brief ?? "",
    ];
    expect(briefs).toHaveLength(5);
    const [build, verify, todo, , coordinator] = briefs;
    expect(build).toContain(`\`${pluginCli} built 010-ready\``);
    expect(verify).toContain(`\`${pluginCli} verified 010-ready --by verify\``);
    expect(todo).toContain(`\`${pluginCli} todo done todos/later\``);
    expect(coordinator).toContain(`\`${pluginCli} run advance <id>`);
    expect(coordinator).toContain(`\`${pluginCli} run defer <id>`);
    for (const brief of briefs)
      expect(brief).not.toMatch(new RegExp(`(\`| {2})${cliName} `));
  });

  it("names each item by its id with the CLI's commands to read and mark it, never its file", async () => {
    const plan = await planOf(["010-ready", "todos/later", "debt/shortcut"], {
      worktree: false,
    });
    expect(plan.tasks).toHaveLength(6);
    for (const { title, brief } of plan.tasks) {
      const id = title.slice(0, title.lastIndexOf(" "));
      expect(brief).toContain(`\`oxo show ${id} --json\``);
      expect(brief).not.toContain("reqs/");
      expect(brief).not.toContain(".md:");
    }
    const [build, verify] = plan.tasks;
    expect(build?.brief).toContain(
      '`oxo criterion 010-ready <n> --evidence "<proof>"`',
    );
    expect(verify?.brief).toContain(
      '`oxo criterion 010-ready <n> --unmet "<reason>"`',
    );
  });

  it("tells the builder to tick each criterion it met, commit and record the build", async () => {
    const [build] = (await planOf(["010-ready"])).tasks;
    expect(build?.brief).toMatch(
      /Tick each criterion you met.*\n- Commit your work\.\n- Record the build.*oxo built 010-ready/,
    );
    expect(build?.brief).not.toContain("oxo verified");
  });

  it("tells the verifier to check every criterion, review the code, report findings and record a verdict", async () => {
    const [, verify] = (await planOf(["010-ready"])).tasks;
    expect(verify?.brief).toContain("Open each unmet one with");
    expect(verify?.brief).toContain("--unmet");
    expect(verify?.brief).toContain(
      "Check that the build does what the item asks for",
    );
    expect(verify?.brief).toContain(
      "finding outside the criteria into .oxolotl/runs/010-ready.md",
    );
    expect(verify?.brief).toContain("oxo verified 010-ready --by verify");
    expect(verify?.brief).toContain("oxo changes 010-ready --by verify");
    expect(verify?.brief).not.toContain("oxo built");
  });

  it("tells both steps to commit after recording, so the record reaches the run's branch", async () => {
    for (const { brief } of (await planOf(["010-ready"])).tasks) {
      expect(brief).toMatch(
        /oxo (built|changes) 010-ready[^\n]*\n- Commit again: [^\n]*work store/,
      );
    }
  });

  it("leaves what to do with unfinished work to the step's template", async () => {
    const [build] = (await planOf(["010-ready"])).tasks;
    expect(build?.brief).not.toContain("all the same");
    expect(build?.brief).toContain(
      "- Once the build is recorded, finish the task with `oxo run complete",
    );
  });

  it("leaves asking the user to the step's template and appends only how to record", async () => {
    const { tasks } = await planOf(["010-ready", "050-bug"]);
    const build = tasks.find(({ title }) => title === "050-bug build");
    const [template, finish] = build?.brief.split("\nFinish:\n") ?? [];
    expect(template).toContain("Ask the user in this terminal");
    expect(finish).not.toContain("Ask the user");
    expect(finish).toMatch(
      /^- Tick each criterion .*\n- Record the build .*\n- Once the build is recorded, finish the task with .*\n\nQuestions:\n- Ask the run's coordinator with [^\n]*$/s,
    );
  });

  it("tells a todo's builder to mark it done too, with the todo's text in the brief", async () => {
    const [build] = (await planOf(["todos/later"])).tasks;
    expect(build?.brief).toContain("Measure again.");
    expect(build?.brief).toContain("oxo built todos/later");
    expect(build?.brief).toContain("oxo todo done todos/later");
    expect(build?.brief).not.toContain("oxo criterion");
  });

  it("tells a debt's builder to set it paid with the commit as resolution", async () => {
    const [build] = (await planOf(["debt/shortcut"])).tasks;
    expect(build?.brief).toContain("It costs time.");
    expect(build?.brief).toMatch(/state: paid.*resolution: <sha>/);
  });

  it("orders the steps so every dep comes first, and refuses a cycle", async () => {
    await runs(pipelineWith([step("b", ["a"]), step("a", [])])).start(
      request(["010-ready"], { pipeline: "custom" }),
    );
    expect(kept.runner.plans[0]?.tasks.map((task) => task.title)).toEqual([
      "010-ready a",
      "010-ready b",
    ]);
    await expect(
      runs(pipelineWith([step("a", ["b"]), step("b", ["a"])])).start(
        request(["010-ready"], { pipeline: "custom" }),
      ),
    ).rejects.toThrow(/the steps a, b wait for each other in a cycle/);
  });
});

describe("run start with a canary", () => {
  const buildBrief = async () =>
    (await readFile(join(project, ".oxolotl/steps/build.md"), "utf8")).trim();

  async function writeCanary(step: string, live: string, share: number) {
    const candidate = live.replace(
      "Build the item until every gate passes.",
      "Build the item until every gate passes. Run the gates before the first commit.",
    );
    await mkdir(join(project, ".oxolotl/evolution/steps"), { recursive: true });
    await mkdir(join(project, ".oxolotl/evolution/proposals"), {
      recursive: true,
    });
    await writeFile(
      join(project, `.oxolotl/evolution/steps/${step}.md`),
      candidate,
    );
    await writeFile(
      join(project, `.oxolotl/evolution/proposals/${step}.md`),
      `---\nshare: ${share}\nitems: 4\nbound: fix rounds per item above 1\ncanary: 2026-12-07\n---\n\n# Proposal\n`,
    );
  }

  const candidateBriefs = (plan: {
    tasks: { title: string; brief: string }[];
  }) =>
    plan.tasks
      .filter(({ brief }) =>
        brief.includes("Run the gates before the first commit."),
      )
      .map(({ title }) => title);

  it("gives the candidate to one in share items of its step and the live step to the rest", async () => {
    await writeCanary("build", await buildBrief(), 2);
    const plan = await planOf(["010-ready", "todos/later", "debt/shortcut"], {
      worktree: false,
    });
    expect(candidateBriefs(plan)).toEqual(["010-ready build"]);
    expect(kept.checkouts.saved.map(({ canaryTasks }) => canaryTasks)).toEqual([
      [
        {
          taskId: "task_1",
          step: "build",
          since: "2026-12-07",
          version: "candidate",
        },
        {
          taskId: "task_3",
          step: "build",
          since: "2026-12-07",
          version: "live",
        },
        {
          taskId: "task_5",
          step: "build",
          since: "2026-12-07",
          version: "live",
        },
      ],
    ]);
  });

  it("never runs the candidate of a verify step", async () => {
    const live = await readFile(
      join(project, ".oxolotl/steps/verify.md"),
      "utf8",
    );
    await writeCanary(
      "verify",
      live.replace(
        "---\n\n",
        "---\n\nBuild the item until every gate passes.\n\n",
      ),
      2,
    );
    const plan = await planOf(["010-ready", "todos/later"], {
      worktree: false,
    });
    expect(candidateBriefs(plan)).toEqual([]);
    expect(kept.checkouts.saved[0]?.canaryTasks).toEqual([]);
  });

  it("refuses to start while check reports the canary", async () => {
    await writeCanary("build", await buildBrief(), 1);
    await expect(runs().start(request(["010-ready"]))).rejects.toThrow(
      /\.oxolotl\/evolution\/proposals\/build\.md cannot run: invalid-canary/,
    );
    expect(kept.runner.plans).toEqual([]);
  });
});

describe("run start in parallel", () => {
  it("starts a run of its own for each group of items no blocked_by connects", async () => {
    const started = await runs().start(
      request(["010-ready", "todos/later", "050-bug"], { parallel: true }),
    );
    expect(started.map((run) => run.stories)).toEqual([
      ["010-ready", "050-bug"],
      ["todos/later"],
    ]);
    expect(kept.runner.plans.map((plan) => plan.items)).toEqual([
      ["010-ready", "050-bug"],
      ["todos/later"],
    ]);
    expect(kept.runner.coordinators).toHaveLength(2);
  });

  it("refuses every item before it starts the first run", async () => {
    const started = runs().start(
      request(["010-ready", "todos/later", "040-verified"], { parallel: true }),
    );
    await expect(started).rejects.toThrow(
      "040-verified is not in the frontier",
    );
    expect(kept.calls).toEqual([]);
  });

  it("refuses parallel runs without a worktree", async () => {
    const started = runs().start(
      request(["010-ready", "todos/later"], {
        parallel: true,
        worktree: false,
      }),
    );
    await expect(started).rejects.toThrow("need a worktree of their own");
    expect(kept.calls).toEqual([]);
  });

  it("starts one run of independent items without parallel", async () => {
    const started = await runs().start(request(["010-ready", "todos/later"]));
    expect(started.map((run) => run.stories)).toEqual([
      ["010-ready", "todos/later"],
    ]);
  });
});

describe("run start with a cap and steps per item", () => {
  it("takes the first items up to the cap and leaves the rest untouched, unchecked too", async () => {
    const [started] = await runs().start(
      request(["010-ready", "todos/later", "040-verified"], {
        max: 2,
        worktree: false,
      }),
    );
    expect(started?.stories).toEqual(["010-ready", "todos/later"]);
    expect(kept.runner.plans[0]?.objective).toBe(
      "010-ready todos/later: Ready story, Later todo",
    );
    expect(kept.checkouts.commits[0]?.files).toEqual([
      "reqs/010-ready.md",
      "reqs/todos/later.md",
    ]);
  });

  it.each([0, 1.5])("refuses the cap %s", async (max) => {
    const started = runs().start(request(["010-ready"], { max }));
    await expect(started).rejects.toThrow(PipelineError);
    await expect(started).rejects.toThrow("from 1, not");
    expect(kept.calls).toEqual([]);
  });

  it("reviews only the items that get a verify step; the others are built", async () => {
    const plan = await planOf(["010-ready", "todos/later", "debt/shortcut"], {
      only: { verify: ["debt/shortcut"] },
      worktree: false,
    });
    expect(plan.tasks.map(({ title, deps }) => [title, deps])).toEqual([
      ["010-ready build", []],
      ["todos/later build", ["010-ready build"]],
      ["debt/shortcut build", ["todos/later build"]],
      ["debt/shortcut verify", ["debt/shortcut build"]],
    ]);
    expect(await inProject("reqs/debt/shortcut.md")).toContain(
      "review: required\n",
    );
    expect(await inProject("reqs/010-ready.md")).not.toContain("review:");
    expect(kept.checkouts.commits.map((commit) => commit.files)).toEqual([
      ["reqs/debt/shortcut.md"],
    ]);
  });

  it("tells the coordinator which items need no run advance", async () => {
    const brief = await coordinatorBrief(["010-ready", "todos/later"], {
      only: { verify: ["010-ready"] },
      worktree: false,
    });
    expect(brief).toContain("after all its tasks if it has no verify step");
    expect(brief).toContain("After each verify task");
  });

  it("writes no review when no item gets the verify step", async () => {
    const brief = await coordinatorBrief(["010-ready"], {
      only: { verify: [] },
    });
    expect(brief).toContain("An item is done after all its tasks.");
    expect(kept.checkouts.commits).toEqual([]);
  });

  it("gives every item the steps only does not name, and a later step's dep on a step left out gives way to that step's deps", async () => {
    const settings = pipelineWith([
      step("build", []),
      step("polish", ["build"]),
      step("check", ["polish"], "verify"),
    ]);
    await runs(settings).start(
      request(["010-ready"], {
        pipeline: "custom",
        only: { polish: [], unknown: [] },
      }),
    );
    expect(
      kept.runner.plans[0]?.tasks.map(({ title, deps }) => [title, deps]),
    ).toEqual([
      ["010-ready build", []],
      ["010-ready check", ["010-ready build"]],
    ]);
  });
});

describe("run start", () => {
  it("answers the run with its items and the runner's task ids per item and step", async () => {
    expect(await runs().start(request(["010-ready", "050-bug"]))).toEqual([
      {
        story: "010-ready",
        stories: ["010-ready", "050-bug"],
        pipeline: "default",
        runId: "run_1",
        worktree: { path: join(project, "worktree"), branch: "run/x" },
        tasks: [
          ["build", "010-ready", 1],
          ["verify", "010-ready", 2],
          ["build", "050-bug", 3],
          ["verify", "050-bug", 4],
        ].map(([stepId, story, number]) => ({
          step: stepId,
          taskId: `task_${number}`,
          title: `${story} ${stepId}`,
          story,
        })),
        coordinator: { handle: "term_1" },
      },
    ]);
  });

  it("writes review: required into each item where the run works and commits those files", async () => {
    await runs().start(request(["010-ready", "debt/shortcut"]));
    for (const file of ["reqs/010-ready.md", "reqs/debt/shortcut.md"]) {
      expect(await inWorktree(file)).toContain("review: required\n");
      expect(await inProject(file)).not.toContain("review:");
    }
    expect(kept.checkouts.commits).toEqual([
      {
        folder: join(project, "worktree"),
        files: ["reqs/010-ready.md", "reqs/debt/shortcut.md"],
        message: "Require review of 010-ready, debt/shortcut",
      },
    ]);
  });

  it("writes and commits no review for an item that gets no verify step", async () => {
    await runs().start(request(["010-ready"], { only: { verify: [] } }));
    expect(await inWorktree("reqs/010-ready.md")).not.toContain("review:");
    expect(kept.checkouts.commits).toEqual([]);
  });

  it("starts a worktree from the current branch and remembers both branches", async () => {
    await runs().start(request(["010-ready"]));
    expect(kept.runner.plans[0]?.place).toEqual({
      kind: "worktree",
      base: "main",
    });
    expect(kept.checkouts.saved).toEqual([
      {
        runId: "run_1",
        checkout: project,
        coordinator: "term_1",
        branches: { run: "run/x", base: "main" },
        buildTasks: [{ taskId: "task_1", item: "010-ready", start: null }],
        canaryTasks: [],
        setups: { coordinator: null, steps: {} },
      },
    ]);
  });

  it("works in the checkout on its current branch without a worktree", async () => {
    await runs().start(request(["010-ready"], { worktree: false }));
    expect(kept.runner.plans[0]?.place).toEqual({
      kind: "checkout",
      path: project,
      branch: "main",
    });
    expect(await inProject("reqs/010-ready.md")).toContain(
      "review: required\n",
    );
    expect(kept.checkouts.saved[0]?.branches).toBeNull();
  });

  it("refuses a second run without worktree while one works in the checkout", async () => {
    await runs().start(request(["010-ready"], { worktree: false }));
    const second = runs().start(request(["todos/later"], { worktree: false }));
    await expect(second).rejects.toThrow(PipelineError);
    await expect(second).rejects.toThrow(
      `The run run_1 still works in ${project} without a worktree`,
    );
    expect(kept.runner.plans).toHaveLength(1);
  });

  it("starts a run with a worktree beside one that works in the checkout", async () => {
    await runs().start(request(["010-ready"], { worktree: false }));
    await runs().start(request(["todos/later"]));
    expect(kept.runner.plans).toHaveLength(2);
  });

  it.each([
    [
      "its tasks all settled",
      () => {
        for (const task of kept.runner.tasks.get("run_1") ?? [])
          task.state = "completed";
      },
    ],
    [
      "its coordinator's terminal closed",
      () => void kept.runner.closed.add("term_1"),
    ],
    [
      "the runner no longer knows it",
      () => void kept.runner.tasks.delete("run_1"),
    ],
  ])("starts the next run in the checkout once %s", async (_, settle) => {
    await runs().start(request(["010-ready"], { worktree: false }));
    settle();
    await runs().start(request(["todos/later"], { worktree: false }));
    expect(kept.runner.plans).toHaveLength(2);
  });

  it("accepts an item blocked by one listed before it", async () => {
    const plan = await planOf(["010-ready", "050-bug"]);
    expect(plan.items).toEqual(["010-ready", "050-bug"]);
  });

  it.each([
    [
      ["020-blocked"],
      "020-blocked is not in the frontier: it is blocked by 010-ready",
    ],
    [
      ["050-bug", "010-ready"],
      "050-bug is not in the frontier: it is blocked by 010-ready",
    ],
    [["060-built"], "060-built is not in the frontier: it is built"],
    [["todos/finished"], "todos/finished is done since 2026-11-01 10:00"],
    [["debt/paid"], "debt/paid is paid"],
    [["010-ready", "010-ready"], "010-ready is listed twice"],
    [[], "A run needs at least one item"],
    [["999-missing"], "No work item or debt has the id 999-missing"],
  ])("refuses %j, names why and changes nothing", async (items, reason) => {
    await expect(runs().start(request(items))).rejects.toThrow(reason);
    expect(kept.calls).toEqual([]);
  });

  it("keeps a manually added id with a leading dash out of the runner", async () => {
    const ready = await readFile(join(project, "reqs/010-ready.md"));
    await writeFile(join(project, "reqs/-ready.md"), ready);

    await expect(runs().start(request(["-ready"]))).rejects.toThrow(
      "No work item or debt has the id -ready",
    );
    expect(kept.calls).toEqual([]);
  });

  it("refuses a run with a worktree over uncommitted items, and takes them without one", async () => {
    kept.checkouts.uncommitted = async (files) => files;
    await expect(runs().start(request(["010-ready"]))).rejects.toThrow(
      "Not committed: reqs/010-ready.md. The run's worktree starts from the last commit of main; commit these files, or start without a worktree.",
    );
    expect(kept.calls).toEqual([]);
    await runs().start(request(["010-ready"], { worktree: false }));
    expect(kept.runner.plans).toHaveLength(1);
  });

  it("plans a pipeline without a verify step and writes no review", async () => {
    await runs(pipelineWith([step("build", [])])).start(
      request(["010-ready"], { pipeline: "custom" }),
    );
    expect(kept.runner.plans[0]?.tasks.map((task) => task.title)).toEqual([
      "010-ready build",
    ]);
    expect(kept.checkouts.commits).toEqual([]);
  });
});

describe("run start of an item without its build step", () => {
  const builtOnly = (items: string[], over: Partial<RunRequest> = {}) =>
    request(items, { only: { build: [] }, ...over });

  it("plans the verify step alone on a built item and requires its review", async () => {
    const [run] = await runs().start(builtOnly(["060-built"]));
    expect(run?.tasks).toEqual([
      {
        step: "verify",
        taskId: "task_1",
        title: "060-built verify",
        story: "060-built",
      },
    ]);
    expect(kept.runner.plans[0]?.tasks[0]?.deps).toEqual([]);
    expect(kept.runner.plans[0]?.tasks[0]?.brief).toContain("Built: abc1234");
    expect(await inWorktree("reqs/060-built.md")).toContain(
      "review: required\n",
    );
    expect(kept.runner.coordinators[0]?.brief).toContain(
      "oxo run advance 060-built",
    );
  });

  it("works in the checkout without a worktree", async () => {
    await runs().start(builtOnly(["060-built"], { worktree: false }));
    expect(await inProject("reqs/060-built.md")).toContain(
      "review: required\n",
    );
  });

  it("lets only name the first step for some items: the others keep every step", async () => {
    await runs().start(
      request(["060-built", "todos/later"], {
        only: { build: ["todos/later"] },
        worktree: false,
      }),
    );
    expect(
      kept.runner.plans[0]?.tasks.map(({ title, deps }) => [title, deps]),
    ).toEqual([
      ["060-built verify", []],
      ["todos/later build", ["060-built verify"]],
      ["todos/later verify", ["todos/later build"]],
    ]);
  });

  it.each([
    ["010-ready", "open"],
    ["030-unmet", "unmet"],
    ["040-verified", "verified"],
  ])("refuses %s, which is %s", async (item, delivery) => {
    await expect(runs().start(builtOnly([item]))).rejects.toThrow(
      `${item} is not built: its delivery is ${delivery}`,
    );
    expect(kept.calls).toEqual([]);
  });

  it("refuses an item that only leaves without any step", async () => {
    const started = runs().start(
      request(["010-ready"], { only: { build: [], verify: [] } }),
    );
    await expect(started).rejects.toThrow("010-ready gets no step");
    expect(kept.calls).toEqual([]);
  });
});

describe("run start with setups", () => {
  it("names the setup of a step and of the fix step in the coordinator's brief, only for the steps the run sets", async () => {
    const brief = await coordinatorBrief(["010-ready"], {
      setups: {
        verify: { agent: null, model: "model-v", effort: "high" },
        fix: { agent: null, model: "model-f", effort: null },
      },
    });
    expect(brief).toContain("task_1 build (the runner's default agent)");
    expect(brief).toContain(
      "verify (model model-v, effort high; after 010-ready build)",
    );
    expect(brief).toContain("fix uses model model-f");
  });

  it("runs a step with the agent, model and effort its setup names", async () => {
    const settings = pipelineWith([step("build", [])]);
    const withAgent: ProjectSettings = {
      ...settings,
      steps: async () =>
        (await settings.steps()).map((file) => ({ ...file, agent: "codex" })),
    };
    await runs(withAgent).start(
      request(["010-ready"], {
        pipeline: "custom",
        setups: { build: { agent: "claude", model: "model-b", effort: "low" } },
      }),
    );
    expect(kept.runner.coordinators[0]?.brief).toContain(
      "build (agent claude, model model-b, effort low)",
    );
  });

  it("names a step's kind where its name differs", async () => {
    await runs(
      pipelineWith([step("build", []), step("check", ["build"], "verify")]),
    ).start(request(["010-ready"], { pipeline: "custom" }));
    expect(kept.runner.coordinators[0]?.brief).toContain(
      "check (verify step, ",
    );
  });

  it("starts the coordinator with the setup the run names and keeps the setups in the run's record", async () => {
    const coordinator = { agent: "codex", model: "model-c", effort: "high" };
    const fix = { agent: "codex", model: "model-f", effort: null };
    await runs().start(
      request(["010-ready"], { coordinator, setups: { fix } }),
    );
    expect(kept.runner.coordinators[0]).toMatchObject(coordinator);
    expect(kept.checkouts.saved[0]?.setups).toEqual({
      coordinator,
      steps: { fix },
    });
  });

  it("refuses a setup for a step the pipeline lacks and changes nothing", async () => {
    const started = runs().start(
      request(["010-ready"], {
        setups: { polish: { agent: null, model: "model-p", effort: null } },
      }),
    );
    await expect(started).rejects.toThrow(
      'The pipeline "default" has no step polish',
    );
    expect(kept.calls).toEqual([]);
  });
});

describe("the skills the coordinator starts", () => {
  async function configure(
    skills: SkillMap,
    merge: "auto" | "human" = "human",
  ) {
    const settingsFile = join(project, ".oxolotl", "oxolotl.json");
    const settings = JSON.parse(await inProject(".oxolotl/oxolotl.json"));
    await writeFile(settingsFile, JSON.stringify({ ...settings, skills }));
    const pipelineFile = join(project, ".oxolotl", "pipelines", "default.json");
    const pipeline = JSON.parse(
      await inProject(".oxolotl/pipelines/default.json"),
    );
    await writeFile(
      pipelineFile,
      JSON.stringify({ ...pipeline, merge, coordinator: { agent: "codex" } }),
    );
    kept.agents.skillInvocation = (agent, skill) => `${agent}>${skill}`;
  }

  it.each([
    {
      skills: { coordinate: "lead" },
      start: ["codex>lead", "", "Write everything in the language de."],
    },
    {
      skills: {},
      start: [
        "Write everything in the language de.",
        "",
        "Coordinate run_1 in worktree <worktree> on branch run/x. Work through the items in order:",
      ],
    },
  ])(
    "starts the coordinator's brief with $start.0",
    async ({ skills, start }) => {
      await configure(skills);
      const brief = await coordinatorBrief(["010-ready"]);
      expect(brief.split("\n").slice(0, 3)).toEqual(
        start.map((line) =>
          line.replace("<worktree>", join(project, "worktree")),
        ),
      );
    },
  );

  const deliverLines = [
    "After the last item, before ending the run, start the deliver skill: `codex>ship branch run/x base main items 010-ready 050-bug`.",
    "Your last message of the run names whether the deliver skill ran and its outcome as the skill reports it.",
  ];

  it.each([
    {
      case: "mapped, worktree, merge: human",
      skills: { deliver: "ship" },
      worktree: true,
      merge: "human" as const,
      lines: deliverLines,
    },
    {
      case: "unmapped",
      skills: {},
      worktree: true,
      merge: "human" as const,
      lines: [],
    },
    {
      case: "without worktree",
      skills: { deliver: "ship" },
      worktree: false,
      merge: "human" as const,
      lines: [],
    },
    {
      case: "merge: auto",
      skills: { deliver: "ship" },
      worktree: true,
      merge: "auto" as const,
      lines: [],
    },
  ])(
    "tells the coordinator to deliver after the last item: $case",
    async ({ skills, worktree, merge, lines }) => {
      await configure(skills, merge);
      const brief = await coordinatorBrief(["010-ready", "050-bug"], {
        worktree,
      });
      expect(
        brief.split("\n").filter((line) => line.includes("deliver skill")),
      ).toEqual(lines);
    },
  );

  it.each([
    {
      skills: { merge: "land" },
      text: "The last successful advance leaves the branch unmerged and names the merge skill with branch and base: start it as named and show its outcome to the user.",
    },
    {
      skills: {},
      text: "The last successful advance merges the branch. Show any merge error to the user.",
    },
  ])(
    "tells the coordinator under merge: auto who merges: $text",
    async ({ skills, text }) => {
      await configure(skills, "auto");
      expect(await coordinatorBrief(["010-ready"])).toContain(text);
    },
  );
});
