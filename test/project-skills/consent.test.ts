import {
  link,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import {
  projectSkillService,
  skillLedger,
} from "../../src/host/project-skills/index.ts";
import type {
  SkillDecision,
  SkillStart,
} from "../../src/host/ui-facade.contract/index.ts";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";

const operator: SkillStart = {
  kind: "operator",
  agent: "claude",
  skill: "oxo-operator",
};
const operatorFile = ".claude/skills/oxo-operator/SKILL.md";
const personalFile = ".claude/skills/oxo-operator/notes.md";
const service = projectSkillService({
  agents: createBuiltinAgentCatalog(),
  pipelinesOf: () => {
    throw new Error("this session needs no pipeline");
  },
  defaultAgent: () => "claude",
});

let project: string;
beforeEach(async () => {
  project = await mkdtemp(join(tmpdir(), "skill-consent-"));
});
afterEach(async () => {
  await rm(project, { recursive: true, force: true });
});

function consent(answer: {
  kind: string;
}): Extract<SkillDecision, { kind: "skills-consent" }> {
  expect(answer.kind).toBe("skills-consent");
  return answer as Extract<SkillDecision, { kind: "skills-consent" }>;
}

async function install() {
  const { plan } = consent(await service.prepare(project, operator));
  expect(
    await service.prepare(project, operator, {
      plan,
      overwrite: [],
      skip: false,
    }),
  ).toEqual({ kind: "ready" });
}

it("lists every written path without writing or starting, then waits for the current plan", async () => {
  const preview = consent(await service.prepare(project, operator));
  expect(await readdir(project)).toEqual([]);
  expect(preview.action).toBe("install");
  expect(preview.files).toContainEqual({
    path: operatorFile,
    kind: "added",
    edited: false,
  });
  expect(preview.files).toContainEqual({
    path: skillLedger,
    kind: "added",
    edited: false,
  });
  await mkdir(join(project, dirname(operatorFile)), { recursive: true });
  await writeFile(join(project, operatorFile), "Personal operator\n");

  expect(
    await service.prepare(project, operator, {
      plan: preview.plan,
      overwrite: [],
      skip: false,
    }),
  ).toEqual({ kind: "skills-conflict", path: operatorFile });
  expect(await readdir(join(project, ".claude/skills"))).toEqual([
    "oxo-operator",
  ]);
  expect(await readFile(join(project, operatorFile), "utf8")).toBe(
    "Personal operator\n",
  );
});

it("marks edits, keeps them by default, and asks again when the contents change after the preview", async () => {
  await install();
  await writeFile(join(project, operatorFile), "First edit\n");
  const original = consent(await service.prepare(project, operator));
  expect(original.action).toBe("update");
  expect(original.files).toContainEqual({
    path: operatorFile,
    kind: "changed",
    edited: true,
  });

  await writeFile(join(project, operatorFile), "Second edit\n");
  const refreshed = consent(
    await service.prepare(project, operator, {
      plan: original.plan,
      overwrite: [operatorFile],
      skip: false,
    }),
  );
  expect(refreshed.plan).not.toBe(original.plan);
  expect(await readFile(join(project, operatorFile), "utf8")).toBe(
    "Second edit\n",
  );

  await service.prepare(project, operator, {
    plan: refreshed.plan,
    overwrite: [],
    skip: false,
  });
  expect(await readFile(join(project, operatorFile), "utf8")).toBe(
    "Second edit\n",
  );
  // The chosen path can also name an inode that a personal file links to.
  const personal = join(project, personalFile);
  await link(join(project, operatorFile), personal);
  await service.prepare(project, operator, {
    plan: refreshed.plan,
    overwrite: [operatorFile],
    skip: false,
  });
  expect(await service.prepare(project, operator)).toEqual({ kind: "ready" });
  expect(await readFile(personal, "utf8")).toBe("Second edit\n");
});

it("lists and removes only installed unchanged files, keeping personal files and edits", async () => {
  await install();
  await writeFile(join(project, operatorFile), "Edited operator\n");
  await writeFile(join(project, personalFile), "Personal notes\n");
  const preview = consent(await service.remove(project));
  expect(preview.action).toBe("remove");
  expect(preview.files.map(({ path }) => path)).not.toContain(operatorFile);
  expect(
    await service.remove(project, {
      plan: preview.plan,
      overwrite: [operatorFile, personalFile],
      skip: false,
    }),
  ).toEqual({ kind: "removed" });
  expect((await readdir(join(project, dirname(operatorFile)))).sort()).toEqual(
    [basename(operatorFile), basename(personalFile)].sort(),
  );
  expect(await readFile(join(project, operatorFile), "utf8")).toBe(
    "Edited operator\n",
  );
  expect(await readFile(join(project, personalFile), "utf8")).toBe(
    "Personal notes\n",
  );
});

it("prepares a new worktree only after confirmation and preserves a conflicting file there", async () => {
  const start = {
    kind: "session",
    agent: "claude",
    prompt: "/oxo-operator",
    worktree: true,
  } as const;
  const preview = consent(await service.prepare(project, start));
  expect(preview.files).toContainEqual({
    path: operatorFile,
    kind: "added",
    edited: false,
    worktree: true,
  });
  expect(await readdir(project)).toEqual([]);
  const prepared = await service.prepare(project, start, {
    plan: preview.plan,
    skip: false,
    overwrite: [],
  });
  if (prepared.kind !== "ready" || prepared.prepareWorktree === undefined)
    throw new Error("expected approved worktree setup");
  const checkout = join(project, "checkout");
  await mkdir(join(checkout, dirname(operatorFile)), { recursive: true });
  await writeFile(join(checkout, operatorFile), "Checkout's operator\n");
  await expect(prepared.prepareWorktree(checkout)).rejects.toThrow(
    operatorFile,
  );
  expect(await readFile(join(checkout, operatorFile), "utf8")).toBe(
    "Checkout's operator\n",
  );
});
