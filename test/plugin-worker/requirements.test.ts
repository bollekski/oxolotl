import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  type ActionAnswer,
  type CaptureAnswer,
  type RequirementsDetails,
  requirementRequests,
} from "../../src/host/ui-facade.contract/index.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";

// The worker's answers to the requests of the Requirements page, on a project on disk.

let project: string;

beforeEach(async () => {
  project = mkdtempSync(join(tmpdir(), "requirements-"));
  await writeContextFile(project, settingsJson());
  await file(
    "reqs/s.md",
    "---",
    "type: story",
    "blocked_by: [gone]",
    "---",
    "# S",
  );
  await file(
    "reqs/other.md",
    "---",
    "type: story",
    "blocked_by: [s]",
    "---",
    "# O",
  );
  await file(
    "reqs/todos/done.md",
    "---",
    "type: todo",
    "done: 2026-11-20 10:00",
    "review: required",
    "built: abc",
    "---",
    "# Done",
  );
  await file(
    "reqs/debt/d.md",
    "---",
    "trigger: [plan]",
    "state: paid",
    "review: required",
    "built: abc",
    "---",
    "# D",
  );
});

afterEach(() =>
  rmSync(project, { recursive: true, force: true, maxRetries: 10 }),
);

async function file(path: string, ...lines: string[]) {
  await mkdir(dirname(join(project, path)), { recursive: true });
  await writeFile(join(project, path), `${lines.join("\n")}\n`);
}

function workerOn(options: Parameters<typeof fakeOrcaHost>[0] = {}) {
  const host = fakeOrcaHost(options);
  activate(host.orca);
  return host;
}

const details = async () =>
  (await workerOn().request(requirementRequests.details, {
    project,
  })) as RequirementsDetails;

const change = async (request: string, input: object) =>
  (await workerOn().request(request, { project, ...input })) as ActionAnswer;

it("sets the pipeline of selected cards and restores the implicit default", async () => {
  const ids = ["s", "other"];
  expect(
    await change("requirements.pipeline", { ids, pipeline: "default" }),
  ).toEqual({ kind: "done" });
  const list = () => workerOn().request("work.list", { project });
  expect(await list()).toMatchObject({
    board: {
      pipelines: { s: "default", other: "default" },
      debts: [{ id: "debt/d", awaitsReview: true }],
    },
  });
  expect(
    await change("requirements.pipeline", { ids, pipeline: null }),
  ).toEqual({ kind: "done" });
  expect(await list()).toHaveProperty("board.pipelines", {});
});

describe("requirements.details", () => {
  it("answers findings, uncommitted files, done todos and what a review holds", async () => {
    execFileSync("git", ["init", "--quiet"], { cwd: project });
    const answer = await details();
    if (answer.kind !== "details") throw new Error(JSON.stringify(answer));
    expect(answer.workDir).toBe("reqs");
    expect(answer.doneTodos.map((todo) => todo.id)).toEqual(["todos/done"]);
    expect(answer.todoReviews).toEqual([
      { id: "todos/done", awaitsReview: true },
    ]);
    expect(answer.reviewDebts.map((debt) => debt.id)).toEqual(["debt/d"]);
    expect(answer.check).toMatchObject({
      kind: "findings",
      findings: [{ rule: "unknown-blocker", id: "s", location: "reqs/s.md" }],
    });
    expect(answer.uncommitted).toEqual({ kind: "files", count: 4 });
  });

  it("answers why the uncommitted files cannot be counted, and the rest", async () => {
    const answer = await details();
    if (answer.kind !== "details") throw new Error(JSON.stringify(answer));
    expect(answer.uncommitted).toMatchObject({
      kind: "error",
      cause: expect.stringContaining("not a git repository"),
    });
    expect(answer.check.kind).toBe("findings");
  });

  it("answers why the work store cannot be read", async () => {
    await file("reqs/broken.md", "# no frontmatter");
    expect(await details()).toMatchObject({
      kind: "error",
      cause: expect.stringContaining("broken.md"),
    });
  });
});

