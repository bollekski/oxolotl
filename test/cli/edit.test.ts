import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { invokeCli } from "./invoke.ts";
import { gitProject, removeProject } from "./project.ts";

let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
});

afterEach(async () => {
  await removeProject(project);
});

function run(args: string[], input?: string) {
  return invokeCli(project, args, input);
}

function record(id: string): Promise<string> {
  return readFile(join(project, "reqs", `${id}.md`), "utf8");
}

function writeRecord(id: string, text: string): Promise<void> {
  return writeFile(join(project, "reqs", `${id}.md`), text);
}

type CheckFinding = { rule: string; id: string };

async function findings(): Promise<CheckFinding[]> {
  const { stdout } = await run(["check", "--json"]);
  return (JSON.parse(stdout) as { findings: CheckFinding[] }).findings;
}

const open = "release-1/010-alpha/010-open";
const openFrontmatter =
  "---\ntype: story\nblocked_by: [release-1/010-alpha/020-built]\nrefs: [docs/brief.md, ADR-0001]\n---\n";

describe("edit", () => {
  it("replaces title and text, keeps the frontmatter and reads the new criteria", async () => {
    const result = await run(
      ["edit", open, "--json"],
      "New title\n\n## Acceptance criteria\n- [ ] Only one now\n",
    );

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ schemaVersion: 1, id: open });
    expect(await record(open)).toBe(
      `${openFrontmatter}# New title\n\n## Acceptance criteria\n- [ ] Only one now\n`,
    );
    const shown = JSON.parse((await run(["show", open, "--json"])).stdout) as {
      title: string;
      criteria: { text: string }[];
    };
    expect(shown.title).toBe("New title");
    expect(shown.criteria.map((criterion) => criterion.text)).toEqual([
      "Only one now",
    ]);
  });

  it("edits a debt", async () => {
    const result = await run(
      ["edit", "debt/flaky-parser"],
      "Parser\n\nShorter.\n",
    );

    expect(result.exitCode).toBe(0);
    expect(await record("debt/flaky-parser")).toContain(
      "state: open\n---\n# Parser\n\nShorter.\n",
    );
  });

  it("changes nothing when check would find fault with the new text", async () => {
    const before = await record(open);
    await expect(
      run(["edit", open], "Title\n\n- [ ] A\n  - proof: none\n"),
    ).rejects.toThrow("unknown-line-prefix");
    expect(await record(open)).toBe(before);
  });

  it("refuses an unknown id", async () => {
    await expect(run(["edit", "nope"], "Title\n")).rejects.toThrow("nope");
  });
});

