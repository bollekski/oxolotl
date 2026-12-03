import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { de } from "../../src/host/cli/texts/de.ts";
import { en } from "../../src/host/cli/texts/en.ts";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) with the locale variables of a user. vitest.config.ts
// pins them for every other test, so their snapshots stay English.
const project = fixtureProjects("basic", "broken");
const builtStory = "release-1/010-alpha/020-built";
const german = { LANG: "de_DE.UTF-8" };

type Locale = { LC_ALL?: string; LC_MESSAGES?: string; LANG?: string };

function run(cwd: string, locale: Locale, ...args: string[]): string {
  const env = { ...process.env, LC_ALL: "", LC_MESSAGES: "", LANG: "" };
  return spawnSync("node", [cli, ...args], {
    cwd,
    env: { ...env, ...locale },
    encoding: "utf8",
  }).stdout;
}

const readCommands: [name: string, fixture: string][] = [
  ["status", "basic"],
  ["next", "basic"],
  ["check", "broken"],
];

function englishSnapshot(command: string, fixture: string): Promise<string> {
  return readFile(
    join(import.meta.dirname, "__snapshots__", `${command}.${fixture}.txt`),
    "utf8",
  );
}

describe("with LANG=de_DE.UTF-8", () => {
  it.each(readCommands)("%s speaks German", async (command, fixture) => {
    await expect(run(project(fixture), german, command)).toMatchFileSnapshot(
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
      expect(run(dir, german, "built", builtStory, "--sha", "abcdef1")).toBe(
        `gebaut ${builtStory}: abcdef1\n`,
      );
    });

    it("verified speaks German", () => {
      expect(
        run(
          dir,
          german,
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

describe("without a German locale", () => {
  it.each([
    ["no locale", {}],
    ["LANG=fr_FR.UTF-8", { LANG: "fr_FR.UTF-8" }],
    ["LANG=C", { LANG: "C" }],
    [
      "LC_ALL=en_US.UTF-8 over LANG=de_DE.UTF-8",
      { LC_ALL: "en_US.UTF-8", ...german },
    ],
    [
      "LC_MESSAGES=en_GB over LANG=de_DE.UTF-8",
      { LC_MESSAGES: "en_GB", ...german },
    ],
  ])("speaks English with %s", async (_, locale: Locale) => {
    for (const [command, fixture] of readCommands) {
      expect(run(project(fixture), locale, command)).toBe(
        await englishSnapshot(command, fixture),
      );
    }
  });

  it("speaks German with LC_ALL=de_AT over LANG=en_US", () => {
    expect(
      run(project("basic"), { LC_ALL: "de_AT", LANG: "en_US.UTF-8" }, "status"),
    ).toBe(run(project("basic"), german, "status"));
  });
});

describe("--json", () => {
  it.each(readCommands)(
    "of %s is the same in German and English",
    (command, fixture) => {
      const english = run(project(fixture), {}, command, "--json");
      expect(JSON.parse(english)).toHaveProperty(
        "schemaVersion",
        expect.any(Number),
      );
      expect(run(project(fixture), german, command, "--json")).toBe(english);
    },
  );

  it.each([
    ["built", builtStory, "--sha", "abcdef1"],
    ["verified", builtStory, "--by", "v", "--sha", "abcdef1"],
  ])("of %s is the same in German and English", async (...args) => {
    const answers: string[] = [];
    for (const locale of [{}, german]) {
      const dir = await gitProject("basic");
      answers.push(run(dir, locale, ...args, "--json"));
      await removeProject(dir);
    }
    expect(answers[1]).toBe(answers[0]);
  });
});

describe("German texts", () => {
  it("have every key of the English texts and no other", () => {
    expect(keysOf(de)).toEqual(keysOf(en));
  });
});

/** The key paths of a text table, nested tables included, sorted. */
function keysOf(texts: object, prefix = ""): string[] {
  return Object.entries(texts)
    .flatMap(([key, value]) =>
      typeof value === "object" && value !== null
        ? keysOf(value, `${prefix}${key}.`)
        : [`${prefix}${key}`],
    )
    .sort();
}
