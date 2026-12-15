import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  applyProjectSkills,
  installedSkillPaths,
  planProjectSkills,
  skillLedger,
} from "../../src/host/project-skills/index.ts";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";

vi.mock("node:path", () => import("../windows-path.ts"));

const agents = [createBuiltinAgentCatalog().agentSkills("claude")];
const operatorFile = ".claude/skills/oxo-operator/SKILL.md";

let project: string;
beforeEach(async () => {
  project = await mkdtemp(join(tmpdir(), "skills-windows-"));
});
afterEach(async () => {
  await rm(project, { recursive: true, force: true });
});

async function install() {
  const plan = await planProjectSkills(project, agents, "install");
  return applyProjectSkills(project, plan);
}

const ledger = () => readFile(join(project, skillLedger), "utf8");

it("records installed skills with / on Windows and finds them again", async () => {
  expect((await install()).written).toContain(operatorFile);
  expect(Object.keys(JSON.parse(await ledger()))).toContain(operatorFile);
  expect(await ledger()).not.toContain("\\");

  expect((await planProjectSkills(project, agents, "install")).changes).toEqual(
    [],
  );
  expect(await installedSkillPaths(project)).toContain(operatorFile);
});

it("reads records an earlier version wrote with backslashes", async () => {
  await install();
  const records = Object.entries(JSON.parse(await ledger()));
  await writeFile(
    join(project, skillLedger),
    JSON.stringify(
      Object.fromEntries(
        records.map(([path, hash]) => [path.replaceAll("/", "\\"), hash]),
      ),
    ),
  );

  expect((await planProjectSkills(project, agents, "install")).changes).toEqual(
    [],
  );
  expect(await installedSkillPaths(project)).toContain(operatorFile);
});