describe("set and unset", () => {
  it.each([
    open,
    "release-1/010-alpha/bugs/010-crash",
    "todos/010-plain",
    "debt/flaky-parser",
  ])("stores and removes the pipeline of %s", async (id) => {
    const show = async () =>
      JSON.parse((await run(["show", id, "--json"])).stdout);
    expect((await run(["set", id, "pipeline", "quick"])).exitCode).toBe(0);
    expect(await show()).toHaveProperty("pipeline", "quick");
    expect(await findings()).toContainEqual(
      expect.objectContaining({
        id,
        rule: "unknown-item-pipeline",
        severity: "error",
        message: expect.stringContaining('No pipeline "quick"'),
      }),
    );
    expect((await run(["unset", id, "pipeline"])).exitCode).toBe(0);
    expect(await show()).not.toHaveProperty("pipeline");
  });

  it("sets a scalar fact in place and keeps every other byte", async () => {
    const id = "release-1/010-alpha/020-built";
    const before = await record(id);
    const result = await run(["set", id, "review", "required", "--json"]);

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id,
      fact: "review",
      value: "required",
    });
    expect(await record(id)).toBe(before);
  });

  it("adds a missing fact as the last key", async () => {
    const result = await run(["set", open, "disposition", "ready-for-human"]);

    expect(result.exitCode).toBe(0);
    expect(await record(open)).toBe(
      "---\ntype: story\nblocked_by: [release-1/010-alpha/020-built]\nrefs: [docs/brief.md, ADR-0001]\ndisposition: ready-for-human\n---\n# Open story\n\n## Acceptance criteria\n- [ ] First criterion\n- [ ] Second criterion\n",
    );
  });

  it("replaces a list in place, list lines included", async () => {
    const id = "release-1/010-alpha/060-after-wontfix";
    const result = await run([
      "set",
      id,
      "blocked_by",
      "release-1/010-alpha/030-verified",
      "release-1/010-alpha/020-built",
      "--json",
    ]);

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout).value).toEqual([
      "release-1/010-alpha/030-verified",
      "release-1/010-alpha/020-built",
    ]);
    const text = await record(id);
    expect(text).toContain(
      "blocked_by: [release-1/010-alpha/030-verified, release-1/010-alpha/020-built]\n",
    );
    expect(text).not.toContain("  - ");
  });

  it("sets facts of a debt and of a todo", async () => {
    expect(
      (await run(["set", "debt/flaky-parser", "size", "L"])).exitCode,
    ).toBe(0);
    expect(
      (await run(["set", "debt/flaky-parser", "area", "code"])).exitCode,
    ).toBe(0);
    expect(
      (await run(["set", "todos/010-plain", "due", "2027-01-31"])).exitCode,
    ).toBe(0);
    expect(await record("debt/flaky-parser")).toContain(
      "size: L\nstate: open\narea: code\n---",
    );
    expect(await record("todos/010-plain")).toContain("due: 2027-01-31\n---");
  });

  it("switches a feature to an epic", async () => {
    const result = await run(["set", "release-1/020-beta", "type", "epic"]);

    expect(result.exitCode).toBe(0);
    expect(await record("release-1/020-beta")).toContain("type: epic\n");
  });

  it("removes a fact and keeps every other byte", async () => {
    const result = await run(["unset", open, "refs", "--json"]);

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id: open,
      fact: "refs",
    });
    expect(await record(open)).toBe(
      "---\ntype: story\nblocked_by: [release-1/010-alpha/020-built]\n---\n# Open story\n\n## Acceptance criteria\n- [ ] First criterion\n- [ ] Second criterion\n",
    );
  });

  it.each([
    [
      "built, which has its own command",
      ["set", open, "built", "abcdef1"],
      "built, verified and changes",
    ],
    ["verified", ["unset", open, "verified"], "built, verified and changes"],
    [
      "a fact the type does not carry",
      ["set", open, "trigger", "plan"],
      "has no fact",
    ],
    [
      "an unknown blocker",
      ["set", open, "blocked_by", "nope"],
      "unknown-blocker",
    ],
    [
      "an unknown debt to pay",
      ["set", open, "pays", "debt/nope"],
      "unknown-debt",
    ],
    [
      "an unknown disposition",
      ["set", open, "disposition", "later"],
      "disposition",
    ],
    [
      "two values for one",
      ["set", open, "disposition", "a", "b"],
      "holds one value",
    ],
    ["a story turned bug", ["set", open, "type", "bug"], "cannot change"],
    [
      "a type the parent takes no child of",
      ["set", "release-1/010-alpha/bugs/010-crash", "type", "story"],
      "cannot change",
    ],
    [
      "removing the state of a debt",
      ["unset", "debt/flaky-parser", "state"],
      "no state",
    ],
  ])("refuses %s and changes nothing", async (_, args, reason) => {
    const ids = [
      open,
      "debt/flaky-parser",
      "release-1/010-alpha/bugs/010-crash",
    ];
    const before = await Promise.all(ids.map(record));
    await expect(run(args)).rejects.toThrow(reason);
    expect(await Promise.all(ids.map(record))).toEqual(before);
  });
});

