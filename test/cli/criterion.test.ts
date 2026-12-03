import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over a copy of test/fixtures/basic per test, since
// criterion writes into the work store.
const openStory = "release-1/010-alpha/010-open";
const unmetStory = "release-1/010-alpha/040-unmet";
const verifiedStory = "release-1/010-alpha/030-verified";

let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
});

afterEach(async () => {
  await removeProject(project);
});

function run(...args: string[]) {
  const result = spawnSync("node", [cli, ...args], {
    cwd: project,
    encoding: "utf8",
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

const pathOf = (id: string) => join(project, "reqs", `${id}.md`);
const source = (id: string) => readFile(pathOf(id), "utf8");

describe("criterion", () => {
  it("ticks an open criterion and writes the evidence line right below it", async () => {
    const before = await source(openStory);

    const result = run(
      "criterion",
      openStory,
      "2",
      "--evidence",
      "`b.test.ts` passes",
    );

    expect(result.stderr).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe(
      `ticked criterion 2 of ${openStory} with evidence\n`,
    );
    expect(await source(openStory)).toBe(
      before.replace(
        "- [ ] Second criterion\n",
        "- [x] Second criterion\n  - evidence: `b.test.ts` passes\n",
      ),
    );
  });

  it("replaces an unmet line in place and keeps every other byte", async () => {
    const before = await source(unmetStory);

    const result = run(
      "criterion",
      unmetStory,
      "2",
      "--evidence",
      "now rotates",
    );

    expect(result.exitCode).toBe(0);
    expect(await source(unmetStory)).toBe(
      before.replace(
        "- [ ] Refresh rotates the token\n  - unmet: refresh returns the old token\n",
        "- [x] Refresh rotates the token\n  - evidence: now rotates\n",
      ),
    );
  });

  it("opens a ticked criterion with unmet in place of its evidence", async () => {
    const before = await source(verifiedStory);

    const result = run(
      "criterion",
      verifiedStory,
      "1",
      "--unmet",
      "token never expires",
    );

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe(
      `opened criterion 1 of ${verifiedStory} with unmet\n`,
    );
    expect(await source(verifiedStory)).toBe(
      before.replace(
        "- [x] Token expires\n  - evidence: `auth/token_test.go` TestExpiredToken\n",
        "- [ ] Token expires\n  - unmet: token never expires\n",
      ),
    );
  });

  it("keeps a ticked X and writes n/a, leaving the checkbox inside a fence alone", async () => {
    const before = await source(verifiedStory);

    const result = run(
      "criterion",
      verifiedStory,
      "2",
      "--na",
      "audit log dropped by ADR-0001",
    );

    expect(result.exitCode).toBe(0);
    expect(await source(verifiedStory)).toBe(
      before.replace(
        "  - n/a: audit log dropped\n",
        "  - n/a: audit log dropped by ADR-0001\n",
      ),
    );
  });

  it("leaves exactly one verdict line and keeps other lines below the criterion", async () => {
    await writeFile(
      pathOf(openStory),
      "---\ntype: story\n---\n# Story\n\n- [ ] One\n  - unmet: first\n  - note: kept\n    - evidence: second\n- [ ] Two\n",
    );

    expect(
      run("criterion", openStory, "1", "--evidence", "done").exitCode,
    ).toBe(0);

    expect(await source(openStory)).toBe(
      "---\ntype: story\n---\n# Story\n\n- [x] One\n  - evidence: done\n  - note: kept\n- [ ] Two\n",
    );
  });

  it("keeps CRLF line endings and a file without a final newline", async () => {
    await writeFile(
      pathOf(openStory),
      "---\r\ntype: story\r\n---\r\n# Story\r\n\r\n- [ ] One",
    );

    expect(
      run("criterion", openStory, "1", "--evidence", "done").exitCode,
    ).toBe(0);

    expect(await source(openStory)).toBe(
      "---\r\ntype: story\r\n---\r\n# Story\r\n\r\n- [x] One\r\n  - evidence: done",
    );
  });

  it("changes nothing on a criterion with an overruled line, exits 1 and says so", async () => {
    await writeFile(
      pathOf(openStory),
      "---\ntype: story\n---\n# Story\n\n- [x] One\n  - unmet: missing\n  - overruled: anna 2026-11-30 good enough\n",
    );
    const before = await source(openStory);

    const result = run("criterion", openStory, "1", "--unmet", "still missing");

    expect(result.exitCode).toBe(1);
    expect(result.stderr).toMatch(/overruled/);
    expect(await source(openStory)).toBe(before);
  });

  it("answers with --json", async () => {
    const result = run(
      "criterion",
      openStory,
      "1",
      "--evidence",
      "proof",
      "--json",
    );
    expect(result.exitCode).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/criterion.json",
    );
  });

  it.each([
    [[openStory, "3", "--evidence", "x"], /no criterion 3.*from 1 to 2/],
    [[openStory, "0", "--evidence", "x"], /no whole number from 1/],
    [[openStory, "1", "--evidence", " "], /empty or spans lines/],
    [["todos/010-plain", "1", "--evidence", "x"], /todo; only a story or bug/],
    [
      ["debt/flaky-parser", "1", "--evidence", "x"],
      /debt; only a story or bug/,
    ],
    [
      ["release-1/999-missing", "1", "--evidence", "x"],
      /release-1\/999-missing.*oxo status/,
    ],
  ])("refuses %j, exits 1 and writes nothing", async (args, reason) => {
    const before = await source(openStory);
    const result = run("criterion", ...args);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toMatch(reason);
    expect(await source(openStory)).toBe(before);
  });

  it.each([
    [[openStory, "1"]],
    [[openStory, "1", "--evidence", "x", "--unmet", "y"]],
    [[openStory, "--evidence", "x"]],
  ])("needs the id, the number and exactly one line: %j", (args) => {
    expect(run("criterion", ...args).exitCode).toBe(2);
  });
});
