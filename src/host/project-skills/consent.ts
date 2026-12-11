import type {
  AgentCatalog,
  AgentSkills,
} from "../../logic/agent-catalog.contract/index.ts";
import {
  everyStep,
  type Pipelines,
  type RunRequest,
} from "../../logic/pipeline.contract/index.ts";
import type {
  SkillConfirmation,
  SkillDecision,
  SkillPath,
  SkillPreparation,
  SkillService,
  SkillStart,
} from "../ui-facade.contract/index.ts";
import {
  applyProjectSkills,
  bundledSkillNames,
  freshSkillPaths,
  hasBundledSkill,
  installedSkillPaths,
  ledgerChange,
  planProjectSkills,
  type SkillChanges,
  skillLedger,
  skillPlanId,
} from "./bundle.ts";
import { digest, SkillConflict } from "./files.ts";

type SkillHost = {
  agents: AgentCatalog;
  defaultAgent(project: string): string;
  pipelinesOf(project: string): Pipelines;
};

export function projectSkillService(host: SkillHost): SkillService {
  return {
    prepare: (project, start, choice) => prepare(host, project, start, choice),
    async list(project) {
      try {
        return { kind: "skills", paths: await installedSkillPaths(project) };
      } catch (error) {
        return { kind: "error", cause: message(error) };
      }
    },
    async remove(project, choice) {
      try {
        const plan = await planProjectSkills(project, [], "remove");
        const files = entriesOf(plan).filter(({ edited }) => !edited);
        if (files.length === 0) return { kind: "removed" };
        const preview = decision(project, "remove", plan, files, false);
        if (choice?.plan !== preview.plan) return preview;
        await applyProjectSkills(project, plan);
        return { kind: "removed" };
      } catch (error) {
        return { kind: "error", cause: message(error) };
      }
    },
  };
}

async function prepare(
  host: SkillHost,
  project: string,
  start: SkillStart,
  choice: SkillConfirmation | undefined,
): Promise<SkillPreparation> {
  const agents = await startAgents(host, project, start);
  if (agents.length === 0) return { kind: "ready" };
  const worktree =
    start.kind === "run"
      ? start.request.worktree
      : start.kind === "session" && start.worktree;
  try {
    const plan = await planProjectSkills(project, agents, "install");
    const fresh = worktree ? await freshSkillPaths(agents) : [];
    const files = entriesOf(plan);
    files.push(
      ...fresh.map(
        (path): SkillPath => ({
          path,
          kind: "added",
          edited: false,
          worktree: true,
        }),
      ),
    );
    if (files.length === 0) return { kind: "ready" };

    const canSkip =
      !worktree && plan.installed && canStartWithInstalledSkills(start, files);
    const preview = decision(
      project,
      plan.installed ? "update" : "install",
      plan,
      files,
      canSkip,
    );
    if (choice?.plan !== preview.plan || (choice.skip && !canSkip))
      return preview;
    if (!choice.skip) await applyProjectSkills(project, plan, choice.overwrite);

    return worktree
      ? {
          kind: "ready",
          prepareWorktree: (path) => prepareCheckout(path, agents, fresh),
        }
      : { kind: "ready" };
  } catch (error) {
    if (error instanceof SkillConflict)
      return { kind: "skills-conflict", path: error.path };
    throw error;
  }
}

function canStartWithInstalledSkills(
  start: SkillStart,
  files: SkillPath[],
): boolean {
  const missing = files.filter(
    ({ kind, path }) => kind === "added" && path.endsWith("/SKILL.md"),
  );
  if (start.kind === "run") return missing.length === 0;
  if (start.kind === "operator")
    return !missing.some(({ path }) =>
      path.endsWith(`/${start.skill.replace(/^[/$]/, "")}/SKILL.md`),
    );
  const names = mentionedSkills(start.prompt);
  return !missing.some(({ path }) =>
    [...names].some((skill) => path.endsWith(`/${skill}/SKILL.md`)),
  );
}

async function prepareCheckout(
  path: string,
  agents: AgentSkills[],
  fresh: string[],
): Promise<void> {
  const plan = await planProjectSkills(path, agents, "install");
  for (const change of plan.changes) {
    if (change.after === null || !fresh.includes(change.path) || change.edited)
      throw new SkillConflict(change.path);
  }
  await applyProjectSkills(path, plan);
}

function entriesOf(plan: SkillChanges): SkillPath[] {
  return plan.changes.map(({ path, before, after, edited }) => ({
    path,
    kind: after === null ? "deleted" : before === null ? "added" : "changed",
    edited,
  }));
}

function decision(
  project: string,
  action: "remove" | "install" | "update",
  plan: SkillChanges,
  files: SkillPath[],
  canSkip: boolean,
): Extract<SkillDecision, { kind: "skills-consent" }> {
  const paths = new Set(
    files.filter(({ worktree }) => !worktree).map(({ path }) => path),
  );
  const ledger = ledgerChange(
    plan,
    plan.changes.filter(({ path }) => paths.has(path)),
  );
  if (ledger !== null)
    files.push({ path: skillLedger, kind: ledger, edited: false });
  if (files.some(({ worktree }) => worktree))
    files.push({
      path: skillLedger,
      kind: "added",
      edited: false,
      worktree: true,
    });
  return {
    kind: "skills-consent",
    action,
    plan: digest(JSON.stringify([project, action, skillPlanId(plan), files])),
    files,
    canSkip,
  };
}

async function startAgents(
  host: SkillHost,
  project: string,
  start: SkillStart,
): Promise<AgentSkills[]> {
  switch (start.kind) {
    case "operator":
      return (await hasBundledSkill(start.skill))
        ? [host.agents.agentSkills(start.agent)]
        : [];
    case "session": {
      const mentions = mentionedSkills(start.prompt);
      return (await bundledSkillNames()).some((name) => mentions.has(name))
        ? [host.agents.agentSkills(start.agent)]
        : [];
    }
    case "run":
      return runAgents(
        host.agents,
        host.defaultAgent(project),
        host.pipelinesOf(project),
        start.request,
      );
  }
}

function mentionedSkills(prompt: string): Set<string> {
  return new Set(
    [...prompt.matchAll(/(?:^|[\s`("'[])[$/]([\w-]+)(?![\w-])/g)].flatMap(
      (match) => (match[1] === undefined ? [] : [match[1]]),
    ),
  );
}

async function runAgents(
  agents: AgentCatalog,
  fallback: string,
  pipelines: Pipelines,
  { pipeline, coordinator, setups, items, max, only }: RunRequest,
): Promise<AgentSkills[]> {
  const definition = await pipelines.pipeline(pipeline);
  const taken = max === null ? items : items.slice(0, max);
  const steps = everyStep(definition).filter(
    ({ id }) =>
      !Object.hasOwn(only, id) ||
      taken.some((item) => only[id]?.includes(item)),
  );
  const names = new Set([
    (coordinator ?? definition.coordinator).agent ?? fallback,
    ...steps.map((step) => (setups[step.id] ?? step).agent ?? fallback),
  ]);
  return [...names].map((agent) => agents.agentSkills(agent));
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
