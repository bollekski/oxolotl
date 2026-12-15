import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { agentSessions } from "../../src/logic/agent-catalog.builtin/session-files.ts";

vi.mock("node:path", () => import("../windows-path.ts"));

// Git names a checkout C:/work/shop on Windows, an agent records its folder as C:\work\shop.
const search = { checkout: "C:/work/shop", since: 0, mentions: [] };
const cwd = "C:\\work\\shop";

let home: string;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "sessions-windows-"));
  vi.stubEnv("CLAUDE_CONFIG_DIR", home);
  vi.stubEnv("CODEX_HOME", home);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(home, { recursive: true, force: true });
});

it.each([
  {
    agent: "claude",
    folder: "projects/C--work-shop",
    entries: [{ type: "user", cwd, message: { role: "user", content: "Hi" } }],
  },
  {
    agent: "codex",
    folder: "sessions/1970/01/01",
    entries: [
      { type: "session_meta", payload: { cwd } },
      {
        type: "response_item",
        payload: {
          role: "user",
          content: [{ type: "input_text", text: "Hi" }],
        },
      },
    ],
  },
] as const)(
  "finds the prompts of $agent in a checkout on Windows",
  async ({ agent, folder, entries }) => {
    await mkdir(join(home, folder), { recursive: true });
    await writeFile(
      join(home, folder, "session.jsonl"),
      entries.map((entry) => `${JSON.stringify(entry)}\n`).join(""),
    );

    const prompts = [];
    for await (const session of agentSessions(agent).find(search))
      prompts.push(...session.prompts);
    expect(prompts).toHaveLength(1);
  },
);
