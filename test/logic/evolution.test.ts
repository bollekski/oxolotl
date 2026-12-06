import { describe, expect, it } from "vitest";
import type {
  EvolutionSettings,
  StepSettings,
} from "../../src/data/project-settings.contract/index.ts";
import { createEvolution } from "../../src/logic/evolution/index.ts";
import { EvolutionError } from "../../src/logic/evolution.contract/index.ts";
import {
  type AgentLaunch,
  RunnerError,
} from "../../src/logic/runner.contract/index.ts";
import type { ItemStatus } from "../../src/logic/work.contract/index.ts";

// The candidate gate of docs/evolution.md, "Candidate and history", and the trigger of "Trigger
// and autonomy", over settings as the files state them.

const live: StepSettings = {
  id: "verify",
  file: ".oxolotl/steps/verify.md",
  kind: "verify",
  agent: "claude",
  model: "opus",
  effort: "medium",
  brief: "Check the build. Run every gate.",
};

const candidate = (change: Partial<StepSettings>): StepSettings => ({
  ...live,
  file: `.oxolotl/evolution/steps/${change.id ?? live.id}.md`,
  ...change,
});

type Project = {
  setting?: unknown;
  /** The live steps; the verify step without. */
  steps?: StepSettings[];
  evolution?: Partial<EvolutionSettings>;
  /** The verdict commit of each verified item. */
  verified?: string[];
  /** The commit that last changed the history; null without one. */
  lastAnswer?: string | null;
  /** The verdict commits in the history of lastAnswer. */
  answered?: string[];
  refuseLaunch?: true;
};

const brief = "# Coach\n\nFind one pattern.";

function evolutionOf(project: Project) {
  const launches: AgentLaunch[] = [];
  const evolution = createEvolution({
    settings: {
      steps: async () => project.steps ?? [live],
      evolution: async () => ({
        candidates: [],
        proposals: [],
        history: { file: ".oxolotl/evolution/history.md", lines: [] },
        coachBrief: brief,
        ...project.evolution,
      }),
      evolutionSetting: async () => ({
        file: ".oxolotl/oxolotl.json",
        value: project.setting,
      }),
    },
    runner: {
      launchAgent: async (launch) => {
        if (project.refuseLaunch)
          throw new RunnerError("agent_failed", "The agent did not start.");
        launches.push(launch);
        return { handle: "term_coach" };
      },
    },
    workspace: "/project",
    work: {
      status: async () =>
        (project.verified ?? []).map(
          (commit, index) =>
            ({
              id: `0${index}-item`,
              delivery: "verified",
              record: { verified: `${commit} reviewer` },
            }) as unknown as ItemStatus,
        ),
    },
    checkouts: {
      lastCommitOf: async () => project.lastAnswer ?? null,
      isAncestor: async (commit) => (project.answered ?? []).includes(commit),
    },
  });
  return { evolution, launches };
}

function check(evolution: Partial<EvolutionSettings>) {
  return evolutionOf({
    evolution: {
      proposals: [".oxolotl/evolution/proposals/verify.md"],
      ...evolution,
    },
  }).evolution.check();
}

const rules = async (evolution: Partial<EvolutionSettings>) =>
  (await check(evolution)).map(({ rule }) => rule);

