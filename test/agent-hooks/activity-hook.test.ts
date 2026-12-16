import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activityFolder } from "../../src/host/ui-state.json/index.ts";
import type { ToolCall } from "../../src/logic/agent-activity.contract/index.ts";
import { createSocketAgentActivity } from "../../src/logic/agent-activity.socket/index.ts";
import {
  activityHook,
  agentEnv,
  runActivityHook,
} from "../run-activity-hook.ts";
import { homeEnv } from "../user-home.ts";

// Runs the built activity hook (test/build-cli.ts) as claude and codex do after a tool call: the
// call as JSON on stdin, the runner's terminal in the environment.

let home: string;

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "oxolotl-activity-hook-"));
});

afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});

const runHook = (input: string, env: Record<string, string>) =>
  runActivityHook(input, home, env);

const toolCall = JSON.stringify({
  hook_event_name: "PostToolUse",
  tool_name: "Bash",
  tool_input: { command: "oxo show 010-ready" },
});
const folder = () =>
  activityFolder({ platform: process.platform, home, env: homeEnv(home) });

describe("activity hook", () => {
  it.each([
    ["ORCA_TERMINAL_HANDLE", "term_1", { ORCA_TERMINAL_HANDLE: "term_1" }],
    [
      "HC_TERMINAL_ID",
      "t8",
      { HC_TERMINAL_ID: "t8", ORCA_TERMINAL_HANDLE: "term_1" },
    ],
  ])(
    "reports the tool input for the terminal %s names",
    async (_variable, terminal, env) => {
      const heard: ToolCall[] = [];
      const stop = await createSocketAgentActivity({
        folder: folder(),
      }).follow({
        heard: (call) => heard.push(call),
        failed: (error) => {
          throw error;
        },
      });

      const result = await runHook(toolCall, env as Record<string, string>);

      expect(result).toEqual({ exitCode: 0, stdout: "", stderr: "" });
      await vi.waitFor(() =>
        expect(heard).toEqual([
          { terminal, input: { command: "oxo show 010-ready" } },
        ]),
      );
      stop();
    },
  );

  it.each([
    [
      "input it cannot read",
      "not json",
      { ORCA_TERMINAL_HANDLE: "term_1" },
      /JSON/,
    ],
    [
      "input without tool_input",
      "{}",
      { ORCA_TERMINAL_HANDLE: "term_1" },
      /no tool_input/,
    ],
    [
      "no runner's terminal",
      toolCall,
      {},
      /none of HC_TERMINAL_ID, ORCA_TERMINAL_HANDLE is set/,
    ],
  ])(
    "leaves the agent's turn alone on %s: exit 0, nothing on stdout, the reason on stderr",
    async (_case, input, env, reason) => {
      const result = await runHook(input, env as Record<string, string>);

      expect(result).toMatchObject({ exitCode: 0, stdout: "" });
      expect(result.stderr).toMatch(
        /^activity hook: the tool call is not reported, the agent's turn goes on: /,
      );
      expect(result.stderr).toMatch(reason);
    },
  );

  it("ends while a follower reads nothing, so the agent's turn goes on", async () => {
    const stop = await createSocketAgentActivity({ folder: folder() }).follow({
      heard: () => {},
      failed: () => {},
    });

    // Blocks this process, and with it the follower, until the hook ends.
    const result = spawnSync(process.execPath, [activityHook], {
      input: toolCall,
      env: agentEnv(home, { ORCA_TERMINAL_HANDLE: "term_1" }),
      timeout: 15_000,
    });
    stop();

    expect(result.status).toBe(0);
  });

  it.runIf(process.platform === "linux")(
    "leaves the agent's turn alone when it cannot look for followers: exit 0, the folder on stderr",
    async () => {
      await writeFile(
        join(home, ".local"),
        "a file where the state folder belongs",
      );

      const result = await runHook(toolCall, {
        ORCA_TERMINAL_HANDLE: "term_1",
      });

      expect(result).toMatchObject({ exitCode: 0, stdout: "" });
      expect(result.stderr).toMatch(
        /^activity hook: the tool call is not reported, the agent's turn goes on: Cannot report a tool call in .*\.local/,
      );
    },
  );
});
