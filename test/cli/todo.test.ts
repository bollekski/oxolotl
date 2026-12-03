import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  contextFile,
  formerContextFile,
} from "../../src/cross-cutting/product.model/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over a copy of test/fixtures/basic, since todo add and
// todo done write into the work store.
let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
});

afterEach(async () => {
  await removeProject(project);
});

function run(cwd: string, args: string[], input = "") {
  const result = spawnSync("node", [cli, ...args], {
    cwd,
    input,
    encoding: "utf8",
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

function todo(id: string): Promise<string> {
  return readFile(join(project, "reqs", `${id}.md`), "utf8");
}

const minute = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

/** The local day `days` after today, as YYYY-MM-DD. */
function localDayIn(days: number): string {
  const day = new Date();
  day.setDate(day.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

describe("todo add", () => {
  it("writes todos/<slug>.md with title, source and created, creating todos/", async () => {
    await rm(join(project, "reqs/todos"), { recursive: true });

    const result = run(
      project,
      ["todo", "add", "-s", "spec 010-login"],
      "Größe der Übersicht prüfen\n\n- Breite messen\n- Höhe messen\n",
    );

    expect(result).toMatchObject({
      exitCode: 0,
      stdout: "added todos/groesse-der-uebersicht-pruefen\n",
    });
    const source = await todo("todos/groesse-der-uebersicht-pruefen");
    const created = /^created: (.*)$/m.exec(source)?.[1];
    expect(created).toMatch(minute);
    expect(source).toBe(
      `---\ntype: todo\nsource: spec 010-login\ncreated: ${created}\n---\n# Größe der Übersicht prüfen\n\n- Breite messen\n- Höhe messen\n`,
    );
  });

  it("writes --due and --when into the frontmatter", async () => {
    run(
      project,
      [
        "todo",
        "add",
        "-s",
        "user",
        "--due",
        "2027-01-15",
        "--when",
        "the API ships",
      ],
      "Call the API\n",
    );

    const source = await todo("todos/call-the-api");
    expect(source).toContain("due: 2027-01-15\nwhen: the API ships\n");
  });

  it("sets due to today plus 182 days for --when without --due", async () => {
    run(
      project,
      ["todo", "add", "-s", "user", "--when", "the API ships"],
      "Call the API\n",
    );

    expect(await todo("todos/call-the-api")).toContain(
      `due: ${localDayIn(182)}\nwhen: the API ships\n`,
    );
  });

  it("refuses an existing title, an empty work and a due that is no date with exit 1", () => {
    expect(
      run(project, ["todo", "add", "-s", "user"], "Todo without due\n")
        .exitCode,
    ).toBe(0);
    const again = run(
      project,
      ["todo", "add", "-s", "user"],
      "Todo without due\n",
    );
    expect(again.exitCode).toBe(1);
    expect(again.stderr).toMatch(/a todo with this title exists/);
    expect(run(project, ["todo", "add", "-s", "user"], "").exitCode).toBe(1);
    expect(
      run(
        project,
        ["todo", "add", "-s", "user", "--due", "2027-02-30"],
        "Late\n",
      ).exitCode,
    ).toBe(1);
  });

  it("prints the usage and exits 2 without -s", () => {
    const result = run(project, ["todo", "add"], "Work\n");
    expect(result.exitCode).toBe(2);
    expect(result.stderr).toMatch(/^Usage: /);
  });
});

describe("todo done", () => {
  it("sets done, after which next leaves the todo out", async () => {
    const result = run(project, ["todo", "done", "todos/010-plain"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toMatch(
      /^done todos\/010-plain: \d{4}-\d{2}-\d{2} \d{2}:\d{2}\n$/,
    );
    expect(await todo("todos/010-plain")).toMatch(
      /\ndone: \d{4}-\d{2}-\d{2} \d{2}:\d{2}\n---\n/,
    );
    const next = JSON.parse(run(project, ["next", "--json"]).stdout) as {
      items: { id: string }[];
    };
    expect(next.items.map((item) => item.id)).not.toContain("todos/010-plain");
  });

  it("exits 1 for an unknown id, a story and a todo that is done", () => {
    for (const id of [
      "todos/999-missing",
      "release-1/010-alpha/010-open",
      "todos/040-done",
    ]) {
      const result = run(project, ["todo", "done", id]);
      expect(result.exitCode, id).toBe(1);
      expect(result.stderr, id).toContain(id);
    }
  });
});

describe("todo list", () => {
  it("shows the open todos and marks the due ones", () => {
    expect(run(project, ["todo", "list"]).stdout).toBe(
      [
        "todos/010-plain: Todo without due",
        "DUE todos/020-due-past: Todo due in the past (due 2000-01-01)",
        "todos/030-due-future: Todo due in the future (due 2999-12-31)",
        "",
      ].join("\n"),
    );
  });

  it("shows the done todos too with --all", () => {
    expect(run(project, ["todo", "list", "--all"]).stdout).toContain(
      "todos/040-done: Done todo (done 2026-11-02)\n",
    );
  });

  describe("--root", () => {
    let root: string;

    beforeEach(async () => {
      root = await mkdtemp(join(tmpdir(), "oxolotl-root-"));
      await cp(join(project, "reqs"), join(root, "alpha/reqs"), {
        recursive: true,
      });
      await mkdir(join(root, "beta/reqs"), { recursive: true });
      for (const name of ["alpha", "beta"])
        await writeContextFile(join(root, name), settingsJson());
      await mkdir(join(root, "no-store"));
    });

    afterEach(async () => {
      await rm(root, { recursive: true, force: true });
    });

    it("shows the open todos of each project below the folder with its name", () => {
      expect(run(tmpdir(), ["todo", "list", "--root", root]).stdout).toBe(
        [
          "alpha",
          "  todos/010-plain: Todo without due",
          "  DUE todos/020-due-past: Todo due in the past (due 2000-01-01)",
          "  todos/030-due-future: Todo due in the future (due 2999-12-31)",
          "",
        ].join("\n"),
      );
    });

    it("names a project it cannot read on stderr and exits 1", async () => {
      await mkdir(join(root, "gamma/reqs/todos/nested"), { recursive: true });
      await writeContextFile(join(root, "gamma"), settingsJson());

      const result = run(tmpdir(), ["todo", "list", "--root", root]);

      expect(result.exitCode).toBe(1);
      expect(result.stdout).toMatch(/^alpha\n/);
      expect(result.stderr).toContain(join(root, "gamma"));
    });

    it("names a project whose ProjectContext file lies at the former place and exits 1", async () => {
      await mkdir(join(root, "gamma/reqs"), { recursive: true });
      await writeFile(join(root, "gamma", formerContextFile), settingsJson());

      const result = run(tmpdir(), ["todo", "list", "--root", root]);

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain(
        `git mv ${formerContextFile} ${contextFile}`,
      );
    });

    it("lists every project with a work store in the JSON", () => {
      const output = JSON.parse(
        run(tmpdir(), ["todo", "list", "--root", root, "--json"]).stdout,
      ) as { projects: { name: string; dir: string; todos: unknown[] }[] };
      expect(
        output.projects.map((p) => [p.name, p.dir, p.todos.length]),
      ).toEqual([
        ["alpha", join(root, "alpha"), 3],
        ["beta", join(root, "beta"), 0],
      ]);
    });
  });
});

describe("--json", () => {
  it("todo add prints the new todo", () => {
    const output = JSON.parse(
      run(
        project,
        ["todo", "add", "-s", "user", "--when", "later", "--json"],
        "Later work\n",
      ).stdout,
    );
    expect(output).toEqual({
      schemaVersion: 1,
      id: "todos/later-work",
      title: "Later work",
      source: "user",
      created: expect.stringMatching(minute),
      due: localDayIn(182),
      when: "later",
      done: null,
      dueNow: false,
    });
  });

  it("todo done prints the id and done", () => {
    expect(
      JSON.parse(
        run(project, ["todo", "done", "todos/010-plain", "--json"]).stdout,
      ),
    ).toEqual({
      schemaVersion: 1,
      id: "todos/010-plain",
      done: expect.stringMatching(minute),
    });
  });

  it("todo list prints the project with its open todos", () => {
    const output = JSON.parse(run(project, ["todo", "list", "--json"]).stdout);
    expect(output).toEqual({
      schemaVersion: 1,
      projects: [
        {
          name: expect.any(String),
          dir: expect.any(String),
          todos: [
            {
              id: "todos/010-plain",
              title: "Todo without due",
              source: "user",
              created: "2026-11-01",
              due: null,
              when: null,
              done: null,
              dueNow: false,
            },
            {
              id: "todos/020-due-past",
              title: "Todo due in the past",
              source: "user",
              created: "2026-11-01",
              due: "2000-01-01",
              when: null,
              done: null,
              dueNow: true,
            },
            {
              id: "todos/030-due-future",
              title: "Todo due in the future",
              source: "user",
              created: "2026-11-01",
              due: "2999-12-31",
              when: null,
              done: null,
              dueNow: false,
            },
          ],
        },
      ],
    });
  });
});