describe("evolution check", () => {
  it.each<[string, Partial<StepSettings>]>([
    [
      "one sentence of the brief",
      { brief: "Check the build. Run every gate twice." },
    ],
    ["the model", { model: "sonnet" }],
    ["the effort", { effort: "high" }],
    ["the agent", { agent: "codex" }],
    ["a field the live step leaves to the runner", { effort: null }],
  ])("accepts a candidate that changes %s", async (_, change) => {
    expect(await check({ candidates: [candidate(change)] })).toEqual([]);
  });

  it("accepts candidates of several steps, each with its proposal", async () => {
    const build: StepSettings = {
      ...live,
      id: "build",
      file: ".oxolotl/steps/build.md",
      kind: "build",
    };
    const findings = await evolutionOf({
      steps: [live, build],
      evolution: {
        candidates: [
          candidate({ model: "sonnet" }),
          {
            ...build,
            file: ".oxolotl/evolution/steps/build.md",
            effort: "high",
          },
        ],
        proposals: [
          ".oxolotl/evolution/proposals/build.md",
          ".oxolotl/evolution/proposals/verify.md",
        ],
      },
    }).evolution.check();
    expect(findings).toEqual([]);
  });

  it("reports a candidate for a step without a live file", async () => {
    expect(
      await check({
        candidates: [candidate({ id: "review" })],
        proposals: [".oxolotl/evolution/proposals/review.md"],
      }),
    ).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/steps/review.md",
        file: ".oxolotl/evolution/steps/review.md",
        rule: "candidate-unknown-step",
        step: "review",
        stepFile: ".oxolotl/steps/review.md",
      },
    ]);
  });

  it("reports a changed kind", async () => {
    expect(await check({ candidates: [candidate({ kind: "fix" })] })).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/steps/verify.md",
        file: ".oxolotl/evolution/steps/verify.md",
        rule: "candidate-changes-kind",
        step: "verify",
        from: "verify",
        to: "fix",
      },
    ]);
  });

  it.each<[Partial<StepSettings>, string[]]>([
    [{ model: "sonnet", effort: "high" }, ["model", "effort"]],
    [{ agent: "codex", brief: "Check the build." }, ["agent", "brief"]],
  ])("reports several changes of %o", async (change, changes) => {
    expect(await check({ candidates: [candidate(change)] })).toEqual([
      expect.objectContaining({ rule: "candidate-several-changes", changes }),
    ]);
  });

  it("reports a candidate equal to its live step", async () => {
    expect(await rules({ candidates: [candidate({})] })).toEqual([
      "candidate-unchanged",
    ]);
  });

  it("reports a candidate without the proposal named after its step, and no proposal without a candidate", async () => {
    expect(
      await check({
        candidates: [candidate({ model: "sonnet" })],
        proposals: [".oxolotl/evolution/proposals/rules.md"],
      }),
    ).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/proposals/verify.md",
        file: ".oxolotl/evolution/proposals/verify.md",
        rule: "candidate-without-proposal",
        step: "verify",
      },
    ]);
    expect(
      await check({ proposals: [".oxolotl/evolution/proposals/rules.md"] }),
    ).toEqual([]);
  });

  it.each([
    "verify promoted asks for error paths",
    "2026-12-06 promoted asks for error paths",
    "2026-12-06 verify accepted asks for error paths",
    "2026-12-06 verify promoted",
    "2026-13-06 verify rejected no pattern",
  ])("reports the history line %j", async (text) => {
    expect(
      await check({
        history: {
          file: ".oxolotl/evolution/history.md",
          lines: ["2026-12-05 build rejected one item only", "", text],
        },
      }),
    ).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/history.md",
        file: ".oxolotl/evolution/history.md",
        rule: "invalid-history-line",
        line: 3,
        text,
      },
    ]);
  });
});

describe("the setting evolution", () => {
  it.each([
    [undefined],
    ["off"],
    ["on-demand"],
    ["after-run"],
    [{ threshold: 1 }],
    [{ threshold: 12 }],
  ])("accepts %j", async (setting) => {
    expect(await evolutionOf({ setting }).evolution.check()).toEqual([]);
  });

  it.each<[unknown, string]>([
    ["sometimes", "unknown-evolution"],
    [true, "unknown-evolution"],
    [{ trigger: "threshold" }, "unknown-evolution"],
    ["threshold", "evolution-threshold-without-number"],
    [{ threshold: "5" }, "evolution-threshold-without-number"],
    [{ threshold: 0 }, "evolution-threshold-without-number"],
    [{ threshold: 2.5 }, "evolution-threshold-without-number"],
  ])("reports %j as %s", async (setting, rule) => {
    expect(await evolutionOf({ setting }).evolution.check()).toEqual([
      {
        severity: "error",
        id: ".oxolotl/oxolotl.json",
        file: ".oxolotl/oxolotl.json",
        rule,
        value: JSON.stringify(setting),
      },
    ]);
  });
});

