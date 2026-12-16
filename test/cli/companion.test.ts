import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

async function companion(args: string[], environment: NodeJS.ProcessEnv = {}) {
  const project = await gitProject();
  const log = join(project, "runner.log");
  const state = join(project, "hc.json");
  try {
    await writeFile(
      state,
      JSON.stringify({
        next: 9,
        terminals: {
          t1: { labels: { "herdr.space": "space" } },
          t2: { state: "live", status: { app: "claude-code", state: "done" } },
          t3: { state: "finished" },
        },
      }),
    );
    const result = spawnSync(process.execPath, [cli, "companion", ...args], {
      cwd: project,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: [
          ...["fake-orca", "fake-hc", "fake-herdr-app"].map((name) =>
            join(import.meta.dirname, "..", name),
          ),
          process.env.PATH,
        ].join(delimiter),
        HC_TERMINAL_ID: "",
        ORCA_TERMINAL_HANDLE: "term_operator",
        FAKE_ORCA_LOG: log,
        FAKE_HC_LOG: log,
        FAKE_HC_STATE: state,
        FAKE_HERDR_LOG: log,
        ...environment,
      },
    });
    const calls = (await readFile(log, "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line).args as string[]);
    return { ...result, calls };
  } finally {
    await removeProject(project);
  }
}

it.each([
  { session: "term_operator", args: [], command: "codex" },
  {
    session: "term_other",
    args: ["--session", "term_other", "--agent", "claude"],
    command: "claude",
  },
])(
  "splits beside $session with the watched or requested agent",
  async ({ session, args, command }) => {
    const result = await companion([...args, "--json"]);
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      terminal: "term_split",
      beside: true,
    });
    expect(result.calls).toEqual([
      ["terminal", "show", "--terminal", session, "--json"],
      [
        "terminal",
        "split",
        "--terminal",
        session,
        "--direction",
        "horizontal",
        "--command",
        expect.stringContaining(`${command} 'Read `),
        "--json",
      ],
    ]);
    expect(result.calls[1]?.[7]).toContain(
      `--session "${session}" --findings ".companion/findings.md"`,
    );
  },
);

it.each([
  {
    session: "term_missing",
    env: { FAKE_ORCA_FAIL: "terminal show=terminal_handle_stale" },
  },
  { session: "term_closed", env: { FAKE_ORCA_CLOSED: "term_closed" } },
  { session: "term_shell", env: { FAKE_ORCA_IDENTITY: "" } },
  { session: "t3", env: { HC_TERMINAL_ID: "t1" } },
  { session: "t4", env: { HC_TERMINAL_ID: "t1" } },
])("refuses $session before starting an agent", async ({ session, env }) => {
  const result = await companion(["--session", session], env);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(
    `Session ${session} has no running agent. Choose a running agent session`,
  );
  expect(result.calls).toHaveLength(1);
});

it("targets the named pane even when its last turn is done", async () => {
  const result = await companion(["--session", "t2", "--json"], {
    HC_TERMINAL_ID: "t1",
    FAKE_HERDR_APP_SPACES: JSON.stringify([
      {
        tabs: [
          {
            terminals: [
              { terminal: "t1", pane: "p1" },
              { terminal: "t2", pane: "p2" },
            ],
          },
        ],
      },
    ]),
  });
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    schemaVersion: 1,
    terminal: "t8",
    beside: true,
  });
  expect(result.calls[2]?.slice(0, 7)).toEqual([
    "do",
    "pane.split",
    "--direction",
    "right",
    "--pane",
    "p2",
    "--argv",
  ]);
  expect(JSON.parse(result.calls[2]?.[7] as string).slice(-2)).toEqual([
    "claude",
    expect.stringContaining('--session "t2"'),
  ]);
});

it("reports a separate tab in text when the session has no pane", async () => {
  const result = await companion(["--session", "t2"], { HC_TERMINAL_ID: "t1" });
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain(
    "t9 in a separate tab, not beside session t2",
  );
  expect(result.calls.at(-1)).toContain("herdr.space=space");
});

it("reports a separate tab in JSON when split is unsupported", async () => {
  const result = await companion(["--json"], {
    FAKE_ORCA_FAIL: "terminal split=unknown_command",
  });
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    schemaVersion: 1,
    terminal: "term_2",
    beside: false,
  });
  expect(result.calls.at(-1)).toContain("codex");
});

it("does not launch twice after a split timeout", async () => {
  const result = await companion([], {
    FAKE_ORCA_FAIL: "terminal split=timeout",
  });
  expect(result.status).toBe(1);
  expect(result.calls).toHaveLength(2);
});
