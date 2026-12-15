import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import { WorkError } from "../../src/logic/work.contract/index.ts";
import { untouched } from "./run-stubs.ts";

// `Work.move` and `Work.remove` on a work store on disk.

let project: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "relocate-"));
  file("e.md", "---", "type: epic", "---", "# E");
  file("e/f.md", "---", "type: feature", "---", "# F");
  file(
    "e/f/s.md",
    "---",
    "type: story",
    "pays: debt/d",
    "---",
    "# S",
    "",
    "see e/f",
  );
  file(
    "e/f/bugs/b.md",
    "---",
    "type: bug",
    "blocked_by: [e/f/s, other]",
    "---",
    "# B",
  );
  file(
    "other.md",
    "---",
    "type: story",
    "blocked_by:",
    "  - e/f/s",
    "---",
    "# O",
  );
  file(
    "debt/d.md",
    "---",
    "trigger: [plan]",
    "refs: [e/f, ADR-0001]",
    "state: open",
    "---",
    "# D",
  );
});

afterEach(() => rmSync(project, { recursive: true, force: true }));

function file(path: string, ...lines: string[]) {
  const full = join(project, "reqs", path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, `${lines.join("\n")}\n`);
}

const read = (path: string) =>
  readFileSync(join(project, "reqs", path), "utf8");

const all = () =>
  readdirSync(join(project, "reqs"), { recursive: true })
    .map((path) => String(path).replaceAll("\\", "/"))
    .filter((path) => path.endsWith(".md"))
    .sort();

const work = () =>
  createWork(
    createMarkdownWorkStore({
      projectDir: project,
      workDir: "reqs",
      checkouts: untouched.checkouts,
    }),
    { resolve: async () => null },
    () => "2026-11-25",
  );

describe("Work.move", () => {
  it("moves an item with its subtree and rewrites every blocked_by and refs naming it", async () => {
    await work().move("e/f", "e/g");
    expect(all()).toEqual([
      "debt/d.md",
      "e.md",
      "e/g.md",
      "e/g/bugs/b.md",
      "e/g/s.md",
      "other.md",
    ]);
    expect(read("e/g/bugs/b.md")).toContain("blocked_by: [e/g/s, other]");
    expect(read("other.md")).toContain("blocked_by:\n  - e/g/s\n");
    expect(read("debt/d.md")).toContain("refs: [e/g, ADR-0001]");
  });

  it("leaves the text below the title with the old id", async () => {
    await work().move("e/f", "g");
    expect(read("g/s.md")).toContain("see e/f");
  });

  it("removes the folders it leaves empty", async () => {
    await work().move("e/f", "g");
    expect(readdirSync(join(project, "reqs")).sort()).toEqual([
      "debt",
      "e.md",
      "g",
      "g.md",
      "other.md",
    ]);
  });

  it("moves a debt and rewrites the pays naming it", async () => {
    await work().move("debt/d", "debt/renamed");
    expect(read("e/f/s.md")).toContain("pays: debt/renamed");
    expect(all()).toContain("debt/renamed.md");
  });

  it.each([
    ["an unknown id", "nope", "g", "no item or debt"],
    ["the same id", "e/f", "e/f", "has this id already"],
    ["a taken id", "e/f", "other", "is taken"],
    ["a target in its own subtree", "e/f", "e/f/g", "lies below e/f itself"],
    [
      "a parent that is missing",
      "e/f",
      "x/f",
      "which the work store does not hold",
    ],
    ["a dash on an ancestor", "e/f", "-e/f", "leading dash"],
    ["a dash on a debt", "debt/d", "debt/-d", "leading dash"],
    ["a name with a space", "e/f", "e/a b", "is no id"],
    ["a path out of the store", "e/f", "../f", "is no id"],
    ["a story into the todos", "e/f/s", "todos/s", "lies outside todos/"],
    ["a bug outside bugs/", "e/f/bugs/b", "e/b", "a bug lies in bugs/<name>"],
    ["a debt outside debt/", "debt/d", "d", "a debt lies in debt/<name>"],
  ])("refuses %s and moves nothing", async (_, id, to, reason) => {
    const before = all();
    const moving = work().move(id, to);
    await expect(moving).rejects.toThrow(WorkError);
    await expect(moving).rejects.toThrow(reason);
    expect(all()).toEqual(before);
  });
});

describe("Work.remove", () => {
  it("deletes an item with its subtree once nothing outside waits for it", async () => {
    file("other.md", "---", "type: story", "---", "# O");
    await work().remove("e/f");
    expect(all()).toEqual(["debt/d.md", "e.md", "other.md"]);
  });

  it("refuses while a blocked_by outside the subtree points into it, and names it", async () => {
    const before = all();
    const removing = work().remove("e/f");
    await expect(removing).rejects.toThrow(WorkError);
    await expect(removing).rejects.toThrow("other blocked_by → e/f/s");
    await expect(removing).rejects.not.toThrow("e/f/bugs/b");
    expect(all()).toEqual(before);
  });

  it("refuses a debt while a pays or refs names it", async () => {
    file(
      "debt/e.md",
      "---",
      "trigger: [plan]",
      "refs: [debt/d]",
      "state: open",
      "---",
      "# E",
    );
    const removing = work().remove("debt/d");
    await expect(removing).rejects.toThrow("e/f/s pays → debt/d");
    await expect(removing).rejects.toThrow("debt/e refs → debt/d");
    expect(all()).toContain("debt/d.md");
  });

  it("deletes a debt nothing names", async () => {
    file(
      "debt/free.md",
      "---",
      "trigger: [plan]",
      "state: open",
      "---",
      "# Free",
    );
    await work().remove("debt/free");
    expect(all()).not.toContain("debt/free.md");
  });

  it("deletes a work item a debt refs", async () => {
    file("other.md", "---", "type: story", "---", "# O");
    file("e/f/bugs/b.md", "---", "type: bug", "---", "# B");
    await work().remove("e/f");
    expect(read("debt/d.md")).toContain("refs: [e/f, ADR-0001]");
  });

  it("refuses an unknown id", async () => {
    await expect(work().remove("nope")).rejects.toThrow(WorkError);
  });
});
