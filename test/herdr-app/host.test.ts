import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import { workOf, workStoreOf } from "../../src/host/composition/index.ts";
import {
  agentFocus,
  type CliJson,
  createHerdrHost,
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
import {
  createHerdrSessionObservation,
  type Hc,
  type HcLines,
  HcRefusal,
  hcCli,
} from "../../src/logic/runner.herdr/index.ts";
import { gitRootOf, pathWith } from "../cli/project.ts";
import { silentAgentActivity } from "../fake-agent-activity.ts";
import { writeExecutable } from "../windows-launcher/index.ts";

// Story portable-views/090: in a terminal of the herdr app, oxo ui's facade takes the app's
// spaces as workspaces, observes the agents of herdr-core (through the herdr runner's
// observation, as the CLI's composition root wires it) and navigates in the app. Fakes stand
// for the CLIs `herdr-app` and `hc` with the answers measured in docs/herdr-facts.md; git is real.

let repo: string;
let outside: string;

beforeAll(async () => {
  const folder = await mkdtemp(join(tmpdir(), "oxolotl-herdr-host-"));
  execFileSync("git", ["init", "--quiet", "-b", "main"], { cwd: folder });
  repo = gitRootOf(folder);
  await mkdir(join(repo, "src"));
  outside = await mkdtemp(join(tmpdir(), "oxolotl-no-repo-"));
});

afterAll(async () => {
  await rm(repo, { recursive: true, force: true });
  await rm(outside, { recursive: true, force: true });
});

type Call = string[];

/** The CLIs the herdr host and its observation call: `herdr-app` and `hc`. */
type HerdrClis = { app: CliJson; hc: Hc; hcLines: HcLines };

/** A terminal record as `hc get` answers it (docs/herdr-facts.md). */
function record(
  address: string,
  state: string | null,
  title = "",
): Record<string, unknown> {
  return {
    address,
    state: "live",
    status: state === null ? null : { app: "claude-code", state },
    status_ms: 1_700,
    title,
    labels: { "herdr.space": "sp-shop" },
  };
}

type FakeOptions = {
  /** Each call of `hc events` prints the next list of lines and ends; the last call stays open. */
  streams?: string[][];
  /** The spaces `herdr-app ls` lists after the project's space. */
  otherSpaces?: Record<string, unknown>[];
  /** Records `hc get` answers in place of the usual ones. */
  records?: Record<string, Record<string, unknown>>;
};

/** The fakes of the two CLIs: each answers by its arguments, and every call is kept. */
function fakeClis({
  streams = [],
  otherSpaces,
  records: changed = {},
}: FakeOptions = {}) {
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
          ...(otherSpaces ?? [
            { id: "sp-notes", name: "notes", folder: outside, machine: null },
          ]),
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
  // `hc ls` listed t2 working, but its record changed to blocked before `hc get`; t4 ended and
  // t5 vanished between the two calls.
  const records: Record<string, Record<string, unknown>> = {
    t1: record("t1", null),
    t2: record("t2", "blocked", "builds the cart"),
    t3: record("t3", "idle"),
    t4: {
      address: "t4",
      state: "finished",
      reason: "exited",
      exit_code: 0,
      finished_ms: 1_900,
      labels: { "herdr.space": "sp-shop" },
    },
    ...changed,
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
                status: "working",
              },
              { address: "t3", agent: "codex", state: "live", status: "idle" },
              {
                address: "t4",
                agent: "codex",
                state: "live",
                status: "working",
              },
              {
                address: "t5",
                agent: "codex",
                state: "live",
                status: "working",
              },
            ],
          }
        : { terminals: [] };
    if (command === "get") {
      const found = records[terminal as string];
      if (found === undefined)
        throw new HcRefusal(
          "not_found",
          1,
          `hc get failed with not_found: no terminal "${terminal}"`,
        );
      return found;
    }
    if (command === "read")
      return { complete: true, how: "screen", text: "one\ntwo\nthree\n" };
    throw new Error(`the fake hc knows no ${args.join(" ")}`);
  };
  let stream = 0;
  const clis: HerdrClis = {
    app,
    hc,
    hcLines: async (_args, heard) => {
      const lines = streams[stream] ?? [];
      stream += 1;
      for (const line of lines) heard(line);
      if (stream < streams.length) return;
      await new Promise(() => {});
    },
  };
  return { clis, calls };
}