describe("move", () => {
  it("moves an item to an existing parent and updates references to the item and its children", async () => {
    const from = "release-1/010-alpha";
    const parent = "release-1/030-gamma";
    const to = `${parent}/010-alpha`;
    const result = await run(["move", from, "--parent", parent, "--json"]);
    expect(result.exitCode, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ id: from, to });
    expect(await record(`${to}/010-open`)).toContain(
      `blocked_by: [${to}/020-built]`,
    );
    expect(await record("release-1/020-beta")).toContain(`blocked_by: [${to}]`);
    expect(await findings()).toEqual([]);
  });
  it("moves an item with its children and points every reference to the new id", async () => {
    await writeRecord(
      "debt/flaky-parser",
      "---\ntrigger: [plan]\nrefs: [release-1/010-alpha/020-built]\nstate: open\n---\n# Flaky\n",
    );
    await writeRecord(
      "release-1/010-alpha/030-verified",
      "---\ntype: story\npays: debt/flaky-parser\n---\n# V\n",
    );
    const result = await run([
      "move",
      "release-1/010-alpha",
      "release-1/015-alpha",
      "--json",
    ]);

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id: "release-1/010-alpha",
      to: "release-1/015-alpha",
    });
    expect(await record("release-1/015-alpha/010-open")).toContain(
      "blocked_by: [release-1/015-alpha/020-built]",
    );
    expect(await record("release-1/020-beta")).toContain(
      "blocked_by: [release-1/015-alpha]",
    );
    expect(await record("debt/flaky-parser")).toContain(
      "refs: [release-1/015-alpha/020-built]",
    );
    expect(await findings()).toEqual([]);

    expect(
      (await run(["move", "debt/flaky-parser", "debt/parser"])).exitCode,
    ).toBe(0);
    expect(await record("release-1/015-alpha/030-verified")).toContain(
      "pays: debt/parser",
    );
    expect(await findings()).toEqual([]);
  });

  it("refuses a taken id and moves nothing", async () => {
    await expect(
      run(["move", "release-1/020-beta", "release-1/030-gamma"]),
    ).rejects.toThrow("is taken");
    expect(await record("release-1/020-beta")).toContain("# Beta feature");
  });
});

describe("remove", () => {
  it("removes an item nothing names", async () => {
    const result = await run(["remove", "release-1/030-gamma", "--json"]);

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id: "release-1/030-gamma",
      references: [],
    });
    await expect(record("release-1/030-gamma/010-untriaged")).rejects.toThrow();
    expect(await findings()).toEqual([]);
  });

  it("removes an item with its children, names what still points at it, and check reports it", async () => {
    await writeRecord(
      "debt/flaky-parser",
      "---\ntrigger: [plan]\nrefs: [release-1/010-alpha/020-built]\nstate: open\n---\n# Flaky\n",
    );
    const result = await run(["remove", "release-1/010-alpha", "--json"]);

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout).references).toEqual([
      {
        id: "debt/flaky-parser",
        key: "refs",
        target: "release-1/010-alpha/020-built",
      },
      {
        id: "release-1/020-beta",
        key: "blocked_by",
        target: "release-1/010-alpha",
      },
    ]);
    expect((await findings()).map(({ rule, id }) => [rule, id])).toEqual([
      ["unknown-ref", "debt/flaky-parser"],
      ["unknown-blocker", "release-1/020-beta"],
    ]);
  });

  it("names a pays of a removed debt, which check reports", async () => {
    await writeRecord(
      "release-1/020-beta/010-waiting",
      "---\ntype: story\npays: debt/flaky-parser\n---\n# W\n",
    );
    const result = await run(["remove", "debt/flaky-parser"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain(
      "release-1/020-beta/010-waiting pays → debt/flaky-parser",
    );
    expect((await findings()).map(({ rule, id }) => [rule, id])).toEqual([
      ["unknown-debt", "release-1/020-beta/010-waiting"],
    ]);
  });
});
