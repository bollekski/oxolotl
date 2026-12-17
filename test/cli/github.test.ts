import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorTransport } from "../../src/host/plugin-ui/binding/frame.ts";
import { followWork } from "../../src/host/plugin-ui/editor-project.ts";
import { buildField } from "../../src/host/plugin-ui/map/model.ts";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  DEFAULT_MAP_SETTINGS,
  REFRESH_SECONDS,
  type WorkList,
} from "../../src/host/ui-facade.contract/index.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { writeExecutable } from "../windows-launcher/index.ts";
import { invokeCli } from "./invoke.ts";
import {
  cli,
  gitProject,
  projectBinPath,
  removeProject,
  writePipeline,
} from "./project.ts";

vi.mock(import("../../src/logic/runner.orca/index.ts"), async (load) => {
  const actual = await load();
  return {
    ...actual,
    createOrcaRunner: (settings) => ({
      ...actual.createOrcaRunner(settings),
      tasksOf: async () => [],
      coordinatorClosed: async () => false,
    }),
  };
});

const transport = new URL("../fixtures/github/transport.mjs", import.meta.url);
let project: string;

function run(
  args: string[],
  scenario = "valid",
  token = "fixture-token",
  input?: string,
) {
  const result = spawnSync(
    process.execPath,
    ["--import", transport.href, cli, ...args, "--json"],
    {
      cwd: project,
      encoding: "utf8",
      input,
      env: {
        ...process.env,
        PATH: [
          join(import.meta.dirname, "../fake-orca"),
          projectBinPath(project),
        ].join(delimiter),
        FAKE_ORCA_LOG: join(project, ".git/fake-orca"),
        GITHUB_TOKEN: token,
        OXO_TEST_SCENARIO: scenario,
        OXO_TEST_REQUEST_LOG: join(project, ".git/fixture-requests"),
      },
    },
  );
  if (result.error) throw result.error;
  return result;
}

function processJson(args: string[], scenario?: string, input?: string) {
  const result = run(args, scenario, "fixture-token", input);
  expect(result.status, result.stderr).toBe(0);
  return JSON.parse(result.stdout);
}

async function expectVisibleIssues(scenario: string) {
  const ids = (records: { id: string }[]) => records.map(({ id }) => id);
  const status = await output(["status"], scenario);
  expect(ids(status.debts)).toEqual(["#13"]);
  expect(ids(status.items)).toEqual([
    "#1",
    "#2",
    "#3",
    "#9",
    "#10",
    "#11",
    "#12",
    "#14",
  ]);
  expect(ids((await output(["next"], scenario)).items)).toEqual(["#9", "#10"]);
  expect(
    ids((await output(["debts", "--path", "src/index.ts"], scenario)).debts),
  ).toEqual(["#13"]);
}

function origin(...args: string[]) {
  execFileSync("git", ["remote", ...args], { cwd: project });
}

function git(...args: string[]) {
  return execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
}

async function writtenIssue(number: number) {
  const { issues } = JSON.parse(
    await readFile(join(project, ".git/fixture-issues.json"), "utf8"),
  );
  const issue = issues.find(
    (record: { number: number }) => record.number === number,
  );
  expect(issue).toBeDefined();
  return issue;
}

function command(args: string[], scenario: string, input?: string) {
  vi.stubEnv("OXO_TEST_SCENARIO", scenario);
  return invokeCli(project, [...args, "--json"], input);
}

async function output(args: string[], scenario = "valid", input?: string) {
  const result = await command(args, scenario, input);
  expect(result.exitCode, result.stderr).toBe(0);
  return JSON.parse(result.stdout);
}

function write(args: string[], input?: string, scenario = "write") {
  return output(args, scenario, input);
}

beforeEach(async () => {
  project = await gitProject("basic");
  await installTransport();
  origin("add", "origin", "git@github.com:example/work.git");
  await writeContextFile(
    project,
    settingsJson({ work: { tracker: "github" } }),
  );
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await removeProject(project);
});

