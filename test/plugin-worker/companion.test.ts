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
) {
  const host = fakeOrcaHost();
  const runner = {
    ...recording(project).runner,
    launchCompanion: vi.fn(launchCompanion),
  };
  handleCompanionRequests(host.views, {
    runnerOf: () => runner,
    companionPrompt: async (session) => `Watch ${session}`,
  });
  return { host, runner };
}

describe("companion.launch", () => {
  it.each([true, false])(
    "starts the companion on the session's agent and answers beside: %s",
    async (beside) => {
      const { host, runner } = worker(async () => ({ handle: "t9", beside }));

      expect(
        await host.request("companion.launch", { project, session: "t1" }),
      ).toEqual({ kind: "launched", beside });
      expect(runner.launchCompanion).toHaveBeenCalledWith({
        session: "t1",
        workspace: project,
        agent: null,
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
