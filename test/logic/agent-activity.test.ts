import { appendFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AgentActivityError,
  type ToolCall,
} from "../../src/logic/agent-activity.contract/index.ts";
import { createJsonlAgentActivity } from "../../src/logic/agent-activity.jsonl/index.ts";

// The agent activity in files of one folder: hooks report from their own processes, a host
// follows the folder.

let folder: string;
const stops: (() => void)[] = [];

beforeEach(async () => {
  folder = join(await mkdtemp(join(tmpdir(), "oxolotl-activity-")), "activity");
});

afterEach(async () => {
  for (const stop of stops.splice(0)) stop();
  await rm(join(folder, ".."), { recursive: true, force: true });
});

async function following() {
  const heard: ToolCall[] = [];
  const failures: AgentActivityError[] = [];
  const activity = createJsonlAgentActivity({ folder });
  stops.push(
    await activity.follow({
      heard: (call) => heard.push(call),
      failed: (error) => failures.push(error),
    }),
  );
  return { activity, heard, failures };
}

describe("agent activity in files", () => {
  it("hears each call reported after the follow began, in order, and none from before", async () => {
    const before = createJsonlAgentActivity({ folder });
    await before.report({ terminal: "t/1", input: "earlier" });
    const { activity, heard } = await following();

    await activity.report({ terminal: "t/1", input: { command: "a" } });
    await activity.report({ terminal: "t/1", input: { command: "b" } });
    await activity.report({ terminal: "t2", input: "c" });

    await vi.waitFor(() =>
      expect(heard).toEqual([
        { terminal: "t/1", input: { command: "a" } },
        { terminal: "t/1", input: { command: "b" } },
        { terminal: "t2", input: "c" },
      ]),
    );
  });

  it("hears the next call even when both reports exceed the old rotation size", async () => {
    const { activity, heard } = await following();
    await activity.report({ terminal: "t1", input: "x".repeat(70_000) });
    await vi.waitFor(() => expect(heard).toHaveLength(1));

    const after = "y".repeat(70_000);
    await activity.report({ terminal: "t1", input: after });

    await vi.waitFor(() =>
      expect(heard.at(-1)).toEqual({ terminal: "t1", input: after }),
    );
    expect(heard).toHaveLength(2);
  });

  it("reports a line it cannot read and goes on with the next", async () => {
    const { activity, heard, failures } = await following();
    await writeFile(join(folder, "t1.jsonl"), "");
    await appendFile(join(folder, "t1.jsonl"), "not json\n");

    await activity.report({ terminal: "t1", input: "next" });

    await vi.waitFor(() =>
      expect(heard).toEqual([{ terminal: "t1", input: "next" }]),
    );
    expect(failures).toEqual([
      expect.objectContaining({
        message: expect.stringContaining(
          "t1.jsonl holds a line that is no JSON",
        ),
      }),
    ]);
  });

  it("refuses to report into a folder it cannot create, naming the folder", async () => {
    const file = join(folder, "..", "a-file");
    await writeFile(file, "");
    const activity = createJsonlAgentActivity({
      folder: join(file, "activity"),
    });

    await expect(
      activity.report({ terminal: "t1", input: "x" }),
    ).rejects.toThrow(AgentActivityError);
    await expect(
      activity.report({ terminal: "t1", input: "x" }),
    ).rejects.toThrow(/Cannot record a tool call in .*a-file/);
  });
});
