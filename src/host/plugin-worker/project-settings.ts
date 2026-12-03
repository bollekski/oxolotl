import { RunnerError } from "../../logic/runner.contract/index.ts";
import {
  type OperatorLaunch,
  type OperatorRequest,
  type ProjectRequest,
  type ProjectSettingsAnswer,
  type ProjectSettingsView,
  parseOperatorRequest,
  parseProjectRequest,
  projectSettingsRequests,
} from "../plugin-worker.contract/index.ts";
import { operatorPick } from "./agent-settings.ts";
import type { OrcaWorker } from "./orca.ts";
import type { IsUnreadableStore } from "./run.ts";
import type { RunnerOf } from "./run-now.ts";
import {
  projectDirOf,
  WorkspaceNotFoundError,
  workspaceOf,
} from "./workspace.ts";

type SettingsStore = {
  read(projectDir: string): Promise<ProjectSettingsView>;
  runnerOf: RunnerOf;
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
    const { path } = await workspaceOf(orca.host, request);
    const { target } = request;
    if (typeof target !== "number")
      return await launchSkill(orca, store, path, target);
    const skill = await openStageSkill(store, path, target);
    return skill === undefined
      ? { kind: "stage-unavailable", stage: target }
      : await launchSkill(orca, store, path, skill);
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (error instanceof RunnerError || store.unreadable(error))
      return { kind: "error", cause: error.message };
    throw error;
  }
}

async function openStageSkill(
  store: SettingsStore,
  path: string,
  number: number,
): Promise<string | undefined> {
  const { stages } = await store.read(path);
  return stages.find((stage) => stage.number === number && !stage.reached)
    ?.effectiveSkill.name;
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
  skill: string,
): Promise<OperatorLaunch> {
  const runner = store.runnerOf(workspace);
  const chosen = await operatorPick(orca.settings, runner.defaultAgent);
  if (chosen.kind === "setting") return chosen;
  const { pick } = chosen;
  const invocation = runner.skillInvocation(pick.agent, skill);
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
