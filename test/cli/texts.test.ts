import { spawnSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { de } from "../../src/host/cli/texts/de.ts";
import { en, textsFor } from "../../src/host/cli/texts/index.ts";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) with the locale variables of a user. vitest.config.ts
// pins them for every other test, so their snapshots stay English.
const project = fixtureProjects("basic", "broken");
const builtStory = "release-1/010-alpha/020-built";
const german = { LANG: "de_DE.UTF-8" };

function germanOutput(cwd: string, ...args: string[]): string {
  const result = spawnSync("node", [cli, ...args], {
    cwd,
    env: { ...process.env, LC_ALL: "", LC_MESSAGES: "", ...german },
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  expect(result.status, result.stderr).toBe(args[0] === "check" ? 1 : 0);
  return result.stdout;
}

const readCommands: [name: string, fixture: string][] = [
  ["status", "basic"],
  ["next", "basic"],
  ["check", "broken"],
];

describe("with LANG=de_DE.UTF-8", () => {
  it.each(readCommands)("%s speaks German", async (command, fixture) => {
    await expect(germanOutput(project(fixture), command)).toMatchFileSnapshot(
      `__snapshots__/${command}.${fixture}.de.txt`,
    );
  });

  describe("built and verified", () => {
    let dir: string;
    beforeEach(async () => {
      dir = await gitProject("basic");
    });
    afterEach(async () => {
      await removeProject(dir);
    });

    it("built speaks German", () => {
      expect(germanOutput(dir, "built", builtStory, "--sha", "abcdef1")).toBe(
        `gebaut ${builtStory}: abcdef1\n`,
      );
    });

    it("verified speaks German", () => {
      expect(
        germanOutput(
          dir,
          "verified",
          builtStory,
          "--by",
          "v",
          "--sha",
          "abcdef1",
        ),
      ).toBe(`geprüft ${builtStory}: abcdef1 von v\n`);
    });
  });
});

describe("textsFor", () => {
  it.each([
    [{}, en],
    [{ LANG: "fr_FR.UTF-8" }, en],
    [{ LANG: "C" }, en],
    [{ LC_ALL: "en_US.UTF-8", ...german }, en],
    [{ LC_MESSAGES: "en_GB", ...german }, en],
    [{ LC_ALL: "de_AT", LC_MESSAGES: "en_GB", LANG: "en_US.UTF-8" }, de],
  ])("selects the message language for %j", (locale, expected) => {
    expect(textsFor(locale)).toBe(expected);
  });
});

// The English CLI tests check the same snapshots.
describe("--json with a German locale", () => {
  it.each(readCommands)("%s keeps its JSON", async (command, fixture) => {
    await expect(
      germanOutput(project(fixture), command, "--json"),
    ).toMatchFileSnapshot(`__snapshots__/${command}.${fixture}.json`);
  });

  it.each([
    ["built", builtStory, "--sha", "abcdef1"],
    ["verified", builtStory, "--by", "verifier-agent", "--sha", "abcdef1"],
  ])("%s keeps its JSON", async (command, ...args) => {
    const dir = await gitProject("basic");
    try {
      await expect(
        germanOutput(dir, command, ...args, "--json"),
      ).toMatchFileSnapshot(`__snapshots__/${command}.json`);
    } finally {
      await removeProject(dir);
    }
  });
});