async function installTransport() {
  const original = globalThis.fetch;
  const { fixtureFetch } = await import(transport.href);
  globalThis.fetch = original;
  vi.stubGlobal("fetch", fixtureFetch);
  vi.stubEnv("GITHUB_TOKEN", "fixture-token");
}

// The watcher and debt cache must see changes made by another process.
function writeInSubprocess(args: string[], input?: string) {
  return processJson(args, "write", input);
}

describe("GitHub work store in the CLI", { timeout: 20_000 }, () => {
  it("uses the CLI work tree for the map, list and runs and returns the CLI login error", async () => {
    const host = fakeOrcaHost({
      storage: {
        [`runs:${project}`]: [
          {
            runId: "fixture-run",
            items: ["#3", "#9"],
            pipeline: "default",
            coordinator: "fixture-coordinator",
            worktree: true,
            started: "2026-12-01T10:00:00Z",
            merged: false,
          },
        ],
      },
    });
    activate(host.orca);
    const ask = (method: string) => host.request(method, { project });
    const status = processJson(["status"]);
    const work = (await ask("work.list")) as WorkList;
    if (work.kind !== "content") throw new Error(JSON.stringify(work));
    expect(work.refreshable).toBe(true);
    expect(work.items).toEqual(
      status.items.map(
        ({ record: _record, ...item }: { record: unknown }) => item,
      ),
    );
    expect(work.debts).toEqual(status.debts);
    expect(
      buildField(work.items, "#2", work.project, work.todos).stars,
    ).toContainEqual(expect.objectContaining({ id: "#9" }));
    expect(await ask("requirements.details")).toMatchObject({
      kind: "details",
      workDir: null,
    });
    expect(await ask("runs.list")).toMatchObject({
      kind: "runs",
      titles: Object.fromEntries(
        [...work.items, ...work.debts].map(({ id, title }) => [id, title]),
      ),
      titlesError: null,
      runs: [{ runId: "fixture-run", items: ["#3", "#9"] }],
    });
    await mkdir(join(project, "bin"));
    writeExecutable(join(project, "bin", "gh"), "#!/bin/sh\nexit 1\n");
    vi.stubEnv("PATH", projectBinPath(project));
    vi.stubEnv("GITHUB_TOKEN", "");
    const failed = run(["status"], "no-fetch", "");
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain("gh auth login");
    const error = await ask("work.list");
    expect(error).toEqual({
      kind: "error",
      refreshable: true,
      cause: failed.stderr.trim().replace(/^oxo: /, ""),
    });
  });

  it("refreshes a watched project on its interval, keeps off across a restart and reloads on demand", async () => {
    vi.useFakeTimers();
    const request = { project };
    const host = fakeOrcaHost();
    activate(host.orca);
    const ask = (method: string, input: object = request) =>
      host.request(method, input);
    expect(REFRESH_SECONDS).toEqual([0, 5, 10, 30, 60]);
    expect(await ask("map.settings")).toMatchObject({
      settings: { refreshSeconds: 30 },
    });
    const refresh = vi.fn(async () => (await ask("work.list")) as WorkList);
    const stop = followWork(
      editorTransport(host.editorFrame(project)),
      request,
      async () => {
        await refresh();
      },
      async () => {},
    );
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await expect(refresh.mock.results[0]?.value).resolves.toMatchObject({
      kind: "content",
    });
    await ask("map.saveSettings", {
      ...request,
      settings: { ...DEFAULT_MAP_SETTINGS, refreshSeconds: 5 },
    });
    // A tick without a change in the tracker reloads nothing.
    await vi.advanceTimersByTimeAsync(5_100);
    expect(refresh).toHaveBeenCalledTimes(1);
    vi.stubEnv("OXO_TEST_SCENARIO", "changed");
    await vi.advanceTimersByTimeAsync(4_899);
    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(101);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
    await expect(refresh.mock.results[1]?.value).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({ title: "Title changed upstream" }),
      ]),
    });

    await ask("map.saveSettings", {
      ...request,
      settings: { ...DEFAULT_MAP_SETTINGS, refreshSeconds: 0 },
    });
    stop();
    const restarted = host.restart();
    activate(restarted.orca);
    expect(await restarted.request("map.settings", request)).toMatchObject({
      settings: { refreshSeconds: 0 },
    });
    expect(
      await restarted.request("map.settings", { project: "/another/project" }),
    ).toMatchObject({ settings: { refreshSeconds: 30 } });
    await restarted.request("work.watch", request);
    vi.stubEnv("OXO_TEST_SCENARIO", "valid");
    await vi.advanceTimersByTimeAsync(30_100);
    expect(restarted.posts).not.toContainEqual({
      event: "work.changed",
      payload: request,
    });
    const reloaded = (await restarted.request(
      "work.list",
      request,
    )) as WorkList;
    expect(reloaded.kind).toBe("content");
    if (reloaded.kind !== "content") throw new Error(JSON.stringify(reloaded));
    expect(
      reloaded.items.some(({ title }) => title === "Title changed upstream"),
    ).toBe(false);
    writeInSubprocess(["set", "#13", "size", "S"]);
    await vi.waitFor(() =>
      expect(restarted.posts).toContainEqual({
        event: "work.changed",
        payload: request,
      }),
    );
    await writeContextFile(project, settingsJson());
    expect(await restarted.request("work.list", request)).not.toHaveProperty(
      "refreshable",
    );
  });

  it("reuses one debt snapshot across paths, refreshes at 60 seconds and recovers from corruption", async () => {
    const cache = join(project, ".git/oxo-issue-debts.json");
    const log = join(project, ".git/fixture-requests");
    const readDebts = (file: string) =>
      processJson(["debts", "--path", file]).debts;
    const calls = () => readFile(log, "utf8");
    const status = git("status", "--porcelain", "--untracked-files=all");

    expect(readDebts("src/index.ts")).toContainEqual(
      expect.objectContaining({ id: "#13" }),
    );
    expect(readDebts("docs/index.md")).toEqual([]);
    expect(await calls()).toBe("issues\n");
    expect(git("status", "--porcelain", "--untracked-files=all")).toBe(status);

    const snapshot = JSON.parse(await readFile(cache, "utf8"));
    await writeFile(
      cache,
      JSON.stringify({ ...snapshot, fetchedAt: Date.now() - 60_000 }),
    );
    expect(readDebts("src/index.ts")).toContainEqual(
      expect.objectContaining({ id: "#13" }),
    );
    expect(await calls()).toBe("issues\n".repeat(2));

    await writeFile(cache, "{broken");
    expect(readDebts("src/index.ts")).toContainEqual(
      expect.objectContaining({ id: "#13" }),
    );
    expect(await calls()).toBe("issues\n".repeat(3));
    expect(processJson(["status"], "changed").items).toContainEqual(
      expect.objectContaining({ title: "Title changed upstream" }),
    );
    expect(await calls()).toBe("issues\n".repeat(4));
  });

  it("reads a new debt snapshot following add, set and unset", () => {
    const debts = () =>
      writeInSubprocess(["debts", "--path", "src/index.ts"]).debts;
    const original = debts();
    const id = writeInSubprocess(
      [
        "add",
        "debt",
        "--trigger",
        "read",
        "--paths",
        "src/**",
        "--area",
        "code",
        "--size",
        "M",
      ],
      "A debt",
    ).id;
    expect(debts()).toEqual([
      ...original,
      expect.objectContaining({ id, size: "M" }),
    ]);
    writeInSubprocess(["set", id, "size", "S"]);
    expect(debts()).toEqual([
      ...original,
      expect.objectContaining({ id, size: "S" }),
    ]);
    writeInSubprocess(["unset", id, "size"]);
    expect(debts()).toEqual([
      ...original,
      expect.objectContaining({ id, size: null }),
    ]);
  });

  it("reads a paginated work tree, native status and label types", async () => {
    const { items } = await output(["status"]);
    expect(
      items.map(
        ({
          id,
          type,
          parent,
        }: {
          id: string;
          type: string;
          parent: string | null;
        }) => [id, type, parent],
      ),
    ).toEqual([
      ["#1", "epic", null],
      ["#2", "feature", "#1"],
      ["#3", "story", "#2"],
      ["#9", "story", "#2"],
      ["#10", "story", "#2"],
      ["#11", "bug", null],
      ["#12", "todo", null],
      ["#14", "todo", null],
    ]);
    expect(items).toContainEqual(
      expect.objectContaining({
        id: "#3",
        delivery: "built",
        delivered: true,
        awaitsReview: false,
      }),
    );
    expect(items).toContainEqual(
      expect.objectContaining({
        id: "#9",
        blockedBy: ["#3"],
        blocked: [],
        progress: {
          units: { open: 1, built: 0, verified: 0, unmet: 0, accepted: 0 },
          criteria: { ticked: 1, total: 1 },
        },
      }),
    );
    expect(items).toContainEqual(
      expect.objectContaining({ id: "#11", disposition: "wontfix" }),
    );
    expect(
      items.find((item: { id: string }) => item.id === "#9").record,
    ).toMatchObject({
      pays: "#13",
      refs: ["docs/brief.md"],
      criteria: [{ lines: [{ prefix: "evidence", text: "Offline scenario" }] }],
    });
    expect(await output(["show", "#3"])).toMatchObject({
      built: null,
      reviewRequired: true,
    });
    expect(await output(["show", "#10"], "labels")).toMatchObject({
      type: "story",
    });
    expect(await output(["show", "#13"])).toMatchObject({
      type: "debt",
      state: "open",
      trigger: ["read"],
      paths: ["src/**"],
      area: "code",
    });
    expect(
      (await output(["todo", "list"])).projects[0].todos.map(
        ({ id }: { id: string }) => id,
      ),
    ).toEqual(["#12"]);
  });

  it("takes every closed issue out of the work, whatever its close reason", async () => {
    const { items } = await output(["status"], "close-reasons");
    expect(items).toContainEqual(
      expect.objectContaining({ id: "#3", delivered: true }),
    );
    expect(items).toContainEqual(
      expect.objectContaining({ id: "#11", disposition: "wontfix" }),
    );
    expect(
      (await output(["next"], "close-reasons")).items.map(
        ({ id }: { id: string }) => id,
      ),
    ).toEqual(["#9", "#10"]);
  });

  it("excludes issues from untrusted authors and warns in check", async () => {
    const scenario = "untrusted";
    await expectVisibleIssues(scenario);
    for (const id of ["#30", "#31"]) {
      await expect(command(["show", id], scenario)).rejects.toThrow(id);
    }
    expect((await output(["check"], scenario)).findings).toEqual([
      expect.objectContaining({ id: "#30", severity: "warning" }),
      expect.objectContaining({ id: "#31", severity: "warning" }),
    ]);
  });

  it("reports all independent issues and reference errors in check", async () => {
    expect((await output(["check"])).findings).toEqual([]);
    const result = await command(["check"], "invalid");
    expect(result.exitCode, result.stderr).toBe(1);
    const findings = JSON.parse(result.stdout).findings;
    expect(
      findings.map(({ id, rule }: { id: string; rule: string }) => [id, rule]),
    ).toEqual(
      expect.arrayContaining([
        ["#20", "invalid-record"],
        ["#21", "invalid-record"],
        ["#22", "invalid-record"],
        ["#23", "invalid-parent"],
        ["#24", "unknown-blocker"],
        ["#24", "unknown-debt"],
        ["#24", "unknown-ref"],
      ]),
    );
    for (const { id, location, message } of findings) {
      expect(location).toBe(
        `https://github.com/example/work/issues/${id.slice(1)}`,
      );
      expect(message).toMatch(
        /\b(Add|Use|Set|Fix|Write|Move|Point|Remove|Correct|Name)\b/i,
      );
    }
  });

  it("reports malformed issues only in check and runs commands for valid issues", async () => {
    const scenario = "malformed";
    await expectVisibleIssues(scenario);
    expect(await output(["show", "#9"], scenario)).toMatchObject({
      id: "#9",
      parent: "#2",
      blockedBy: ["#3"],
      reviewRequired: true,
      skill: "tdd",
      pays: "#13",
      refs: ["docs/brief.md"],
      body: "## Criteria\n- [x] Tested\n  - evidence: Offline scenario",
      criteria: [
        {
          number: 1,
          text: "Tested",
          ticked: true,
          lines: [{ prefix: "evidence", text: "Offline scenario" }],
        },
      ],
    });

    await writePipeline(
      project,
      { build: { kind: "build", agent: "claude", brief: "Build this item." } },
      {
        coordinator: { agent: "claude" },
        steps: [{ step: "build" }],
        merge: "human",
      },
    );
    git(
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.com",
      "commit",
      "--allow-empty",
      "-m",
      "fixture",
    );
    const start = processJson(
      ["run", "start", "#9", "--no-worktree"],
      scenario,
    );
    expect(start.runs[0].stories).toEqual(["#9"]);

    const check = await command(["check"], scenario);
    expect(check.exitCode, check.stderr).toBe(1);
    expect(JSON.parse(check.stdout).findings).toEqual([
      ...[20, 21, 22].map((number) =>
        expect.objectContaining({
          id: `#${number}`,
          rule: "invalid-record",
          severity: "error",
        }),
      ),
      expect.objectContaining({
        id: "#23",
        rule: "invalid-parent",
        severity: "error",
      }),
    ]);
  });

  it("reports the API URL and retry hint on rate limiting", () => {
    const result = run(["status"], "rate-limit");
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      /api\.github\.com.*HTTP 429.*Retry after 42 seconds/,
    );
  });

  it("supports local work with a folder or without work, and rejects an unknown tracker", async () => {
    for (const work of ["reqs/", undefined]) {
      await writeContextFile(project, settingsJson({ work }));
      expect((await output(["status"], "no-fetch")).items[0].id).toBe(
        "release-1",
      );
    }
    await writeContextFile(
      project,
      settingsJson({ work: { tracker: "other" } }),
    );
    await expect(command(["status"], "no-fetch")).rejects.toThrow(
      /oxolotl\.json:.*other.*github/,
    );
  });

  it("rejects a name before connecting, accepts CLI credentials and checks the origin", async () => {
    const add = run(["add", "story", "direct"], "no-fetch", "");
    expect(add.status).toBe(2);
    expect(add.stderr).toMatch(/name.*omit|omit.*name/i);

    await mkdir(join(project, "bin"));
    const gh = join(project, "bin/gh");
    writeExecutable(gh, "#!/bin/sh\nprintf 'fixture-token\\n'\n");
    origin("set-url", "origin", "https://github.com/example/work.git");
    expect(run(["status"], "valid", "").status).toBe(0);
    origin("set-url", "origin", "ssh://git@github.com/example/work.git");
    expect(run(["status"], "valid", "").status).toBe(0);

    origin("set-url", "origin", "https://elsewhere.test/example/work");
    const foreign = run(["status"], "no-fetch");
    expect(foreign.status).toBe(1);
    expect(foreign.stderr).toMatch(
      /elsewhere\.test.*git remote set-url origin/,
    );
    origin("remove", "origin");
    const missing = run(["status"], "no-fetch");
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain("git remote add origin");
  });

  it("creates a story with a parent, blocker and document reference", async () => {
    await mkdir(join(project, "docs"), { recursive: true });
    await writeFile(join(project, "docs/x.md"), "# Reference\n");
    const result = run(
      [
        "add",
        "story",
        "--parent",
        "#2",
        "--blocked-by",
        "#3",
        "--refs",
        "docs/x.md",
      ],
      "write",
      "fixture-token",
      "New story\n- [ ] Works\n",
    );
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ id: "#30" });
    expect(await output(["show", "#30"], "write")).toMatchObject({
      type: "story",
      parent: "#2",
      blockedBy: ["#3"],
      refs: ["docs/x.md"],
    });
  });

  it("adds a child or blocked item on the first attempt while new issues are absent from the list", async () => {
    const scenario = "write-delayed-list";
    const epic = (await write(["add", "epic"], "New epic", scenario)).id;
    const feature = (
      await write(["add", "feature", "--parent", epic], "New feature", scenario)
    ).id;
    const story = (
      await write(
        ["add", "story", "--blocked-by", feature],
        "Blocked story",
        scenario,
      )
    ).id;
    expect(await output(["show", feature], "write")).toMatchObject({
      parent: epic,
    });
    expect(await output(["show", story], "write")).toMatchObject({
      blockedBy: [feature],
    });
  });

  it.each([
    ["--parent", "#99", "#99: the work store holds no item with this id"],
    [
      "--blocked-by",
      "#99",
      "blocked_by names #99, which the work store does not list",
    ],
    ["--parent", "#98", "#98: the work store holds no item with this id"],
    ["--parent", "#97", "#97: the work store holds no item with this id"],
  ])(
    "keeps the existing %s error for missing issue %s",
    async (option, id, message) => {
      await expect(
        command(["add", "story", option, id], "write-delayed-list", "New"),
      ).rejects.toThrow(`${message}, nothing written.`);
      expect(
        await readFile(join(project, ".git/fixture-issues.json"), "utf8"),
      ).toBe("");
    },
  );

  it.each([
    ["story", ["add", "story"]],
    ["bug", ["add", "bug"]],
    ["todo", ["todo", "add", "-s", "test"]],
    ["debt", ["add", "debt", "--trigger", "plan"]],
  ] as const)("round-trips the pipeline of a %s issue", async (type, args) => {
    const { id } = await write([...args], type);
    await write(["set", id, "pipeline", "quick"]);
    expect(await write(["show", id])).toHaveProperty("pipeline", "quick");
    await write(["unset", id, "pipeline"]);
    expect(await write(["show", id])).not.toHaveProperty("pipeline");
  });

  it("creates all remaining types with labels when native types are unavailable", async () => {
    const scenario = "write-labels";
    const epic = (await write(["add", "epic"], "Epic", scenario)).id;
    const feature = (
      await write(["add", "feature", "--parent", epic], "Feature", scenario)
    ).id;
    const bug = (
      await write(["add", "bug", "--parent", feature], "Bug", scenario)
    ).id;
    const debt = (
      await write(
        ["add", "debt", "--trigger", "plan", "--area", "code", "--size", "M"],
        "Debt",
        scenario,
      )
    ).id;
    const todo = (
      await write(
        ["todo", "add", "-s", "test", "--due", "2026-12-10"],
        "Todo\nText",
        scenario,
      )
    ).id;
    for (const [id, type] of [
      [epic, "epic"],
      [feature, "feature"],
      [bug, "bug"],
      [debt, "debt"],
      [todo, "todo"],
    ]) {
      expect(await writtenIssue(Number(id.slice(1)))).toMatchObject({
        type: null,
        labels: [type],
      });
    }
    expect(await writtenIssue(33)).toMatchObject({
      body: expect.stringContaining("trigger: [plan]"),
    });
    expect(await write(["show", todo], undefined, scenario)).toMatchObject({
      source: "test",
      due: "2026-12-10",
      body: "Text",
    });
    expect(await write(["show", bug], undefined, scenario)).toMatchObject({
      parent: feature,
    });
  });

  it("rejects an invalid parent, type or body before creating an issue", async () => {
    await expect(
      command(["add", "story", "--parent", "#3"], "write", "New"),
    ).rejects.toThrow("#3");
    await expect(command(["add", "unknown"], "write", "New")).rejects.toThrow(
      "unknown",
    );
    await expect(
      command(
        ["add", "story"],
        "write-delete-denied",
        "New\n- [ ] Criterion\n  - proof: invalid",
      ),
    ).rejects.toThrow("unknown-line-prefix");
    expect(await write(["add", "bug"], "Root bug")).toMatchObject({
      id: "#30",
    });
    expect(await write(["show", "#30"])).toMatchObject({ parent: null });
  });

  it("edits text while preserving the facts block and maps both scalar and native facts", async () => {
    const original = await write(["show", "#9"]);
    await write(["set", "#9", "skill", "tdd"]);
    const before = await writtenIssue(9);
    await write(["edit", "#9"], "New title\nNew body");
    const after = await writtenIssue(9);
    expect(after.title).toBe("New title");
    expect(after.body).toBe(
      `New body\n\n${before.body.slice(before.body.indexOf("<!-- oxolotl"))}`,
    );
    await write(["set", "#9", "blocked_by", "#2"]);
    expect(await write(["show", "#9"])).toMatchObject({
      ...original,
      title: "New title",
      body: "New body",
      criteria: [],
      blockedBy: ["#2"],
    });
    expect((await writtenIssue(9)).body).not.toContain("blocked_by");
    await write(["unset", "#9", "blocked_by"]);
    await write(["unset", "#9", "skill"]);
    await write(["set", "#9", "disposition", "wontfix"]);
    expect(await writtenIssue(9)).toMatchObject({
      state: "closed",
      state_reason: "not_planned",
    });
    expect((await writtenIssue(9)).body).not.toContain("wontfix");
    await write(["unset", "#9", "disposition"]);
    expect(await writtenIssue(9)).toMatchObject({ state: "open" });
    expect(await write(["show", "#9"])).toMatchObject({
      blockedBy: [],
      disposition: null,
    });
    await write(["set", "#2", "type", "epic"]);
    expect(await write(["show", "#2"])).toMatchObject({ type: "epic" });
    await expect(
      command(["set", "#9", "pays", "#99"], "write"),
    ).rejects.toThrow("#99");
    expect(await write(["show", "#9"])).toMatchObject({ pays: "#13" });
  });

  it("writes criteria, build facts, verdicts and done, and respects overruled criteria", async () => {
    await write(["criterion", "#9", "1", "--evidence", "Updated"]);
    expect((await write(["show", "#9"])).criteria).toEqual([
      {
        number: 1,
        text: "Tested",
        ticked: true,
        lines: [{ prefix: "evidence", text: "Updated" }],
      },
    ]);
    await write(
      ["edit", "#10"],
      "Overruled\n- [ ] Human\n  - overruled: reviewer 2026-12-02 Hold",
    );
    const before = await writtenIssue(10);
    await expect(
      command(["criterion", "#10", "1", "--evidence", "Updated"], "write"),
    ).rejects.toThrow("overruled");
    expect(await writtenIssue(10)).toEqual(before);
    await write(["built", "#9", "--sha", "abcdef1"]);
    expect(await writtenIssue(9)).toMatchObject({ state: "open" });
    await write(["changes", "#9", "--sha", "abcdef1", "--by", "reviewer"]);
    expect(await write(["show", "#9"])).toMatchObject({
      built: "abcdef1",
      changes: "abcdef1 reviewer",
      verified: null,
    });
    expect(await writtenIssue(9)).toMatchObject({ state: "open" });
    await write(["built", "#9", "--sha", "abcdef2"]);
    expect(await write(["show", "#9"])).toMatchObject({
      built: "abcdef2",
      changes: null,
    });
    await write(["verified", "#9", "--sha", "abcdef2", "--by", "reviewer"]);
    expect(await writtenIssue(9)).toMatchObject({
      state: "closed",
      state_reason: "completed",
    });
    expect(await write(["show", "#9"])).toMatchObject({
      built: "abcdef2",
      changes: null,
      verified: "abcdef2 reviewer",
    });
    expect((await write(["status"])).items).toContainEqual(
      expect.objectContaining({
        id: "#9",
        delivery: "verified",
        delivered: true,
      }),
    );
    await write(["todo", "done", "#12"]);
    expect((await write(["show", "#12"])).done).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/,
    );
    expect(await writtenIssue(12)).toMatchObject({
      state: "closed",
      state_reason: "completed",
    });
  });

  it("reparents a sub-issue, reports references on deletion, keeps a parent with sub-issues and names the alternative when denied", async () => {
    expect(await write(["move", "#9", "--parent", "#1"])).toMatchObject({
      id: "#9",
      to: "#9",
    });
    expect(await write(["show", "#9"])).toMatchObject({ parent: "#1" });
    await expect(
      command(["remove", "#13"], "write-delete-denied"),
    ).rejects.toThrow(/admin rights.*not planned/);
    expect(await write(["remove", "#13"])).toMatchObject({
      id: "#13",
      references: [{ id: "#9", key: "pays", target: "#13" }],
    });
    await expect(command(["show", "#13"], "write")).rejects.toThrow("#13");
    expect(await write(["remove", "#3"])).toMatchObject({ references: [] });
    await expect(command(["remove", "#2"], "write")).rejects.toThrow("#10");
    expect(await write(["show", "#2"])).toMatchObject({ id: "#2" });
  });

  it("reports written steps and can finish a partial creation or close", async () => {
    const partial = run(
      [
        "add",
        "story",
        "--parent",
        "#2",
        "--blocked-by",
        "#1",
        "--blocked-by",
        "#3",
      ],
      "write-fail-link",
      "fixture-token",
      "Partial",
    );
    expect(partial.status).toBe(1);
    expect(partial.stderr).toMatch(
      /#30.*already written.*attached to #2.*added blocker #1.*Failed step: added blocker #3.*oxo set '#30' blocked_by '#1' '#3'/,
    );
    expect(await write(["show", "#30"])).toMatchObject({
      parent: "#2",
      blockedBy: ["#1"],
    });
    await write(["set", "#30", "blocked_by", "#1", "#3"]);
    expect(await write(["show", "#30"])).toMatchObject({
      blockedBy: ["#1", "#3"],
    });
    const close = run(["built", "#30", "--sha", "abcdef1"], "write-fail-close");
    expect(close.status).toBe(1);
    expect(close.stderr).toMatch(
      /#30.*already written.*oxo built.*Failed step.*completed/,
    );
    expect(await write(["show", "#30"])).toMatchObject({ built: "abcdef1" });
    expect(await writtenIssue(30)).toMatchObject({ state: "open" });
    await write(["built", "#30", "--sha", "abcdef1"]);
    expect(await writtenIssue(30)).toMatchObject({
      state: "closed",
      state_reason: "completed",
    });
  });

  it("lists only open delivered issues from commits unique to the current branch in PR mode", async () => {
    await writeContextFile(
      project,
      settingsJson({ work: { tracker: "github", close: "pr" } }),
    );
    git(
      "-c",
      "user.name=Tests",
      "-c",
      "user.email=tests@example.test",
      "commit",
      "--allow-empty",
      "-m",
      "Default branch",
    );
    const main = git("rev-parse", "HEAD");
    git("update-ref", "refs/remotes/origin/main", main);
    git(
      "-c",
      "user.name=Tests",
      "-c",
      "user.email=tests@example.test",
      "commit",
      "--allow-empty",
      "-m",
      "New branch work",
    );
    const branch = git("rev-parse", "HEAD");
    await write(["built", "#10", "--sha", branch.slice(0, 10)]);
    await write(["built", "#9", "--sha", branch]);
    await write(["verified", "#9", "--by", "reviewer", "--sha", main]);
    await write(["built", "#3", "--sha", branch]);
    expect(await writtenIssue(10)).toMatchObject({ state: "open" });
    expect(await writtenIssue(9)).toMatchObject({ state: "open" });
    expect(await write(["status", "--to-close"])).toEqual({
      schemaVersion: 1,
      items: [{ id: "#10", title: "Later", sha: branch.slice(0, 10) }],
    });
  });

  it("reports the file and value when work.close is unknown or used with a local tracker", async () => {
    for (const work of [
      { tracker: "github", close: "later" },
      { tracker: "local", close: "pr" },
    ]) {
      await writeContextFile(project, settingsJson({ work }));
      await expect(command(["status"], "no-fetch")).rejects.toThrow(
        new RegExp(
          `oxolotl\\.json:.*work\\.close.*${work.close}.*(?:Set|Remove)`,
        ),
      );
    }
  });
});
