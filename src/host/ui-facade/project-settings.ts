import {
  type AgentCatalog,
  UnknownAgentError,
} from "../../logic/agent-catalog.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import type { StageSkill } from "../../logic/stages.contract/index.ts";
import type {
  SkillConfirmation,
  SkillService,
} from "../ui-facade.contract/index.ts";
import {
  type OperatorLaunch,
  type OperatorRequest,
  type OperatorTarget,
  type ProjectRequest,
  type ProjectSettingsAnswer,
  type ProjectSettingsView,
  parseAgentChanges,
  parseOperatorRequest,
  parseProjectRequest,
  projectSettingsRequests,
} from "../ui-facade.contract/index.ts";
import type { RunSettings } from "../user-settings.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import {
  operatorPick,
  readAgentPreferences,
  saveAgentPreferences,
} from "./agent-settings.ts";
import type { UiContext } from "./context.ts";
import type { IsUnreadableStore } from "./run.ts";
import type { RunnerOf } from "./run-now.ts";
import { projectDirOf, workspaceOf } from "./workspace.ts";

type SettingsStore = {
  read(projectDir: string): Promise<ProjectSettingsView>;
  runSettings: RunSettings;
  runnerOf: RunnerOf;
  /** What oxolotl knows of the agents the runner starts. */
  agents: Pick<AgentCatalog, "skillInvocation">;
  unreadable: IsUnreadableStore;
  cli(): string;
  skills: Pick<SkillService, "prepare">;
};

export function handleProjectSettings(
  ui: UiContext,
  store: SettingsStore,
): void {
  ui.handle(projectSettingsRequests.saveWorktree, async (input) => {
    const dir = await projectDirOf(ui, parseProjectRequest(input));
    if (
      !input ||
      typeof input !== "object" ||
      !("worktree" in input) ||
      typeof input.worktree !== "boolean"
    )
      throw new Error("runs.saveWorktree: send worktree as true or false.");
    await store.runSettings.saveWorktree(dir, input.worktree);
    return { kind: "saved" };
  });
  ui.handle(projectSettingsRequests.agents, async (input) => {
    parseProjectRequest(input);
    return readAgentPreferences(ui);
  });
  ui.handle(projectSettingsRequests.saveAgents, async (input) => {
    const changes = parseAgentChanges(input);
    const path = await projectDirOf(ui, parseProjectRequest(input));
    return saveAgentPreferences(ui, store.runnerOf(path).defaultAgent, changes);
  });
  ui.handle(projectSettingsRequests.read, (input) =>
    readSettings(ui, parseProjectRequest(input), store),
  );
  ui.handle(projectSettingsRequests.launch, (input) =>
    launchOperator(ui, parseOperatorRequest(input), store),
  );
}

async function readSettings(
  ui: UiContext,
  request: ProjectRequest,
  store: SettingsStore,
): Promise<ProjectSettingsAnswer> {
  try {
    const projectDir = await projectDirOf(ui, request);
    return { kind: "settings", settings: await store.read(projectDir) };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (store.unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

async function launchOperator(
  ui: UiContext,
  request: OperatorRequest,
  store: SettingsStore,
): Promise<OperatorLaunch> {
  try {
    const { path } = await workspaceOf(ui.workspaces, request);
    const { target, confirmation } = request;
    if (typeof target !== "number")
      return await launchSkill(
        ui,
        store,
        path,
        skillCallOf(target),
        confirmation,
      );
    const skill = await openStageSkill(store, path, target);
    return skill === undefined
      ? { kind: "stage-unavailable", stage: target }
      : await launchSkill(ui, store, path, stageSkillCall(skill), confirmation);
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (
      error instanceof RunnerError ||
      error instanceof UnknownAgentError ||
      store.unreadable(error)
    )
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/** A skill to start and the argument it starts with. */
type SkillCall = { skill: string; argument?: string };

/** The line that names the operator's task for each action of the plugin that has one. */
const operatorTasks = {
  "direct-change":
    "Carry out a direct change to the project; ask me what to change.",
  "new-pipeline": "Create a new pipeline with me.",
} as const;

function skillCallOf(target: Exclude<OperatorTarget, number>): SkillCall {
  if (target === "setup" || target === "operator")
    return { skill: `oxo-${target}` };
  return { skill: "oxo-operator", argument: operatorTasks[target] };
}

async function openStageSkill(
  store: SettingsStore,
  path: string,
  number: number,
): Promise<StageSkill | undefined> {
  const { stages } = await store.read(path);
  return stages.find((stage) => stage.number === number && !stage.reached)
    ?.effectiveSkill;
}

function stageSkillCall(skill: StageSkill): SkillCall {
  return skill.source === "bundled"
    ? { skill: skill.name, argument: String(skill.stage) }
    : { skill: skill.name };
}

/**
 * An agent starts a skill the model may not call only from a single typed line of at most about
 * 800 characters; anything else arrives as pasted text.
 */
const MAX_COMMAND_LENGTH = 800;

function startsAsCommand(prompt: string): boolean {
  return !/[\r\n]/.test(prompt) && prompt.length <= MAX_COMMAND_LENGTH;
}

async function launchSkill(
  ui: UiContext,
  store: SettingsStore,
  workspace: string,
  { skill, argument }: SkillCall,
  confirmation?: SkillConfirmation,
): Promise<OperatorLaunch> {
  const runner = store.runnerOf(workspace);
  const chosen = await operatorPick(ui, runner.defaultAgent);
  if (chosen.kind === "setting") return chosen;
  const { pick } = chosen;
  const invocation = [store.agents.skillInvocation(pick.agent, skill), argument]
    .filter((part) => part !== undefined)
    .join(" ");
  const prompt = `${invocation} When the skill calls oxo, use ${store.cli()} with the same arguments.`;
  if (!startsAsCommand(prompt))
    return { kind: "type-yourself", command: prompt };
  const prepared = await store.skills.prepare(
    workspace,
    { kind: "operator", agent: pick.agent, skill },
    confirmation,
  );
  if (prepared.kind !== "ready") return prepared;
  const { handle } = await runner.launchAgent({
    workspace,
    ...pick,
    prompt,
  });
  return { kind: "launched", terminal: handle };
}
