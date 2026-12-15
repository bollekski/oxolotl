import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import { buildField, fieldLists } from "../../src/host/plugin-ui/map/model.ts";
import activate from "../../src/host/plugin-worker/main.ts";
import type { WorkList } from "../../src/host/ui-facade.contract/index.ts";
import { fixtureProjects } from "../cli/project.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";

const project = fixtureProjects("basic", "map-delivery");

function workerOn(options: Parameters<typeof fakeOrcaHost>[0] = {}) {
  const host = fakeOrcaHost(options);
  activate(host.orca);
  return host;
}

describe("work.list", () => {
  it.each([
    { worker: "current worker", includesTodoItems: true },
    { worker: "older worker", includesTodoItems: false },
  ])(
    "maps open todo blockers from the $worker",
    async ({ includesTodoItems }) => {
      const answer = (await workerOn().request("work.list", {
        project: project("map-delivery"),
      })) as WorkList;

      if (answer.kind !== "content") throw new Error(JSON.stringify(answer));
      expect(answer.todos.map((todo) => todo.id)).toEqual(["todos/open"]);
      const items = includesTodoItems
        ? answer.items
        : answer.items.filter((item) => item.type !== "todo");
      const field = buildField(items, null, answer.project, answer.todos);
      expect(field.stars.filter((star) => star.type === "todo")).toMatchObject([
        { id: "todos/open", title: "Open todo", guest: true },
      ]);
      const { next, waiting } = fieldLists(field);
      expect(next.map((item) => item.id)).toContain("060-after-verified");
      expect(waiting).toContainEqual({
        id: "050-blocked",
        title: "Waits for the built story and an open todo",
        waitsFor: ["todos/open"],
      });
    },
  );

  it("asks for setup while the project has no settings file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "oxolotl-worker-"));
    try {
      expect(await workerOn().request("work.list", { project: dir })).toEqual({
        kind: "not-set-up",
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("reads changes between requests on the same worker", async () => {
    const dir = await mkdtemp(join(tmpdir(), "oxolotl-worker-"));
    try {
      await writeContextFile(dir, settingsJson());
      await mkdir(join(dir, "reqs"));
      const file = join(dir, "reqs/story.md");
      const host = workerOn();
      const request = () => host.request("work.list", { project: dir });
      await writeFile(file, "---\ntype: story\n---\n# First\n");
      expect(await request()).toMatchObject({
        items: [{ title: "First" }],
        frontier: ["story"],
      });
      await writeFile(
        file,
        "---\ntype: story\ndisposition: wontfix\n---\n# Second\n",
      );
      expect(await request()).toMatchObject({
        items: [{ title: "Second" }],
        frontier: [],
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("answers every work item of the project the marker names", async () => {
    const answer = (await workerOn().request("work.list", {
      project: project("basic"),
    })) as WorkList;

    if (answer.kind !== "content") throw new Error(JSON.stringify(answer));
    expect(answer.items.map((item) => [item.id, item.type])).toEqual([
      ["release-1", "epic"],
      ["release-1/010-alpha", "feature"],
      ["release-1/010-alpha/010-open", "story"],
      ["release-1/010-alpha/020-built", "story"],
      ["release-1/010-alpha/030-verified", "story"],
      ["release-1/010-alpha/040-unmet", "story"],
      ["release-1/010-alpha/050-after-verified", "story"],
      ["release-1/010-alpha/060-after-wontfix", "story"],
      ["release-1/010-alpha/070-dropped", "story"],
      ["release-1/010-alpha/bugs/010-crash", "bug"],
      ["release-1/010-alpha/bugs/020-unclear", "bug"],
      ["release-1/020-beta", "feature"],
      ["release-1/020-beta/010-waiting", "story"],
      ["release-1/030-gamma", "feature"],
      ["release-1/030-gamma/010-untriaged", "story"],
      ["release-1/040-raw", "feature"],
      ["release-1-notes", "story"],
      ["todos/010-plain", "todo"],
      ["todos/020-due-past", "todo"],
      ["todos/030-due-future", "todo"],
      ["todos/040-done", "todo"],
    ]);
    const built = answer.items.find(
      (i) => i.id === "release-1/010-alpha/020-built",
    );
    expect(built?.delivery).toBe("built");
  });

  it("names the stories and bugs of the frontier, without todos, as next lists them", async () => {
    const answer = (await workerOn().request("work.list", {
      project: project("basic"),
    })) as WorkList;

    if (answer.kind !== "content") throw new Error(JSON.stringify(answer));
    expect(answer.frontier).toEqual([
      "release-1/010-alpha/050-after-verified",
      "release-1/010-alpha/060-after-wontfix",
      "release-1/010-alpha/bugs/010-crash",
      "release-1-notes",
    ]);
  });

  it("answers the open todos and the debts neither paid nor superseded", async () => {
    const answer = (await workerOn().request("work.list", {
      project: project("basic"),
    })) as WorkList;

    if (answer.kind !== "content") throw new Error(JSON.stringify(answer));
    expect(
      answer.todos.map((todo) => [todo.id, todo.title, todo.dueNow]),
    ).toEqual([
      ["todos/010-plain", "Todo without due", false],
      ["todos/020-due-past", "Todo due in the past", true],
      ["todos/030-due-future", "Todo due in the future", false],
    ]);
    expect(
      answer.debts.map((debt) => [debt.id, debt.title, debt.state, debt.size]),
    ).toEqual([
      ["debt/accepted-shortcut", "Accepted shortcut", "accepted", null],
      ["debt/flaky-parser", "Flaky parser", "open", "M"],
    ]);
  });

  it("takes the project of the focused workspace without a marker", async () => {
    const dir = project("basic");
    const host = workerOn({
      focused: { workspaceId: "w2", branch: "main", displayName: "basic" },
      workspaces: [
        { id: "w1", path: "/elsewhere", name: "other", branch: "main" },
        { id: "w2", path: dir, name: "basic", branch: "main" },
      ],
    });

    const answer = (await host.request("work.list", {
      project: null,
    })) as WorkList;

    expect(answer.kind).toBe("content");
  });

  it("says why when Orca focuses no workspace", async () => {
    const answer = await workerOn({ focused: null }).request("work.list", {
      project: null,
    });

    expect(answer).toEqual({
      kind: "no-workspace",
      problem: { problem: "none-focused" },
    });
  });

  describe("on a project of its own", () => {
    let dir: string;
    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), "oxolotl-worker-"));
      await writeContextFile(dir, settingsJson());
    });
    afterAll(() => rm(dir, { recursive: true, force: true }));

    it("is empty without a work store, naming its folder", async () => {
      expect(await workerOn().request("work.list", { project: dir })).toEqual({
        kind: "empty",
        workDir: "reqs",
      });
    });

    it("names the file and the cause when the work store cannot be read", async () => {
      await mkdir(join(dir, "reqs"), { recursive: true });
      await writeFile(
        join(dir, "reqs/broken.md"),
        "---\ntype: story\n\tblocked_by: [a]\n---\n# Broken\n",
      );

      const answer = (await workerOn().request("work.list", {
        project: dir,
      })) as WorkList;

      if (answer.kind !== "error") throw new Error(JSON.stringify(answer));
      expect(answer.cause).toContain("broken.md");
    });
  });

  it("refuses an input without a project", async () => {
    await expect(workerOn().request("work.list", {})).rejects.toThrow(
      /needs \{"project"/,
    );
  });
});

describe("context.open", () => {
  it("opens the ProjectContext file of the marker's project in its workspace", async () => {
    const host = workerOn({
      workspaces: [{ id: "w1", path: "/p", name: "p", branch: "main" }],
    });

    expect(await host.request("context.open", { project: "/p" })).toEqual({
      kind: "opened",
    });
    expect(host.calls).toContainEqual({
      method: "editor.open",
      params: { workspaceId: "w1", path: contextFile },
    });
  });

  it("says when Orca lists no workspace at the marker's folder", async () => {
    const host = workerOn({ workspaces: [] });

    expect(await host.request("context.open", { project: "/p" })).toEqual({
      kind: "no-workspace",
      problem: { problem: "not-listed", path: "/p" },
    });
  });

  it("passes on why Orca refused to open it", async () => {
    const host = workerOn({
      workspaces: [{ id: "w1", path: "/p", name: "p", branch: "main" }],
      refusals: {
        "editor.open": { code: "not_permitted", message: "desktop app only" },
      },
    });

    expect(await host.request("context.open", { project: "/p" })).toEqual({
      kind: "error",
      cause: "desktop app only",
    });
  });
});
