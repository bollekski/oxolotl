import { describe, expect, it } from "vitest";
import type {
  EvolutionSettings,
  ProposalSettings,
  StepSettings,
} from "../../src/data/project-settings.contract/index.ts";
import { createEvolution } from "../../src/logic/evolution/index.ts";
import {
  EvolutionError,
  runsCandidate,
} from "../../src/logic/evolution.contract/index.ts";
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
  purpose: null,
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
  autonomy?: unknown;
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

const proposal = (
  name: string,
  frontmatter: Record<string, string> = {},
): ProposalSettings => ({
  file: `.oxolotl/evolution/proposals/${name}.md`,
  name,
  frontmatter,
});

function evolutionOf(project: Project) {
  const launches: AgentLaunch[] = [];
  const evolution = createEvolution({
    settings: {
      steps: async () => project.steps ?? [live],
      evolution: async () => ({
        candidates: [],
        proposals: [],
        history: { file: ".oxolotl/evolution/history.md", lines: [] },
        rounds: { file: ".oxolotl/evolution/rounds.md", lines: [] },
        coachBrief: brief,
        ...project.evolution,
      }),
      evolutionSetting: async () => ({
        file: ".oxolotl/oxolotl.json",
        value: project.setting,
      }),
      autonomySetting: async () => ({
        file: ".oxolotl/oxolotl.json",
        value: project.autonomy,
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
      proposals: [proposal("verify")],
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
        proposals: [proposal("build"), proposal("verify")],
      },
    }).evolution.check();
    expect(findings).toEqual([]);
  });

  it("reports a candidate for a step without a live file", async () => {
    expect(
      await check({
        candidates: [candidate({ id: "review" })],
        proposals: [proposal("review")],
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
        proposals: [proposal("rules")],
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
    expect(await check({ proposals: [proposal("rules")] })).toEqual([]);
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

describe("a canary", () => {
  const build: StepSettings = {
    ...live,
    id: "build",
    file: ".oxolotl/steps/build.md",
    kind: "build",
  };
  const buildCandidate: StepSettings = {
    ...build,
    file: ".oxolotl/evolution/steps/build.md",
    model: "sonnet",
  };
  const running = {
    share: "3",
    items: "4",
    bound: "fix rounds above 1",
    canary: "2026-12-07",
  };

  const canariesOf = (evolution: Partial<EvolutionSettings>) =>
    evolutionOf({ steps: [live, build], evolution }).evolution.canaries();

  it("runs the candidate's one change with the share of its proposal", async () => {
    expect(
      await canariesOf({
        candidates: [buildCandidate],
        proposals: [proposal("build", running)],
      }),
    ).toEqual([
      {
        step: "build",
        change: { model: "sonnet" },
        share: 3,
        since: "2026-12-07",
      },
    ]);
  });

  it("does not run before the user answered canary", async () => {
    expect(
      await canariesOf({
        candidates: [buildCandidate],
        proposals: [proposal("build", { share: "3" })],
      }),
    ).toEqual([]);
  });

  it("never runs on a verify step, and check reports it", async () => {
    const evolution = {
      candidates: [candidate({ model: "sonnet" })],
      proposals: [proposal("verify", running)],
    };
    expect(await canariesOf(evolution)).toEqual([]);
    expect(await check(evolution)).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/proposals/verify.md",
        file: ".oxolotl/evolution/proposals/verify.md",
        rule: "canary-on-verify-step",
        step: "verify",
      },
    ]);
  });

  it("is reported on a proposal without a candidate", async () => {
    expect(await check({ proposals: [proposal("rules", running)] })).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/proposals/rules.md",
        file: ".oxolotl/evolution/proposals/rules.md",
        rule: "canary-without-candidate",
        proposal: "rules",
        candidateFile: ".oxolotl/evolution/steps/rules.md",
      },
    ]);
  });

  it.each<[Record<string, string>, { key: string; value: string | null }]>([
    [
      { ...running, canary: "soon" },
      { key: "canary", value: "soon" },
    ],
    [
      { ...running, share: "" },
      { key: "share", value: "" },
    ],
    [
      { ...running, share: "1" },
      { key: "share", value: "1" },
    ],
    [
      { ...running, share: "a third" },
      { key: "share", value: "a third" },
    ],
    [
      { ...running, items: "0" },
      { key: "items", value: "0" },
    ],
    [
      { ...running, bound: "" },
      { key: "bound", value: "" },
    ],
  ])("reports %o, and no run takes it", async (frontmatter, invalid) => {
    const evolution = {
      candidates: [buildCandidate],
      proposals: [proposal("build", frontmatter)],
    };
    expect(
      await evolutionOf({ steps: [live, build], evolution }).evolution.check(),
    ).toEqual([
      expect.objectContaining({ rule: "invalid-canary", ...invalid }),
    ]);
    await expect(canariesOf(evolution)).rejects.toThrow(EvolutionError);
  });

  it("gives the candidate to the same items on every call", () => {
    const canary = {
      step: "build",
      change: { model: "sonnet" },
      share: 2,
      since: "2026-12-07",
    };
    expect(
      ["010-ready", "todos/later", "debt/shortcut", "030-unmet"].map((item) =>
        runsCandidate(canary, item),
      ),
    ).toEqual([true, false, false, true]);
  });

  it("waits for its measures, not an answer: the user starts the coach, and a merge starts it with on-demand", async () => {
    const project = (setting: string): Project => ({
      setting,
      steps: [live, build],
      evolution: {
        candidates: [buildCandidate],
        proposals: [proposal("build", running)],
      },
    });
    expect(
      await evolutionOf(project("on-demand")).evolution.startCoach(),
    ).toEqual({
      terminal: "term_coach",
    });
    expect(
      await evolutionOf(project("on-demand")).evolution.afterMerge(),
    ).toEqual({
      outcome: "started",
      terminal: "term_coach",
    });
    expect(await evolutionOf(project("off")).evolution.afterMerge()).toEqual({
      outcome: "not-due",
      trigger: "off",
    });
  });

  it("lets another proposal still wait for its answer", async () => {
    const { evolution, launches } = evolutionOf({
      setting: "after-run",
      steps: [live, build],
      evolution: {
        candidates: [buildCandidate],
        proposals: [proposal("build", running), proposal("rules")],
      },
    });
    expect(await evolution.afterMerge()).toEqual({
      outcome: "answer-pending",
      file: ".oxolotl/evolution/proposals/rules.md",
    });
    expect(launches).toEqual([]);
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

describe("the setting autonomy", () => {
  it.each([[undefined], [2], [3]])("accepts %j", async (autonomy) => {
    expect(await evolutionOf({ autonomy }).evolution.check()).toEqual([]);
  });

  it.each([[1], [4], ["3"], [2.5], [null]])(
    "reports %j as unknown-autonomy",
    async (autonomy) => {
      expect(await evolutionOf({ autonomy }).evolution.check()).toEqual([
        {
          severity: "error",
          id: ".oxolotl/oxolotl.json",
          file: ".oxolotl/oxolotl.json",
          rule: "unknown-autonomy",
          value: JSON.stringify(autonomy),
        },
      ]);
    },
  );
});

describe("the rounds of a level-3 series", () => {
  const roundsFile = ".oxolotl/evolution/rounds.md";
  const target = "target: gates green at the first verify 80 % or more";
  const round = (n: number) =>
    `2026-12-0${(n % 9) + 1} build promoted canary: round ${n}, gates green 70 % against 60 %`;
  const roundsCheck = (lines: string[]) =>
    evolutionOf({
      evolution: { rounds: { file: roundsFile, lines } },
    }).evolution.check();
  const where = { severity: "error", id: roundsFile, file: roundsFile };

  it.each<[string, string[]]>([
    ["no file", []],
    ["a target alone", [target, ""]],
    [
      "ten rounds",
      [target, ...Array.from({ length: 10 }, (_, n) => round(n + 1)), ""],
    ],
  ])("accepts %s", async (_, lines) => {
    expect(await roundsCheck(lines)).toEqual([]);
  });

  it("reports an eleventh round", async () => {
    expect(
      await roundsCheck([
        target,
        ...Array.from({ length: 11 }, (_, n) => round(n + 1)),
      ]),
    ).toEqual([{ ...where, rule: "too-many-rounds", rounds: 11, limit: 10 }]);
  });

  it("reports rounds without a target and a line that is no round", async () => {
    expect(await roundsCheck([round(1), "build got better"])).toEqual([
      { ...where, rule: "rounds-without-target" },
      {
        ...where,
        rule: "invalid-round-line",
        line: 2,
        text: "build got better",
      },
    ]);
  });
});

describe("a coach session the user starts", () => {
  it("passes the window selection to the coach session", async () => {
    const { evolution, launches } = evolutionOf({ setting: "on-demand" });
    await evolution.startCoach({
      agent: "codex",
      model: "custom",
      effort: "high",
    });
    expect(launches).toMatchObject([
      { agent: "codex", model: "custom", effort: "high" },
    ]);
  });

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
          prompt: `${brief}\n\nThe autonomy level of this project is 2.\n`,
        },
      ]);
    },
  );

  it.each([
    [undefined, 2],
    [2, 2],
    [3, 3],
  ])("with autonomy %j tells the coach level %i", async (autonomy, level) => {
    const { evolution, launches } = evolutionOf({
      setting: "on-demand",
      autonomy,
    });
    await evolution.startCoach();
    expect(launches.map(({ prompt }) => prompt)).toEqual([
      `${brief}\n\nThe autonomy level of this project is ${level}.\n`,
    ]);
  });

  it.each<[string, Project, RegExp]>([
    ["evolution is missing", {}, /evolution is off/],
    ["evolution is off", { setting: "off" }, /evolution is off/],
    ["evolution is invalid", { setting: "often" }, /evolution is "often"/],
    [
      "autonomy is invalid",
      { setting: "on-demand", autonomy: "3" },
      /autonomy is "3"\. Write 2 .* or 3/,
    ],
    [
      "a candidate waits",
      {
        setting: "on-demand",
        evolution: {
          candidates: [candidate({ model: "sonnet" })],
          proposals: [proposal("verify")],
        },
      },
      /\.oxolotl\/evolution\/steps\/verify\.md waits for your answer/,
    ],
    [
      "a proposal without candidate waits",
      {
        setting: "on-demand",
        evolution: { proposals: [proposal("rules")] },
      },
      /\.oxolotl\/evolution\/proposals\/rules\.md waits for your answer/,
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
  it.each([
    [null, "# Coach\n\nYou improve"],
    [brief, brief],
  ] as const)(
    "starts one session with after-run and project brief %j",
    async (coachBrief, expected) => {
      const { evolution, launches } = evolutionOf({
        setting: "after-run",
        evolution: { coachBrief },
      });
      expect(await evolution.afterMerge()).toEqual({
        outcome: "started",
        terminal: "term_coach",
      });
      expect(launches).toHaveLength(1);
      expect(launches[0]?.prompt).toContain(expected);
    },
  );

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
        proposals: [proposal("verify")],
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
      "autonomy is invalid",
      { setting: "after-run", autonomy: 4 },
      /autonomy is 4/,
    ],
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
