import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createJsonRunStore } from "../../src/data/run-store.json/index.ts";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";
import { createOrcaRunner } from "../../src/logic/runner.orca/index.ts";
import { createTaskGraph } from "../../src/logic/task-graph/index.ts";
import { restoreEnv } from "../restore-env.ts";
import { FakeAgentSessions } from "./fake-agent-sessions.ts";
import { herdrRunnerOver } from "./herdr-runner.ts";
import { type RunnerSubject, runnerContract } from "./runner-contract.ts";

// Runs the contract suite of the run facade against every runner adapter in src/logic/runner.* and
// against the shared task graph. A new adapter registers its subject here, with fakes of what it
// calls.

const folders: string[] = [];
const saved = { ...process.env };

afterEach(async () => {
  restoreEnv(saved);
  for (const folder of folders.splice(0))
    await rm(folder, { recursive: true, force: true });
});

async function folder(): Promise<string> {
  const made = await mkdtemp(join(tmpdir(), "oxolotl-contract-"));
  folders.push(made);
  return made;
}

/** Each runner adapter, keyed by its folder under src/logic, and the task graph. */
const subjects: Record<string, () => Promise<RunnerSubject>> = {
  "runner.orca": async () => {
    const dir = await folder();
    process.env.FAKE_ORCA_LOG = join(dir, "calls.jsonl");
    process.env.FAKE_ORCA_STATE = join(dir, "state.json");
    process.env.ORCA_TERMINAL_HANDLE = "term_coordinator";
    return {
      runner: createOrcaRunner({
        cli: join(import.meta.dirname, "../fake-orca/orca"),
        repoDir: "/repo",
        agents: createBuiltinAgentCatalog(),
      }),
      coordinator: "term_coordinator",
      inSession: async (session, act) => {
        const before = process.env.ORCA_TERMINAL_HANDLE;
        process.env.ORCA_TERMINAL_HANDLE = session;
        try {
          return await act();
        } finally {
          process.env.ORCA_TERMINAL_HANDLE = before;
        }
      },
    };
  },
  "runner.herdr": async () => {
    const dir = await folder();
    process.env.FAKE_HC_LOG = join(dir, "calls.jsonl");
    process.env.FAKE_HC_STATE = join(dir, "state.json");
    process.env.HC_TERMINAL_ID = "t_coordinator";
    return {
      runner: herdrRunnerOver(dir),
      coordinator: "t_coordinator",
      inSession: async (session, act) => {
        const before = process.env.HC_TERMINAL_ID;
        process.env.HC_TERMINAL_ID = session;
        try {
          return await act();
        } finally {
          process.env.HC_TERMINAL_ID = before;
        }
      },
    };
  },
  "task-graph": async () => {
    const sessions = new FakeAgentSessions();
    return {
      runner: createTaskGraph({
        sessions,
        store: createJsonRunStore({ dir: await folder() }),
      }),
      coordinator: "session_coordinator",
      inSession: (session, act) => sessions.as(session, act),
    };
  },
};

for (const [name, makeSubject] of Object.entries(subjects)) {
  runnerContract(name, makeSubject);
}

describe("run facade contract coverage", () => {
  it("runs the suite for every runner adapter in src/logic/runner.*", async () => {
    const adapters = (
      await readdir(join(import.meta.dirname, "../../src/logic"))
    )
      .filter(
        (name) => name.startsWith("runner.") && name !== "runner.contract",
      )
      .sort();
    expect(
      Object.keys(subjects)
        .filter((name) => name.startsWith("runner."))
        .sort(),
    ).toEqual(adapters);
  });
});
