import { describe, expect, it, vi } from "vitest";
import { treeStep } from "../../src/host/herdr-app/mod/views/list-keys.js";
import { herdr } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  readList,
  requestMove,
  requestTodo,
  startAt,
} from "../../src/host/plugin-ui/native/list.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";

const en = textsFor("en", herdr);

describe("native requirements facade", () => {
  it("reports a work-store error even when the facade answered successfully", async () => {
    const request = vi.fn().mockResolvedValue({
      kind: "error",
      cause: "reqs/broken.md could not be read",
    });
    await expect(readList({ request }, en)).rejects.toThrow(
      "reqs/broken.md could not be read",
    );
    expect(request).toHaveBeenCalledWith("work.list", { project: null });
  });

  it("keeps an empty initialized store distinct from a project awaiting setup", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({ kind: "empty", workDir: "reqs" })
      .mockResolvedValueOnce({ kind: "not-set-up" });
    await expect(readList({ request }, en)).resolves.toEqual({
      kind: "empty",
      workDir: "reqs",
    });
    await expect(readList({ request }, en)).resolves.toEqual({
      kind: "not-set-up",
    });
  });

  it("sends a todo using the HTML form's normalization", () => {
    expect(
      requestTodo({
        work: "  Document the build  ",
        due: "",
        when: " After the release ",
        measures: " Add an example \r\n\r\nVerify the example ",
      }),
    ).toEqual({
      name: "requirements.todoAdd",
      input: {
        work: "Document the build",
        due: null,
        when: "After the release",
        measures: ["Add an example", "Verify the example"],
      },
    });
  });

  it("sends a rename by old and new ID and skips an unchanged ID", () => {
    expect(requestMove("feature/old", " feature/new ")).toEqual({
      name: "requirements.move",
      input: { id: "feature/old", to: "feature/new" },
    });
    expect(requestMove("feature/old", " feature/old ")).toBeNull();
  });

  it("hands the selected entry to the pane's Start view", () => {
    const open = vi.fn();
    const cx = {};
    startAt(
      { startAt: open },
      { id: "feature/bug", title: "Fix the issue", talk: "needs-info" },
      cx,
    );
    expect(open).toHaveBeenCalledWith(
      {
        id: "feature/bug",
        title: "Fix the issue",
        built: false,
        talk: "needs-info",
      },
      cx,
    );
  });
});

describe("native requirements tree keys", () => {
  const rows = [
    { id: "e", parent: null, expanded: true },
    { id: "e/a", parent: "e" },
    { id: "s", parent: null, expanded: false },
  ];
  const tree = { tab: "tree", rows };

  it.each([
    ["down", "e", { kind: "select", index: 1 }],
    ["up", "e", { kind: "select", index: 0 }],
    ["end", "e", { kind: "select", index: 2 }],
    ["home", "s", { kind: "select", index: 0 }],
    ["enter", "e/a", { kind: "open", id: "e/a" }],
    ["left", "e", { kind: "expand", id: "e", open: false }],
    ["right", "s", { kind: "expand", id: "s", open: true }],
    ["right", "e", { kind: "select", index: 1 }],
    ["left", "e/a", { kind: "select", index: 0 }],
    ["left", "s", { kind: "stay" }],
    ["x", "e", null],
  ])("%s on %s", (key, active, step) => {
    expect(treeStep(key, tree, active)).toEqual(step);
  });

  it("leaves left and right to the pane outside the tree tab", () => {
    expect(treeStep("left", { tab: "todos", rows }, "e")).toBeNull();
  });
});
