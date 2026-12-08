import {
  type AgentCatalog,
  UnknownAgentError,
} from "../../logic/agent-catalog.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import type { StageSkill } from "../../logic/stages.contract/index.ts";
import {
  type OperatorLaunch,
  type OperatorRequest,
  type OperatorTarget,
  type ProjectRequest,
  type ProjectSettingsAnswer,
  type ProjectSettingsView,
  parseOperatorRequest,
  parseProjectRequest,
  projectSettingsRequests,
} from "../plugin-worker.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import { operatorPick } from "./agent-settings.ts";
import type { OrcaWorker } from "./orca.ts";
import type { IsUnreadableStore } from "./run.ts";
import type { RunnerOf } from "./run-now.ts";
import { projectDirOf, workspaceOf } from "./workspace.ts";

type SettingsStore = {
  read(projectDir: string): Promise<ProjectSettingsView>;
  runnerOf: RunnerOf;
  /** What oxolotl knows of the agents the runner starts. */
  agents: Pick<AgentCatalog, "skillInvocation">;
  unreadable: IsUnreadableStore;
  cli(): string;
  prepareSkill(projectDir: string, agent: string, skill: string): Promise<void>;
};

export function handleProjectSettings(
  orca: OrcaWorker,
  store: SettingsStore,
): void {
  orca.panels.handle(projectSettingsRequests.read, (input) =>
    readSettings(orca, parseProjectRequest(input), store),
  );
  orca.panels.handle(projectSettingsRequests.launch, (input) =>
    launchOperator(orca, parseOperatorRequest(input), store),
  );
}

async function readSettings(
  orca: OrcaWorker,
  request: ProjectRequest,
  store: SettingsStore,
): Promise<ProjectSettingsAnswer> {
  try {
    const projectDir = await projectDirOf(orca, request);
    return { kind: "settings", settings: await store.read(projectDir) };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (store.unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

async function launchOperator(
  orca: OrcaWorker,
  request: OperatorRequest,
  store: SettingsStore,
): Promise<OperatorLaunch> {
  try {
    const { path } = await workspaceOf(orca.workspaces, request);
    const { target } = request;
    if (typeof target !== "number")
      return await launchSkill(orca, store, path, skillCallOf(target));
    const skill = await openStageSkill(store, path, target);
    return skill === undefined
      ? { kind: "stage-unavailable", stage: target }
      : await launchSkill(orca, store, path, stageSkillCall(skill));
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
  if (target === "setup" || target === "operator") return { skill: target };
  return { skill: "operator", argument: operatorTasks[target] };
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
 * 800 characters; anything else arrives as pasted text (docs/orca-facts.md, "--prompt").
 */
const MAX_COMMAND_LENGTH = 800;

function startsAsCommand(prompt: string): boolean {
  return !/[\r\n]/.test(prompt) && prompt.length <= MAX_COMMAND_LENGTH;
}

async function launchSkill(
  orca: OrcaWorker,
  store: SettingsStore,
  workspace: string,
  { skill, argument }: SkillCall,
): Promise<OperatorLaunch> {
  const runner = store.runnerOf(workspace);
  const chosen = await operatorPick(orca.userSettings, runner.defaultAgent);
  if (chosen.kind === "setting") return chosen;
  const { pick } = chosen;
  const invocation = [store.agents.skillInvocation(pick.agent, skill), argument]
    .filter((part) => part !== undefined)
    .join(" ");
  const prompt = `${invocation} When the skill calls oxo, use ${store.cli()} with the same arguments.`;
  if (!startsAsCommand(prompt))
    return { kind: "type-yourself", command: prompt };
  await store.prepareSkill(workspace, pick.agent, skill);
  const { handle } = await runner.launchAgent({
    workspace,
    ...pick,
    prompt,
  });
  return { kind: "launched", terminal: handle };
}
