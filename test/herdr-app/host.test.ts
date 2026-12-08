import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createHerdrHost,
  type HerdrClis,
  HerdrRefusal,
} from "../../src/host/herdr-app/index.ts";
import { createUiFacade } from "../../src/host/ui-facade/index.ts";
import {
  events,
  type ProjectServices,
  requests,
  requirementRequests,
  type ViewHost,
} from "../../src/host/ui-facade.contract/index.ts";
import type { JsonValue } from "../../src/host/ui-state.contract/index.ts";
import type { AgentFocus } from "../../src/logic/agent-focus.contract/index.ts";
import { silentAgentActivity } from "../fake-agent-activity.ts";

// Story portable-views/090: in a terminal of the herdr app, oxo ui's facade takes the app's
// spaces as workspaces, observes the agents of herdr-core and navigates in the app. Fakes stand
// for the CLIs `herdr-app` and `hc` with the answers measured in docs/herdr-facts.md; git is real.

let repo: string;
let outside: string;

beforeAll(async () => {
  repo = await mkdtemp(join(tmpdir(), "oxolotl-herdr-host-"));
  execFileSync("git", ["init", "--quiet", "-b", "main"], { cwd: repo });
  await mkdir(join(repo, "src"));
  outside = await mkdtemp(join(tmpdir(), "oxolotl-no-repo-"));
});

afterAll(async () => {
  await rm(repo, { recursive: true, force: true });
  await rm(outside, { recursive: true, force: true });
});

type Call = string[];

/** The fakes of the two CLIs: each answers by its arguments, and every call is kept. */
function fakeClis(lines: string[] = []) {
  const calls: { app: Call[]; hc: Call[] } = { app: [], hc: [] };
  const app = async (args: string[]): Promise<unknown> => {
    calls.app.push(args);
    if (args[0] === "ls")
      return {
        spaces: [
          {
            id: "sp-shop",
            name: "shop",
            folder: join(repo, "src"),
            machine: null,
          },
          { id: "sp-notes", name: "notes", folder: outside, machine: null },
        ],
      };
    if (args[0] === "status") return { space: "sp-shop", agent: "t2" };
    if (args.includes("t404"))
      throw new HerdrRefusal(
        "refused",
        'herdr-app do agent.focus failed: no running terminal "t404"',
      );
    return { ok: true };
  };
  const hc = async (args: string[]): Promise<unknown> => {
    calls.hc.push(args);
    const [command, terminal] = args;
    if (command === "ls")
      return args.includes("herdr.space=sp-shop")
        ? {
            terminals: [
              { address: "t1", agent: "bash", state: "live" },
              {
                address: "t2",
                agent: "claude-code",
                state: "live",
                status: "blocked",
              },
              { address: "t3", agent: "codex", state: "live", status: "idle" },
            ],
          }
        : { terminals: [] };
    if (command === "get")
      return {
        address: terminal,
        title: terminal === "t2" ? "builds the cart" : "",
        status_ms: 1_700,
        labels: { "herdr.space": "sp-shop" },
      };
    if (command === "read")
      return { complete: true, how: "screen", text: "one\ntwo\nthree\n" };
    throw new Error(`the fake hc knows no ${args.join(" ")}`);
  };
  const clis: HerdrClis = {
    app,
    hc,
    hcLines: async (_args, heard) => {
      for (const line of lines) heard(line);
      await new Promise(() => {});
    },
  };
  return { clis, calls };
}

function facadeOver(clis: HerdrClis, posted: string[] = []) {
  const failures: unknown[] = [];
  const host = createHerdrHost((error) => failures.push(error), clis);
  const state = new Map<string, JsonValue>();
  const view: ViewHost = {
    workspaces: host.workspaces,
    navigation: host.navigation,
    status: null,
    uiState: {
      place: "the test's state",
      get: async (dir, entry) => state.get(`${entry}:${dir}`) ?? null,
      set: async (dir, entry, value) => {
        state.set(`${entry}:${dir}`, value);
      },
    },
    userSettings: { get: async () => undefined },
    agentSettings: {},
    post: (event) => posted.push(event),
    log: (message) => {
      throw new Error(`the facade logged: ${message}`);
    },
    readLog: async () => "",
  };
  const focus: AgentFocus = {
    status: async () => {},
    tool: async () => {},
    place: () => ({ item: null, problem: null }),
  };
  const refuse = (what: string) => () => {
    throw new Error(`the scenario uses ${what}`);
  };
  const services = {
    workList: refuse("workList"),
    watches: () => refuse("a watch"),
    locationOf: refuse("locationOf"),
    workOf: refuse("workOf"),
    requirementsOf: refuse("requirementsOf"),
    pipelinesOf: refuse("pipelines"),
    runsOf: refuse("runs"),
    sessionsOf: refuse("sessions"),
    runnerOf: refuse("runner"),
    isRunBranchMerged: refuse("isRunBranchMerged"),
    settingsOf: refuse("settingsOf"),
    prepareSkill: refuse("prepareSkill"),
    cli: () => "oxo-under-test",
    now: () => "2026-12-08 10:00",
    agents: { agentSkills: refuse("agents") },
    focusOf: () => focus,
    observation: host.observation,
    activity: silentAgentActivity,
    unreadable: (_error: unknown): _error is Error => false,
  } as unknown as ProjectServices;
  return { facade: createUiFacade(view, services), failures };
}

