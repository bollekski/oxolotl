import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { invokeCli } from "./invoke.ts";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over a fixture project, the highest seam of the work core.
const project = fixtureProjects("basic");

function status(fixture: string, ...options: string[]): string {
  return execFileSync("node", [cli, "status", ...options], {
    cwd: project(fixture),
    encoding: "utf8",
  });
}

describe("status --json", () => {
  it("matches the snapshot of schema version 3", async () => {
    await expect(status("basic", "--json")).toMatchFileSnapshot(
      "__snapshots__/status.basic.json",
    );
  });
});

async function output(dir: string, args: string[], input?: string) {
  const result = await invokeCli(dir, args, input);
  expect(result.exitCode, result.stderr).toBe(0);
  return result.stdout;
}

describe("status after adding work to a delivered blocker", () => {
  it.each([
    ["story", "built"],
    ["bug", "verified"],
    ["story", "legacy"],
  ] as const)(
    "keeps the dependent free after adding a %s to a %s blocker",
    async (type, delivery) => {
      const dir = await gitProject("basic");
      const run = (args: string[], input?: string) => output(dir, args, input);
      const readStatus = async () => {
        const { items } = JSON.parse(await run(["status", "--json"])) as {
          items: { id: string; blocked: string[]; delivery: string | null }[];
        };
        return Object.fromEntries(items.map((item) => [item.id, item]));
      };
      const showBlocker = async () =>
        JSON.parse(await run(["show", "blocker", "--json"]));

      try {
        const reqs = join(dir, "reqs");
        await mkdir(join(reqs, "blocker"));
        const initialFacts = {
          built: "",
          verified: "review: required\nbuilt: abcdef1\n",
          legacy: "built: abcdef1\n",
        }[delivery];
        await Promise.all([
          writeFile(
            join(reqs, "blocker.md"),
            "---\ntype: feature\n---\n# Blocker\n",
          ),
          writeFile(
            join(reqs, "dependent.md"),
            "---\ntype: feature\nblocked_by: [blocker]\n---\n# Dependent\n",
          ),
          writeFile(
            join(reqs, "blocker/initial.md"),
            `---\ntype: story\n${initialFacts}---\n# Initial work\n`,
          ),
        ]);
        if (delivery !== "legacy") {
          expect((await readStatus()).dependent?.blocked).toEqual(["blocker"]);
          if (delivery === "built")
            await run(["built", "blocker/initial", "--sha", "abcdef1"]);
          else
            await run([
              "verified",
              "blocker/initial",
              "--sha",
              "abcdef1",
              "--by",
              "reviewer",
            ]);
          expect((await showBlocker()).firstDelivered).toBe(true);
        }
        expect((await readStatus()).dependent?.blocked).toEqual([]);

        const { id } = JSON.parse(
          await run(
            ["add", type, "follow-up", "--parent", "blocker", "--json"],
            "Follow-up work\n",
          ),
        );
        const after = await readStatus();
        expect(after.dependent?.blocked).toEqual([]);
        expect(after[id]?.delivery).toBe("open");
        expect((await showBlocker()).firstDelivered).toBe(true);
      } finally {
        await removeProject(dir);
      }
    },
    20_000,
  );
});

describe("adding or moving work next to a legacy delivered blocker", () => {
  async function legacyProject() {
    const dir = await gitProject("basic");
    const reqs = join(dir, "reqs");
    await Promise.all([
      mkdir(join(reqs, "blocker")),
      mkdir(join(reqs, "other")),
    ]);
    await Promise.all([
      writeFile(
        join(reqs, "blocker.md"),
        "---\ntype: feature\n---\n# Blocker\n",
      ),
      writeFile(join(reqs, "other.md"), "---\ntype: feature\n---\n# Other\n"),
      writeFile(
        join(reqs, "dependent.md"),
        "---\ntype: feature\nblocked_by: [blocker]\n---\n# Dependent\n",
      ),
      writeFile(
        join(reqs, "blocker/initial.md"),
        "---\ntype: story\nbuilt: abcdef1\n---\n# Initial work\n",
      ),
      writeFile(join(reqs, "other/stray.md"), "---\ntype: bug\n---\n# Stray\n"),
    ]);
    const run = (args: string[], input?: string) => output(dir, args, input);
    const dependentBlockers = async () =>
      (
        JSON.parse(await run(["status", "--json"])) as {
          items: { id: string; blocked: string[] }[];
        }
      ).items.find((item) => item.id === "dependent")?.blocked;
    const firstDelivered = async () =>
      JSON.parse(await run(["show", "blocker", "--json"])).firstDelivered;
    return { dir, run, dependentBlockers, firstDelivered };
  }

  it("writes nothing when check refuses the added unit", async () => {
    const { dir, run, firstDelivered } = await legacyProject();
    try {
      const criteria = Array.from({ length: 11 }, (_, n) => `- [ ] c${n}`);
      await expect(
        run(
          ["add", "story", "big", "--parent", "blocker", "--json"],
          ["Too many criteria", ...criteria, ""].join("\n"),
        ),
      ).rejects.toThrow(/nothing written/);
      expect(await firstDelivered()).toBeUndefined();
    } finally {
      await removeProject(dir);
    }
  }, 20_000);

  it.each([
    ["--parent", ["move", "other/stray", "--parent", "blocker", "--json"]],
    ["a new id", ["move", "other/stray", "blocker/stray", "--json"]],
  ] as const)(
    "keeps the dependent free after moving open work under the blocker by %s",
    async (_, move) => {
      const { dir, run, dependentBlockers, firstDelivered } =
        await legacyProject();
      try {
        expect(await dependentBlockers()).toEqual([]);
        await run([...move]);
        expect(await dependentBlockers()).toEqual([]);
        expect(await firstDelivered()).toBe(true);
      } finally {
        await removeProject(dir);
      }
    },
    20_000,
  );
});

describe("status", () => {
  it("prints the tree indented, with delivery per unit", async () => {
    await expect(status("basic")).toMatchFileSnapshot(
      "__snapshots__/status.basic.txt",
    );
  });

  it("fails with the path when the project has no work store", async () => {
    const empty = await gitProject();
    await writeContextFile(empty, settingsJson());
    try {
      expect(() =>
        execFileSync("node", [cli, "status"], {
          cwd: empty,
          encoding: "utf8",
          stdio: "pipe",
        }),
      ).toThrow(/No work store at .*[\\/]reqs\./);
    } finally {
      await removeProject(empty);
    }
  });
});

describe("status over a malformed todo", () => {
  let empty: string;

  beforeEach(async () => {
    empty = await gitProject();
    await writeContextFile(empty, settingsJson());
  });

  afterEach(async () => {
    await removeProject(empty);
  });

  async function statusOver(path: string, content: string) {
    await mkdir(join(empty, path, ".."), { recursive: true });
    await writeFile(join(empty, path), content);
    return () =>
      execFileSync("node", [cli, "status"], {
        cwd: empty,
        encoding: "utf8",
        stdio: "pipe",
      });
  }

  it("fails on a todo outside reqs/todos/", async () => {
    const run = await statusOver(
      "reqs/stray.md",
      "---\ntype: todo\nstatus: todo\n---\n# Stray\n",
    );
    expect(run).toThrow(/stray\.md: a todo lies only in reqs\/todos\//);
  });

  it("fails on a due that is no calendar date", async () => {
    const run = await statusOver(
      "reqs/todos/010-late.md",
      "---\ntype: todo\nstatus: todo\ndue: 2026-13-45\n---\n# Late\n",
    );
    expect(run).toThrow(/due is "2026-13-45"/);
  });
});