/** The fakes, with the status of the shell t1 in `hc ls` replaced. */
function withListedStatus(status: unknown): HerdrClis {
  const { clis } = fakeClis();
  return {
    ...clis,
    hc: async (args) => {
      const answer = await clis.hc(args);
      if (args[0] !== "ls") return answer;
      const { terminals } = answer as { terminals: Record<string, unknown>[] };
      return {
        terminals: terminals.map((entry) =>
          entry.address === "t1" ? { ...entry, status } : entry,
        ),
      };
    },
  };
}

function facadeOver(clis: HerdrClis, posted: string[] = []) {
  const failures: unknown[] = [];
  const host = createHerdrHost(
    createHerdrSessionObservation({
      hc: clis.hc,
      hcLines: clis.hcLines,
      focus: agentFocus(clis.app),
      failed: (error) => failures.push(error),
    }),
    clis.app,
  );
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
    userSettings: {
      update: async () => {
        throw new Error("unexpected settings write");
      },
      get: async () => undefined,
    },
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
    recordedRunsOf: async () => [],
    workList: refuse("workList"),
    watches: () => refuse("a watch"),
    locationOf: refuse("locationOf"),
    workOf: refuse("workOf"),
    requirementsOf: async (projectDir: string) => ({
      workDir: "reqs",
      work: workOf(
        projectDir,
        workStoreOf(projectDir, "reqs"),
        createJsonProjectSettings({ projectDir }),
      ),
      uncommitted: refuse("requirementsOf.uncommitted"),
    }),
    pipelinesOf: refuse("pipelines"),
    runsOf: refuse("runs"),
    actionsOf: refuse("actionsOf"),
    sessionsOf: refuse("sessions"),
    runnerOf: refuse("runner"),
    unmetInRun: refuse("unmetInRun"),
    isRunBranchMerged: refuse("isRunBranchMerged"),
    evolutionOf: refuse("evolutionOf"),
    runSettings: {
      worktree: async () => true,
      saveWorktree: refuse("saveWorktree"),
    },
    settingsOf: refuse("settingsOf"),
    skills: {
      prepare: async () => ({ kind: "ready" }),
      list: refuse("skills.list"),
      remove: refuse("skills.remove"),
    },
    companionPrompt: refuse("companionPrompt"),
    cli: () => "oxo-under-test",
    now: () => "2026-12-08 10:00",
    agents: { agentSkills: refuse("agents") },
    focusOf: () => focus,
    observation: host.observation,
    activity: silentAgentActivity,
    unreadable: (_error: unknown): _error is Error => false,
  } as unknown as ProjectServices;
  return { facade: createUiFacade(view, services), failures, host };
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

  it("opens a requirement in an editor tab of its project's space", async () => {
    await mkdir(join(repo, "reqs"));
    await writeFile(
      join(repo, "reqs", "container-pipeline.md"),
      "---\ntype: feature\n---\n# Pipeline für Container\n",
    );
    const { clis, calls } = fakeClis();
    const { facade } = facadeOver(clis);

    await expect(
      facade.answer(requirementRequests.open, {
        project: repo,
        id: "container-pipeline",
      }),
    ).resolves.toEqual({ kind: "done" });
    expect(calls.app.filter(([command]) => command === "do")).toEqual([
      [
        "do",
        "tab.new",
        JSON.stringify({
          space: "sp-shop",
          folder: repo,
          name: "container-pipeline.md",
          argv: ["vi", join(repo, "reqs", "container-pipeline.md")],
        }),
      ],
    ]);
  });

  it("keeps serving the project when another space's folder was moved or deleted", async () => {
    const { facade } = facadeOver(
      fakeClis({
        otherSpaces: [
          {
            id: "sp-gone",
            name: "gone",
            folder: join(outside, "moved-away"),
            machine: null,
          },
        ],
      }).clis,
    );

    await expect(facade.answer(requests.projectFocused, {})).resolves.toEqual({
      kind: "focused",
      project: repo,
      workspace: "sp-shop",
    });
    await expect(
      facade.answer(requests.workLive, { project: repo }),
    ).resolves.toMatchObject({
      agents: {
        kind: "agents",
        agents: [{ terminal: "t2" }, { terminal: "t3" }],
      },
    });
  });

  it("reports any other failure of git in a space's folder", async () => {
    const file = join(outside, "a-file");
    await writeFile(file, "not a folder");
    const { facade } = facadeOver(
      fakeClis({
        otherSpaces: [
          { id: "sp-file", name: "file", folder: file, machine: null },
        ],
      }).clis,
    );

    await expect(
      facade.answer(requests.workLive, { project: repo }),
    ).rejects.toThrow(
      `git cannot read the repository of the space folder ${file}`,
    );
  });

  it("keeps serving the project when another space's repository moves between git's two reads", async () => {
    const moving = await mkdtemp(join(tmpdir(), "oxolotl-moving-repo-"));
    execFileSync("git", ["init", "--quiet", "-b", "main"], { cwd: moving });
    // A git on PATH that moves that repository away right before its branch is read.
    const bin = await mkdtemp(join(tmpdir(), "oxolotl-git-"));
    const realGit = execFileSync("sh", ["-c", "command -v git"], {
      encoding: "utf8",
    }).trim();
    writeExecutable(
      join(bin, "git"),
      `#!/bin/sh\nif [ "$1" = "-C" ] && [ "$2" = "${moving}" ] && [ "$3" = "branch" ]; then mv "${moving}" "${moving}-moved"; fi\nexec "${realGit}" "$@"\n`,
    );
    const path = process.env.PATH;
    process.env.PATH = pathWith(bin);
    try {
      const { facade } = facadeOver(
        fakeClis({
          otherSpaces: [
            { id: "sp-moving", name: "moving", folder: moving, machine: null },
          ],
        }).clis,
      );

      await expect(
        facade.answer(requests.workLive, { project: repo }),
      ).resolves.toMatchObject({
        agents: {
          kind: "agents",
          agents: [{ terminal: "t2" }, { terminal: "t3" }],
        },
      });
    } finally {
      process.env.PATH = path;
      await rm(bin, { recursive: true, force: true });
      await rm(`${moving}-moved`, { recursive: true, force: true });
      await rm(moving, { recursive: true, force: true });
    }
  });

  it("shows an agent that reports an error as blocked beside the other agents", async () => {
    const { facade } = facadeOver(
      fakeClis({ records: { t2: record("t2", "error", "builds the cart") } })
        .clis,
    );

    await expect(
      facade.answer(requests.workLive, { project: repo }),
    ).resolves.toMatchObject({
      agents: {
        kind: "agents",
        agents: [
          { terminal: "t2", state: "blocked" },
          { terminal: "t3", state: "done" },
        ],
      },
    });
  });

  it.each([
    [{ state: "working" }, '{"state":"working"}'],
    [5, "5"],
  ])(
    "refuses the status %j of an hc ls entry instead of leaving the agent out",
    async (status, shown) => {
      const { facade } = facadeOver(withListedStatus(status));

      await expect(
        facade.answer(requests.workLive, { project: repo }),
      ).rejects.toThrow(
        `hc ls answered without a status string for t1 (got ${shown}). Its answer changed; measure it again for docs/herdr-facts.md.`,
      );
    },
  );

  it("leaves out an hc ls entry whose status is null", async () => {
    const { facade } = facadeOver(withListedStatus(null));

    await expect(
      facade.answer(requests.workLive, { project: repo }),
    ).resolves.toMatchObject({
      agents: {
        kind: "agents",
        agents: [{ terminal: "t2" }, { terminal: "t3" }],
      },
    });
  });

  it("refuses an agent status it does not know, naming hc's command", async () => {
    const { facade } = facadeOver(
      fakeClis({
        records: { t2: { ...record("t2", null), status: "working" } },
      }).clis,
    );

    await expect(
      facade.answer(requests.workLive, { project: repo }),
    ).rejects.toThrow(
      'hc get t2 answered without an agent status record (got "working"). Its answer changed; measure it again for docs/herdr-facts.md.',
    );
  });

  it.each([
    [
      '{"error":{"kind":"not_found","message":"no terminal \\"t99\\""}}',
      3,
      'hc read t99 --json --lines 5 failed with not_found: no terminal "t99"',
    ],
    [
      '{"error":"no terminal t99"}',
      1,
      "hc read t99 --json --lines 5 failed: no terminal t99",
    ],
  ])(
    "shows hc's refusal %s of a terminal read with the command it refused",
    async (answer, exit, cause) => {
      const bin = await mkdtemp(join(tmpdir(), "oxolotl-hc-"));
      const stub = join(bin, "hc");
      writeExecutable(
        stub,
        `#!/bin/sh\nprintf '%s' '${answer}'\nexit ${exit}\n`,
      );
      try {
        const { clis } = fakeClis();
        const { facade } = facadeOver({ ...clis, hc: hcCli(stub) });

        await expect(
          facade.answer(requests.terminalPeek, { terminal: "t99", lines: 5 }),
        ).resolves.toEqual({ kind: "error", cause });
      } finally {
        await rm(bin, { recursive: true, force: true });
      }
    },
  );

  it("tells after a restart of herdr-core which agents changed meanwhile", async () => {
    const snapshot = (seq: number, terminals: Record<string, unknown>[]) =>
      JSON.stringify({ channel: null, seq, terminals });
    const { clis } = fakeClis({
      streams: [
        [
          snapshot(40, [
            record("t1", null),
            record("t2", "working"),
            record("t3", "working"),
            record("t6", "blocked"),
          ]),
        ],
        // The core restarted: its new stream counts from 0 again.
        [
          snapshot(0, [
            record("t1", null),
            record("t2", "blocked"),
            record("t3", "working"),
            record("t7", "working"),
          ]),
        ],
      ],
    });
    const { host, failures } = facadeOver(clis);
    const heard: unknown[] = [];

    host.observation.onStateChange((change) => {
      heard.push(change);
    });

    await expect
      .poll(() => heard, { timeout: 3_000 })
      .toEqual([
        { terminal: "t2", workspace: "sp-shop", state: "blocked" },
        { terminal: "t7", workspace: "sp-shop", state: "working" },
        { terminal: "t6", workspace: "sp-shop", state: "done" },
      ]);
    expect(failures).toEqual([]);
  });

  it("tells after a restart of herdr-core that an agent reported an error, as blocked", async () => {
    const snapshot = (seq: number, terminals: Record<string, unknown>[]) =>
      JSON.stringify({ channel: null, seq, terminals });
    const { clis } = fakeClis({
      streams: [
        [snapshot(40, [record("t2", "working"), record("t3", "working")])],
        [snapshot(0, [record("t2", "error"), record("t3", "done")])],
      ],
    });
    const { host, failures } = facadeOver(clis);
    const heard: unknown[] = [];

    host.observation.onStateChange((change) => {
      heard.push(change);
    });

    await expect
      .poll(() => heard, { timeout: 3_000 })
      .toEqual([
        { terminal: "t2", workspace: "sp-shop", state: "blocked" },
        { terminal: "t3", workspace: "sp-shop", state: "done" },
      ]);
    expect(failures).toEqual([]);
  });

  it("reports a snapshot of herdr-core with an unknown agent status instead of calling the agent finished", async () => {
    const snapshot = (seq: number, terminals: Record<string, unknown>[]) =>
      JSON.stringify({ channel: null, seq, terminals });
    const { clis } = fakeClis({
      streams: [
        [snapshot(40, [record("t2", "working")])],
        [snapshot(0, [{ ...record("t2", null), status: "working" }])],
      ],
    });
    const { host, failures } = facadeOver(clis);
    const heard: unknown[] = [];

    host.observation.onStateChange((change) => {
      heard.push(change);
    });

    await expect
      .poll(() => failures.map((error) => String(error)), { timeout: 3_000 })
      .toEqual([
        'Error: hc events answered without an agent status record (got "working"). Its answer changed; measure it again for docs/herdr-facts.md.',
      ]);
    expect(heard).toEqual([]);
  });

  it("tells the views when herdr-core reports an agent's new state", async () => {
    const posted: string[] = [];
    const { clis } = fakeClis({
      streams: [
        [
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
        ],
      ],
    });
    const { failures } = facadeOver(clis, posted);

    await expect
      .poll(() => posted, { timeout: 2_000 })
      .toEqual([events.agentStateChanged]);
    expect(failures).toEqual([]);
  });
});