describe("oxo ui with the herdr app as host (story portable-views/090)", () => {
  it("offers navigation and no status", async () => {
    const { facade } = facadeOver(fakeClis().clis);

    await expect(facade.answer(requests.hostCapabilities, {})).resolves.toEqual(
      {
        navigation: true,
        status: false,
      },
    );
  });

  it("takes the shown space as the focused workspace, at the root of its folder's repository", async () => {
    const { facade } = facadeOver(fakeClis().clis);

    await expect(facade.answer(requests.projectFocused, {})).resolves.toEqual({
      kind: "focused",
      project: repo,
      workspace: "sp-shop",
    });
  });

  it("shows the agents of the project's space with herdr's states and leaves shells out", async () => {
    const { facade } = facadeOver(fakeClis().clis);

    const live = (await facade.answer(requests.workLive, {
      project: repo,
    })) as {
      agents: unknown;
    };

    expect(live.agents).toEqual({
      kind: "agents",
      agents: [
        {
          terminal: "t2",
          title: "builds the cart",
          agent: "claude-code",
          state: "blocked",
          focus: null,
          focusError: null,
        },
        {
          terminal: "t3",
          title: null,
          agent: "codex",
          state: "done",
          focus: null,
          focusError: null,
        },
      ],
    });
  });

  it("reads a terminal's newest lines", async () => {
    const { clis, calls } = fakeClis();
    const { facade } = facadeOver(clis);

    await expect(
      facade.answer(requests.terminalPeek, { terminal: "t2", lines: 2 }),
    ).resolves.toEqual({
      kind: "lines",
      lines: ["two", "three"],
      truncated: true,
    });
    expect(calls.hc).toContainEqual(["read", "t2", "--json", "--lines", "2"]);
  });

  it.each([
    ["t2", { kind: "focused" }],
    [
      "t404",
      {
        kind: "error",
        cause: 'herdr-app do agent.focus failed: no running terminal "t404"',
      },
    ],
  ])("brings terminal %s to the front in the app", async (terminal, answer) => {
    const { clis, calls } = fakeClis();
    const { facade } = facadeOver(clis);

    await expect(
      facade.answer(requests.terminalFocus, { terminal }),
    ).resolves.toEqual(answer);
    expect(calls.app).toContainEqual([
      "do",
      "agent.focus",
      "--terminal",
      terminal,
    ]);
  });

  it("shows the app's Changes panel as the source control", async () => {
    const { clis, calls } = fakeClis();
    const { facade } = facadeOver(clis);

    await expect(
      facade.answer(requirementRequests.sourceControl, { project: repo }),
    ).resolves.toEqual({ kind: "done" });
    expect(calls.app).toEqual([
      ["do", "layout.select", "--stack", "panel-body", "--child", "changes"],
      ["do", "layout.toggle", "--id", "panel"],
    ]);
  });

  it("refuses to open a file, since the app has no editor", async () => {
    const { facade } = facadeOver(fakeClis().clis);

    await expect(
      facade.answer(requests.contextOpen, { project: repo }),
    ).resolves.toEqual({
      kind: "error",
      cause:
        "The herdr app has no editor that opens a file. Open .oxolotl/oxolotl.json of the project in your editor.",
    });
  });

  it("tells the views when herdr-core reports an agent's new state", async () => {
    const posted: string[] = [];
    const { clis } = fakeClis([
      JSON.stringify({ channel: null, seq: 1, terminals: [] }),
      JSON.stringify({
        jsonrpc: "2.0",
        method: "event",
        params: {
          seq: 2,
          terminal: "t2",
          type: "status",
          data: { status: { state: "done" } },
        },
      }),
    ]);
    const { failures } = facadeOver(clis, posted);

    await expect
      .poll(() => posted, { timeout: 2_000 })
      .toEqual([events.agentStateChanged]);
    expect(failures).toEqual([]);
  });
});
