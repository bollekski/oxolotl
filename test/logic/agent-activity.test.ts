import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { connect, createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AgentActivityError,
  type ToolCall,
} from "../../src/logic/agent-activity.contract/index.ts";
import { createSocketAgentActivity } from "../../src/logic/agent-activity.socket/index.ts";

// The agent activity over sockets in one folder: hooks report from their own processes, every
// host that follows listens there.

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
  const activity = createSocketAgentActivity({ folder });
  const stop = await activity.follow({
    heard: (call) => heard.push(call),
    failed: (error) => failures.push(error),
  });
  stops.push(stop);
  return { activity, heard, failures, stop };
}

describe("agent activity over sockets", () => {
  it("hears each call reported after the follow began, in order, and none from before", async () => {
    const before = createSocketAgentActivity({ folder });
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

  it("hands a call larger than a socket's buffer to every follower", async () => {
    const first = await following();
    const second = await following();
    const call = { terminal: "t1", input: "ü".repeat(1_000_000) };

    await first.activity.report(call);

    await vi.waitFor(() => {
      expect(first.heard).toEqual([call]);
      expect(second.heard).toEqual([call]);
    });
  });

  it("leaves nothing of a call in the folder, and deletes the recordings of earlier versions", async () => {
    await mkdir(folder);
    await writeFile(join(folder, "t1.jsonl"), "a recorded call\n");
    const { activity, heard, stop } = await following();
    await activity.report({ terminal: "t1", input: "secret" });
    await vi.waitFor(() => expect(heard).toHaveLength(1));

    expect(await readdir(folder)).toEqual([
      expect.stringMatching(/^[0-9a-f]{8}\.sock$/),
    ]);
    stop();
    expect(await readdir(folder)).toEqual([]);
  });

  it("removes a follower that ended without removing its socket, and reaches the others", async () => {
    const { activity, heard } = await following();
    await writeFile(join(folder, "ended.sock"), "");

    await activity.report({ terminal: "t1", input: "next" });

    await vi.waitFor(() => expect(heard).toHaveLength(1));
    expect(await readdir(folder)).not.toContain("ended.sock");
  });

  it.skipIf(process.platform === "win32")(
    "reports a message it cannot read and goes on with the next",
    async () => {
      const { activity, heard, failures } = await following();
      const [socket] = await readdir(folder);
      connect(join(folder, String(socket))).end("not json");
      await vi.waitFor(() =>
        expect(failures).toEqual([
          expect.objectContaining({
            message: expect.stringContaining("is no JSON"),
          }),
        ]),
      );

      await activity.report({ terminal: "t1", input: "next" });

      await vi.waitFor(() =>
        expect(heard).toEqual([{ terminal: "t1", input: "next" }]),
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "gives up on a follower that takes nothing, so the agent's turn goes on",
    async () => {
      await mkdir(folder);
      // Accepts the connection and never reads from it.
      const stuck = createServer({ pauseOnConnect: true });
      await new Promise<void>((resolve) =>
        stuck.listen(join(folder, "stuck.sock"), resolve),
      );
      stops.push(() => stuck.close());

      await expect(
        createSocketAgentActivity({ folder }).report({
          terminal: "t1",
          input: "x".repeat(5_000_000),
        }),
      ).rejects.toThrow(/took nothing for 1000 ms/);
    },
  );

  it("refuses to follow in a folder it cannot create, naming the folder", async () => {
    const file = join(folder, "..", "a-file");
    await writeFile(file, "");
    const activity = createSocketAgentActivity({
      folder: join(file, "activity"),
    });
    const follow = activity.follow({ heard: () => {}, failed: () => {} });

    await expect(follow).rejects.toThrow(AgentActivityError);
    await expect(follow).rejects.toThrow(
      /Cannot follow the agent activity in .*a-file/,
    );
  });
});