describe("a coach session the user starts", () => {
  it.each(["on-demand", "after-run", { threshold: 3 }])(
    "starts with %j in the project's folder with the coach's brief",
    async (setting) => {
      const { evolution, launches } = evolutionOf({ setting });
      expect(await evolution.startCoach()).toEqual({ terminal: "term_coach" });
      expect(launches).toEqual([
        {
          workspace: "/project",
          agent: null,
          model: null,
          effort: null,
          prompt: brief,
        },
      ]);
    },
  );

  it.each<[string, Project, RegExp]>([
    ["evolution is missing", {}, /evolution is off/],
    ["evolution is off", { setting: "off" }, /evolution is off/],
    ["evolution is invalid", { setting: "often" }, /evolution is "often"/],
    [
      "a candidate waits",
      {
        setting: "on-demand",
        evolution: {
          candidates: [candidate({ model: "sonnet" })],
          proposals: [".oxolotl/evolution/proposals/verify.md"],
        },
      },
      /\.oxolotl\/evolution\/steps\/verify\.md waits for your answer/,
    ],
    [
      "a proposal without candidate waits",
      {
        setting: "on-demand",
        evolution: { proposals: [".oxolotl/evolution/proposals/rules.md"] },
      },
      /\.oxolotl\/evolution\/proposals\/rules\.md waits for your answer/,
    ],
    [
      "the brief is missing",
      { setting: "on-demand", evolution: { coachBrief: null } },
      /\.oxolotl\/evolution\/coach\.md is missing/,
    ],
  ])("is refused when %s", async (_, project, reason) => {
    const { evolution, launches } = evolutionOf(project);
    const started = evolution.startCoach();
    await expect(started).rejects.toThrow(EvolutionError);
    await expect(started).rejects.toThrow(reason);
    expect(launches).toEqual([]);
  });
});

describe("a coach session after a merge", () => {
  it("starts one session with after-run", async () => {
    const { evolution, launches } = evolutionOf({ setting: "after-run" });
    expect(await evolution.afterMerge()).toEqual({
      outcome: "started",
      terminal: "term_coach",
    });
    expect(launches).toHaveLength(1);
  });

  it.each<[unknown, string]>([
    [undefined, "off"],
    ["off", "off"],
    ["on-demand", "on-demand"],
  ])("starts none with %j", async (setting, trigger) => {
    const { evolution, launches } = evolutionOf({ setting });
    expect(await evolution.afterMerge()).toEqual({
      outcome: "not-due",
      trigger,
    });
    expect(launches).toEqual([]);
  });

  it.each<[string, Project, number]>([
    [
      "verified after the last answer reach the threshold",
      {
        setting: { threshold: 2 },
        verified: ["a1", "b2", "c3"],
        lastAnswer: "h9",
        answered: ["a1"],
      },
      1,
    ],
    [
      "verified without a history reach the threshold",
      { setting: { threshold: 3 }, verified: ["a1", "b2", "c3"] },
      1,
    ],
    [
      "verified after the last answer stay below the threshold",
      {
        setting: { threshold: 3 },
        verified: ["a1", "b2", "c3"],
        lastAnswer: "h9",
        answered: ["a1"],
      },
      0,
    ],
  ])("with a threshold, items %s", async (_, project, sessions) => {
    const { evolution, launches } = evolutionOf(project);
    await evolution.afterMerge();
    expect(launches).toHaveLength(sessions);
  });

  it("starts none while a candidate waits for the user's answer", async () => {
    const { evolution, launches } = evolutionOf({
      setting: "after-run",
      evolution: {
        candidates: [candidate({ model: "sonnet" })],
        proposals: [".oxolotl/evolution/proposals/verify.md"],
      },
    });
    expect(await evolution.afterMerge()).toEqual({
      outcome: "answer-pending",
      file: ".oxolotl/evolution/steps/verify.md",
    });
    expect(launches).toEqual([]);
  });

  it.each<[string, Project, RegExp]>([
    ["the setting is invalid", { setting: "daily" }, /evolution is "daily"/],
    [
      "the runner refuses",
      { setting: "after-run", refuseLaunch: true },
      /The agent did not start/,
    ],
  ])("reports that %s and lets the merge stand", async (_, project, reason) => {
    const coach = await evolutionOf(project).evolution.afterMerge();
    expect(coach).toMatchObject({ outcome: "refused" });
    expect(coach.outcome === "refused" && coach.reason).toMatch(reason);
  });
});
