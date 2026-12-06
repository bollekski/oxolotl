import { describe, expect, it } from "vitest";
import type {
  EvolutionSettings,
  StepSettings,
} from "../../src/data/project-settings.contract/index.ts";
import { createEvolution } from "../../src/logic/evolution/index.ts";

// The candidate gate of docs/evolution.md, "Candidate and history", over settings as the files
// state them.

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

function check(evolution: Partial<EvolutionSettings>) {
  return createEvolution({
    settings: {
      steps: async () => [live],
      evolution: async () => ({
        candidates: [],
        proposal: true,
        history: { file: ".oxolotl/evolution/history.md", lines: [] },
        ...evolution,
      }),
    },
  }).check();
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

  it("reports more than one candidate once, naming every file", async () => {
    const findings = await check({
      candidates: [
        candidate({ model: "sonnet" }),
        candidate({ id: "build", file: ".oxolotl/evolution/steps/build.md" }),
      ],
    });
    expect(findings[0]).toEqual({
      severity: "error",
      id: ".oxolotl/evolution/steps/",
      file: ".oxolotl/evolution/steps/",
      rule: "extra-candidate",
      candidates: [
        ".oxolotl/evolution/steps/verify.md",
        ".oxolotl/evolution/steps/build.md",
      ],
    });
  });

  it("reports a candidate for a step without a live file", async () => {
    expect(await check({ candidates: [candidate({ id: "review" })] })).toEqual([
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

  it("reports a candidate without a proposal, and no proposal without a candidate", async () => {
    expect(
      await check({
        candidates: [candidate({ model: "sonnet" })],
        proposal: false,
      }),
    ).toEqual([
      {
        severity: "error",
        id: ".oxolotl/evolution/proposal.md",
        file: ".oxolotl/evolution/proposal.md",
        rule: "candidate-without-proposal",
      },
    ]);
    expect(await check({ proposal: false })).toEqual([]);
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
