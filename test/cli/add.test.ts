import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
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

function tree(): string {
  return spawnSync("git", ["status", "--porcelain", "--untracked-files=all"], {
    cwd: project,
    encoding: "utf8",
  }).stdout;
}

/** The findings check reports for one id. */
async function findingsOf(id: string): Promise<unknown[]> {
  const result = await run(["check", "--json"]);
  const { findings } = JSON.parse(result.stdout) as {
    findings: { id: string }[];
  };
  return findings.filter((finding) => finding.id === id);
}

describe("add", () => {
  it.each([
    ["epic", "release-2", [], "release-2"],
    ["feature", "040-delta", ["--parent", "release-1"], "release-1/040-delta"],
    [
      "story",
      "080-new",
      ["--parent", "release-1/010-alpha"],
      "release-1/010-alpha/080-new",
    ],
    ["story", "solo", [], "solo"],
  ])("adds a %s %s and names its id", async (type, name, parent, id) => {
    const result = await run(
      ["add", type, name, ...parent, "--json"],
      "Neuer Eintrag\n\nText darunter\n",
    );

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id,
      type,
    });
    expect(await findingsOf(id)).toEqual([]);
  });

  it("writes title, text, blocked_by, refs and disposition", async () => {
    const result = await run(
      [
        "add",
        "story",
        "080-refresh",
        "--parent",
        "release-1/010-alpha",
        "--blocked-by",
        "release-1/010-alpha/010-open",
        "--blocked-by",
        "release-1/020-beta",
        "--refs",
        "docs/brief.md",
        "--refs",
        "ADR-0001",
        "--disposition",
        "ready-for-agent",
      ],
      "Token erneuern\n\n## Acceptance criteria\n- [ ] Das Token wird erneuert\n\n",
    );

    expect(result).toMatchObject({
      exitCode: 0,
      stdout: "added release-1/010-alpha/080-refresh\n",
    });
    expect(await record("release-1/010-alpha/080-refresh")).toBe(
      [
        "---",
        "type: story",
        "blocked_by: [release-1/010-alpha/010-open, release-1/020-beta]",
        "refs: [docs/brief.md, ADR-0001]",
        "disposition: ready-for-agent",
        "---",
        "# Token erneuern",
        "",
        "## Acceptance criteria",
        "- [ ] Das Token wird erneuert",
        "",
      ].join("\n"),
    );
    expect(await findingsOf("release-1/010-alpha/080-refresh")).toEqual([]);
  });

  it("adds a debt with trigger, paths, area, refs and size", async () => {
    const result = await run(
      [
        "add",
        "debt",
        "slow-io",
        "--trigger",
        "read",
        "--trigger",
        "plan",
        "--paths",
        "src/io/**",
        "--area",
        "code",
        "--refs",
        "release-1/010-alpha",
        "--size",
        "S",
        "--json",
      ],
      "Langsames IO\n\n## Damage\nJeder Lauf wartet.\n",
    );

    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id: "debt/slow-io",
      type: "debt",
    });
    expect(await record("debt/slow-io")).toBe(
      [
        "---",
        "area: code",
        "trigger: [read, plan]",
        "paths: [src/io/**]",
        "refs: [release-1/010-alpha]",
        "size: S",
        "state: open",
        "---",
        "# Langsames IO",
        "",
        "## Damage",
        "Jeder Lauf wartet.",
        "",
      ].join("\n"),
    );
    expect(await findingsOf("debt/slow-io")).toEqual([]);
  });

  it("puts a bug without parent into the top-level bugs/", async () => {
    const result = await run(
      ["add", "bug", "010-crash", "--json"],
      "Absturz\n",
    );

    expect(JSON.parse(result.stdout)).toMatchObject({ id: "bugs/010-crash" });
    expect(await record("bugs/010-crash")).toContain("type: bug\n");
    expect(await findingsOf("bugs/010-crash")).toEqual([]);
  });

  it("puts a bug with a parent into the parent's bugs/", async () => {
    const result = await run(
      [
        "add",
        "bug",
        "030-hang",
        "--parent",
        "release-1/010-alpha/010-open",
        "--json",
      ],
      "Hänger\n",
    );

    expect(JSON.parse(result.stdout)).toMatchObject({
      id: "release-1/010-alpha/010-open/bugs/030-hang",
    });
    expect(
      await findingsOf("release-1/010-alpha/010-open/bugs/030-hang"),
    ).toEqual([]);
  });

  it.each([
    [
      "a parent that does not exist",
      ["add", "story", "x", "--parent", "release-1/nope"],
      /release-1\/nope: the work store holds no item with this id, nothing written\. Pass an id that status lists/,
    ],
    [
      "a story below a story",
      ["add", "story", "x", "--parent", "release-1/010-alpha/010-open"],
      /A story cannot lie below the story release-1\/010-alpha\/010-open, nothing written\. Give an item of type epic or feature as parent\./,
    ],
    [
      "a bug below a todo",
      ["add", "bug", "x", "--parent", "todos/010-plain"],
      /A bug cannot lie below the todo todos\/010-plain, nothing written\. Give an item of type epic, feature or story as parent\./,
    ],
    [
      "an id already taken",
      ["add", "story", "010-open", "--parent", "release-1/010-alpha"],
      /release-1\/010-alpha\/010-open is taken: .* Give another name\. Nothing written\./,
    ],
    [
      "a name with a leading dash",
      ["add", "story", "--", "-login"],
      /leading dash/,
    ],
    [
      "a name with a slash",
      ["add", "story", "a/b"],
      /"a\/b" is no name\. Give one segment of an id/,
    ],
    [
      "an unknown blocker",
      ["add", "story", "x", "--blocked-by", "release-1/nope"],
      /blocked_by names release-1\/nope, which the work store does not list, nothing written/,
    ],
    [
      "an unknown ref",
      ["add", "story", "x", "--refs", "docs/missing.md"],
      /refs names docs\/missing\.md, which points to no document and no decision, nothing written/,
    ],
    [
      "a debt without trigger",
      ["add", "debt", "x"],
      /A debt needs a trigger.*nothing written\. Pass --trigger\./,
    ],
    [
      "a read debt without paths",
      ["add", "debt", "x", "--trigger", "read"],
      /Trigger read needs the globs.*Pass --paths, or drop read\./,
    ],
    [
      "a debt with a parent",
      ["add", "debt", "x", "--trigger", "plan", "--parent", "release-1"],
      /A debt carries no --parent\. Drop them, or add another type\./,
    ],
    [
      "a todo",
      ["add", "todo", "x"],
      /The type "todo" is unknown\. Give one of epic, feature, story, bug, debt; a todo comes from todo add\./,
    ],
  ])(
    "refuses %s: writes nothing, names reason and next step",
    async (_, args, message) => {
      const before = tree();

      await expect(run(args, "Titel\n")).rejects.toThrow(message);
      expect(tree()).toBe(before);
    },
  );

  it("refuses a body that check would find fault with and writes nothing", async () => {
    const before = tree();
    const criteria = Array.from(
      { length: 11 },
      (_, index) => `- [ ] Kriterium ${index + 1}`,
    );

    const refusal = run(
      ["add", "story", "080-big", "--parent", "release-1/010-alpha"],
      `Zu groß\n\n${criteria.join("\n")}\n`,
    );

    await expect(refusal).rejects.toThrow(
      "release-1/010-alpha/080-big would carry findings of check, nothing written:",
    );
    await expect(refusal).rejects.toThrow("too-many-criteria");
    expect(tree()).toBe(before);
  });

  it("exits 2 with the usage without a name", async () => {
    const result = await run(["add", "story"], "Titel\n");

    expect(result.exitCode).toBe(2);
    expect(result.stderr).toContain("Usage: oxo add <type> <name>");
  });
});