describe("changes of the Requirements page", () => {
  it("creates a todo of the plugin with one list line per measure", async () => {
    expect(
      await change(requirementRequests.todoAdd, {
        work: "Renew the key",
        measures: ["ask", "rotate"],
        due: "2026-12-01",
        when: null,
      }),
    ).toEqual({ kind: "done" });
    const todo = readFileSync(
      join(project, "reqs/todos/renew-the-key.md"),
      "utf8",
    );
    expect(todo).toContain("source: oxolotl\n");
    expect(todo).toContain("due: 2026-12-01\n");
    expect(todo).toMatch(/created: \d{4}-\d{2}-\d{2} \d{2}:\d{2}\n/);
    expect(todo).toContain("# Renew the key\n\n- ask\n- rotate\n");
  });

  it("marks a todo done, and answers the refusal of a done one word for word", async () => {
    await file("reqs/todos/open.md", "---", "type: todo", "---", "# Open");
    expect(
      await change(requirementRequests.todoDone, { id: "todos/open" }),
    ).toEqual({ kind: "done" });
    expect(
      await change(requirementRequests.todoDone, { id: "todos/done" }),
    ).toEqual({
      kind: "refused",
      cause:
        "todos/done is done since 2026-11-20 10:00. Leave it, or add a new todo for further work.",
    });
  });

  it("moves an entry", async () => {
    expect(
      await change(requirementRequests.move, { id: "s", to: "t" }),
    ).toEqual({ kind: "done" });
    expect(readFileSync(join(project, "reqs/other.md"), "utf8")).toContain(
      "blocked_by: [t]",
    );
  });

  it("refuses to delete what something waits for, and deletes the rest", async () => {
    expect(await change(requirementRequests.remove, { id: "s" })).toMatchObject(
      {
        kind: "refused",
        cause: expect.stringContaining("other blocked_by → s"),
      },
    );
    expect(await change(requirementRequests.remove, { id: "other" })).toEqual({
      kind: "done",
    });
    expect(existsSync(join(project, "reqs/other.md"))).toBe(false);
  });

  it("opens the file of an entry in Orca's editor, and refuses an unknown id", async () => {
    const host = workerOn({
      workspaces: [{ id: "w", path: project, name: "p", branch: "main" }],
    });
    const open = (id: string) =>
      host.request(requirementRequests.open, { project, id });
    expect(await open("debt/d")).toEqual({ kind: "done" });
    expect(host.calls).toContainEqual({
      method: "editor.open",
      params: { workspaceId: "w", path: "reqs/debt/d.md" },
    });
    expect(await open("nope")).toMatchObject({ kind: "refused" });
  });

  it("opens Source Control by Orca's command", async () => {
    const host = workerOn();
    expect(
      await host.request(requirementRequests.sourceControl, { project: null }),
    ).toEqual({ kind: "done" });
    expect(host.calls).toContainEqual({
      method: "commands.run",
      params: { action: "sidebar.sourceControl.toggle" },
    });
  });

  it("answers Orca's refusal of the command", async () => {
    const host = workerOn({
      refusals: {
        "commands.run": { code: "consent_required", message: "approve first" },
      },
    });
    expect(
      await host.request(requirementRequests.sourceControl, { project: null }),
    ).toEqual({ kind: "refused", cause: "approve first" });
  });
});

describe("requirements.capture", () => {
  const capture = async (settings: Record<string, unknown>) => {
    const host = workerOn({
      settings,
      workspaces: [{ id: "w", path: project, name: "p", branch: "main" }],
    });
    return (await host.request(requirementRequests.capture, {
      project,
      capture: "bug",
      text: "it crashes",
    })) as CaptureAnswer;
  };

  it.each([
    ["no prompt", {}, { fault: "prompt-empty", setting: "promptBug" }],
    [
      "a prompt without the text",
      { promptBug: "/bug" },
      { fault: "prompt-without-text", setting: "promptBug" },
    ],
    [
      "an unknown agent",
      { promptBug: "{text}", agent: "other" },
      {
        fault: "unknown-agent",
        setting: "agent",
        value: "other",
        known: ["claude", "codex", "agy"],
      },
    ],
    [
      "an effort without a model",
      { promptBug: "{text}", claudeEffort: "high" },
      {
        fault: "effort-without-model",
        effort: "claudeEffort",
        model: "claudeModel",
      },
    ],
    [
      "a setting that is no text",
      { promptBug: 3 },
      { fault: "not-text", setting: "promptBug" },
    ],
  ])("names what the settings miss: %s", async (_, settings, fault) => {
    expect(await capture(settings)).toEqual({ kind: "setting", fault });
  });
});
