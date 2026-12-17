import { describe, expect, it, vi } from "vitest";
import { handleProjectSettings } from "../../src/host/ui-facade/project-settings.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import { recording } from "../logic/run-project.ts";

const project = "/project";

function worker(settings: Record<string, string>, cli = "bundled-oxo") {
  const { runner, agents } = recording(project);
  const invocation = vi.spyOn(agents, "skillInvocation");
  const host = fakeOrcaHost({
    settings,
    workspaces: [
      { id: "ws-1", path: project, name: "project", branch: "main" },
    ],
  });
  handleProjectSettings(host.views, {
    runSettings: { worktree: async () => true, saveWorktree: vi.fn() },
    runnerOf: () => runner,
    agents,
    read: async () => ({
      initialized: true,
      worktree: true,
      backend: "local",
      size: null,
      risk: null,
      gates: [],
      skills: { "stage-2": "personal-sizing", "stage-1": "stage-brief" },
      stages: [
        {
          number: 1,
          reached: true,
          effectiveSkill: { name: "stage-brief", source: "map" },
        },
        {
          number: 2,
          reached: false,
          effectiveSkill: { name: "personal-sizing", source: "map" },
        },
        {
          number: 3,
          reached: false,
          effectiveSkill: { name: "oxo-stage", source: "bundled", stage: 3 },
        },
      ],
    }),
    unreadable: (error): error is Error => error instanceof Error,
    skills: { prepare: async () => ({ kind: "ready" }) },
    cli: () => cli,
  });
  return { host, runner, invocation };
}

describe("agent preferences", () => {
  it.each([{ coachAgent: "missing" }, { operatorEffort: "high" }])(
    "reports invalid launch values %j before writing",
    async (changes) => {
      const settings = {};
      const { host } = worker(settings);
      expect(
        await host.request("agents.save", { project, changes }),
      ).toMatchObject({ kind: "setting" });
      expect(settings).toEqual({});
    },
  );
  it("uses a saved change on the next launch and reads external edits", async () => {
    const settings = { operatorAgent: "claude" };
    const { host, runner } = worker(settings);
    await host.request("agents.save", {
      project,
      changes: { operatorAgent: "codex", operatorModel: "fast" },
    });
    await host.request("operator.launch", { project, target: "operator" });
    expect(runner.sessions[0]).toMatchObject({ agent: "codex", model: "fast" });
    settings.operatorAgent = "claude";
    expect(await host.request("agents.settings", { project })).toMatchObject({
      values: { operatorAgent: "claude", operatorModel: "fast" },
    });
  });
  it.each([{ companionModel: "ignored" }, { promptIdea: "override" }])(
    "rejects invalid changes %j before writing",
    async (changes) => {
      const settings = {};
      const { host } = worker(settings);
      await expect(
        host.request("agents.save", { project, changes }),
      ).rejects.toThrow();
      expect(settings).toEqual({});
    },
  );
});

describe("operator.launch", () => {
  it.each([
    {
      target: "new-pipeline",
      skill: "oxo-operator",
      line: "/oxo-operator Create a new pipeline with me.",
    },
    { target: "setup", skill: "oxo-setup", line: "/oxo-setup" },
    {
      target: "direct-change",
      skill: "oxo-operator",
      line: "/oxo-operator Carry out a direct change to the project; ask me what to change.",
    },
    { target: "operator", skill: "oxo-operator", line: "/oxo-operator" },
    { target: 2, skill: "personal-sizing", line: "/personal-sizing" },
    { target: 3, skill: "oxo-stage", line: "/oxo-stage 3" },
  ])(
    "starts the operator for $target with its plugin settings and skill",
    async ({ target, skill, line }) => {
      const { host, runner, invocation } = worker({
        agent: "claude",
        operatorAgent: "codex",
        operatorModel: "operator-model",
        operatorEffort: "high",
      });

      expect(
        await host.request("operator.launch", { project, target }),
      ).toEqual({
        kind: "launched",
        terminal: "term_session_1",
      });
      expect(invocation).toHaveBeenCalledWith("codex", skill);
      expect(runner.sessions).toEqual([
        {
          workspace: project,
          agent: "codex",
          model: "operator-model",
          effort: "high",
          prompt: `${line} When the skill calls oxo, use bundled-oxo with the same arguments.`,
        },
      ]);
    },
  );

  it("uses the agent and its defaults of a single session for empty operator settings", async () => {
    const { host, runner } = worker({
      agent: "claude",
      claudeModel: "sonnet",
      claudeEffort: "medium",
    });

    await host.request("operator.launch", { project, target: "setup" });

    expect(runner.sessions).toEqual([
      {
        workspace: project,
        agent: "claude",
        model: "sonnet",
        effort: "medium",
        prompt: expect.stringMatching(/^\/oxo-setup /),
      },
    ]);
  });

  it("uses the selected operator agent defaults for an empty effort", async () => {
    const { host, runner } = worker({
      agent: "claude",
      operatorAgent: "codex",
      operatorModel: "operator-model",
      codexEffort: "high",
    });

    await host.request("operator.launch", { project, target: "setup" });

    expect(runner.sessions).toEqual([
      {
        workspace: project,
        agent: "codex",
        model: "operator-model",
        effort: "high",
        prompt: expect.stringMatching(/^\/oxo-setup /),
      },
    ]);
  });

  it.each([
    { case: "a line break", cli: "bundled\noxo" },
    { case: "more than 800 characters", cli: "x".repeat(800) },
  ])(
    "leaves the command to the user when it contains $case",
    async ({ cli }) => {
      const { host, runner } = worker({ agent: "claude" }, cli);

      expect(
        await host.request("operator.launch", { project, target: "setup" }),
      ).toEqual({
        kind: "type-yourself",
        command: `/oxo-setup When the skill calls oxo, use ${cli} with the same arguments.`,
      });
      expect(runner.sessions).toEqual([]);
    },
  );

  it("refuses a stage that is already reached", async () => {
    const { host, runner } = worker({ agent: "claude" });

    expect(
      await host.request("operator.launch", { project, target: 1 }),
    ).toMatchObject({ kind: "stage-unavailable" });
    expect(runner.sessions).toEqual([]);
  });
});
