import { describe, expect, it, vi } from "vitest";
import { handleCompanionRequests } from "../../src/host/ui-facade/companion.ts";
import { UnknownAgentError } from "../../src/logic/agent-catalog.contract/index.ts";
import {
  RunnerError,
  unavailableSession,
} from "../../src/logic/runner.contract/index.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import { recording } from "../logic/run-project.ts";

const project = "/project";

function worker(
  launchCompanion: () => Promise<{ handle: string; beside: boolean }>,
  settings: Record<string, unknown> = {},
) {
  const host = fakeOrcaHost({ settings });
  const runner = {
    ...recording(project).runner,
    launchCompanion: vi.fn(launchCompanion),
  };
  handleCompanionRequests(
    {
      ...host.views,
      userSettings: {
        update: async () => {
          throw new Error("unexpected settings write");
        },
        get: async (key) => settings[key],
      },
    },
    {
      runnerOf: () => runner,
      companionPrompt: async (session) => `Watch ${session}`,
    },
  );
  return { host, runner };
}

describe("companion.launch", () => {
  it("uses the companion overrides in place of session defaults", async () => {
    const { host, runner } = worker(
      async () => ({ handle: "t9", beside: true }),
      {
        agent: "claude",
        companionAgent: "codex",
        companionModel: " custom ",
        companionEffort: "high",
      },
    );
    await host.request("companion.launch", { project, session: "t1" });
    expect(runner.launchCompanion).toHaveBeenCalledWith({
      workspace: project,
      session: "t1",
      agent: "codex",
      model: "custom",
      effort: "high",
      prompt: "Watch t1",
    });
  });

  it.each([
    [
      { companionAgent: "other" },
      {
        fault: "unknown-agent",
        setting: "companionAgent",
        value: "other",
        known: ["claude", "codex", "agy"],
      },
    ],
    [
      { companionAgent: null },
      { fault: "not-text", setting: "companionAgent" },
    ],
    [{ companionModel: 12 }, { fault: "not-text", setting: "companionModel" }],
    [
      { companionAgent: "codex", companionEffort: false },
      { fault: "not-text", setting: "companionEffort" },
    ],
  ])("refuses %j before launch", async (settings, fault) => {
    const { host, runner } = worker(
      async () => ({ handle: "t9", beside: true }),
      settings,
    );
    expect(
      await host.request("companion.launch", { project, session: "t1" }),
    ).toEqual({ kind: "setting", fault });
    expect(runner.launchCompanion).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    "starts the companion on the session's agent and answers beside: %s",
    async (beside) => {
      const { host, runner } = worker(async () => ({ handle: "t9", beside }), {
        agent: "claude",
        companionAgent: " ",
        companionModel: "ignored",
        companionEffort: "high",
      });

      expect(
        await host.request("companion.launch", { project, session: "t1" }),
      ).toEqual({ kind: "launched", beside });
      expect(runner.launchCompanion).toHaveBeenCalledWith({
        session: "t1",
        workspace: project,
        agent: null,
        model: null,
        effort: null,
        prompt: "Watch t1",
      });
    },
  );

  it.each([
    [unavailableSession("t1"), { kind: "session-ended" }],
    [
      new RunnerError("refused", "The runner refused."),
      { kind: "error", cause: "The runner refused." },
    ],
    [
      new UnknownAgentError("other"),
      { kind: "error", cause: new UnknownAgentError("other").message },
    ],
  ])("answers why it did not start: %s", async (error, answer) => {
    const { host } = worker(() => Promise.reject(error));

    expect(
      await host.request("companion.launch", { project, session: "t1" }),
    ).toEqual(answer);
  });

  it("refuses a request that names no session", async () => {
    const { host } = worker(async () => ({ handle: "t9", beside: true }));

    await expect(host.request("companion.launch", { project })).rejects.toThrow(
      "Send the terminal of a running session.",
    );
  });
});
