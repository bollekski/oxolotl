import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cliName, name } from "../../src/cross-cutting/product.model/index.ts";
import {
  cli,
  gitProject,
  projectBinPath,
  removeProject,
  stubAgentDiscovery,
} from "../cli/project.ts";
import { checkSkill, checkSkillCommands, commandsOf } from "./skill-text.ts";

// skills/oxolotl/SKILL.md cannot import product.model, so this test compares it with the model
// and with the commands the built CLI (test/build-cli.ts) lists in its usage.
const root = join(import.meta.dirname, "../..");
const skill = readFileSync(join(root, "skills/oxolotl/SKILL.md"), "utf8");

function usage(): string {
  const result = spawnSync("node", [cli], { encoding: "utf8" });
  if (result.error !== undefined || result.status !== 2) {
    throw new Error(
      `${cli} without arguments exited ${result.status} (${result.error?.message ?? "no spawn error"}); run npm run build and check that it prints its usage.`,
    );
  }
  return result.stdout + result.stderr;
}

const known = { name, cliName, commands: commandsOf(usage(), cliName) };

describe("guided project skills", () => {
  it("installs the operator skills with valid oxo commands", async () => {
    const project = await gitProject();
    try {
      await stubAgentDiscovery(project);
      const result = spawnSync(process.execPath, [cli, "init"], {
        cwd: project,
        encoding: "utf8",
        env: { ...process.env, PATH: projectBinPath(project) },
      });
      expect(result.status, result.stderr).toBe(0);
      for (const name of ["oxo-setup", "oxo-operator", "oxo-stage"]) {
        const folder = join(project, ".claude/skills", name);
        const skillFile = await readFile(join(folder, "SKILL.md"), "utf8");
        expect(skillFile).toMatch(new RegExp(`^---\\nname: ${name}\\n`));
        for (const file of await readdir(folder)) {
          if (!file.endsWith(".md")) continue;
          const text = await readFile(join(folder, file), "utf8");
          expect(checkSkillCommands(text, known), join(folder, file)).toEqual(
            [],
          );
        }
      }
    } finally {
      await removeProject(project);
    }
  });
});

describe("skills/oxolotl/SKILL.md", () => {
  it("reads the commands from the usage", () => {
    expect(known.commands).toEqual([
      "init",
      "skills remove",
      "status",
      "next",
      "check",
      "evolve",
      "companion",
      "messages",
      "debts",
      "show",
      "criterion",
      "built",
      "verified",
      "changes",
      "add",
      "edit",
      "set",
      "unset",
      "move",
      "remove",
      "todo add",
      "todo done",
      "todo list",
      "run start",
      "run merge",
      "run advance",
      "run ready",
      "run dispatch",
      "run wait",
      "run complete",
      "run fail",
      "run point",
      "run wait-hooks",
      "run hook-result",
      "run actions",
      "run points",
      "run ask",
      "run needs-user",
      "run answer",
      "run defer",
      "run finish",
      "ui",
      "migrate",
    ]);
  });

  it("names only commands and the product name the CLI knows", () => {
    expect(checkSkill(skill, known)).toEqual([]);
  });

  it("rejects a command the CLI does not know", () => {
    const text = "---\nname: oxolotl\n---\nRun `oxo frobnicate --json`.\n";
    expect(checkSkill(text, known)).toEqual([
      'line 4: "oxo frobnicate" names a command that "oxo --help" does not list',
    ]);
  });

  it("rejects a subcommand the CLI does not know", () => {
    const text = "---\nname: oxolotl\n---\nRun `oxo todo frobnicate --json`.\n";
    expect(checkSkill(text, known)).toEqual([
      'line 4: "oxo todo frobnicate" names a command that "oxo --help" does not list',
    ]);
  });

  it("rejects another product name in a command", () => {
    const text = "---\nname: oxolotl\n---\n```sh\nanvilo status --json\n```\n";
    expect(checkSkill(text, known)).toEqual([
      'line 5: "anvilo status" calls "anvilo", product.model says cliName "oxo"',
    ]);
  });

  it("rejects another product name as the skill name", () => {
    const text = "---\nname: anvilo\n---\nRun `oxo status`.\n";
    expect(checkSkill(text, known)).toEqual([
      'line 2: skill name is "anvilo", product.model says name "oxolotl"',
    ]);
  });
});
