// The worker's answers to the requests of the Requirements page.
import { name } from "../../cross-cutting/product.model/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import type { Work } from "../../logic/work.contract/index.ts";
import {
  type ActionAnswer,
  type CaptureAnswer,
  type CaptureRequest,
  type CheckAnswer,
  type ProjectRequest,
  parseCaptureRequest,
  parseEntryRequest,
  parseMoveRequest,
  parseProjectRequest,
  parseTodoAddRequest,
  type RequirementsDetails,
  requirementRequests,
  type UncommittedAnswer,
} from "../plugin-worker.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import { agentPick, capturePrompt } from "./agent-settings.ts";
import { openFile } from "./handlers.ts";
import { isHostRefusal, type OrcaWorker } from "./orca.ts";
import type { IsUnreadableStore } from "./run.ts";
import { projectDirOf, workspaceOf } from "./workspace.ts";

/** What the page works with in one project. */
export type RequirementsProject = {
  /** The folder of the work store, relative to the project. */
  workDir: string | null;
  work: Work;
  /** How many files of the work store differ from the last commit, or why the repository cannot tell. */
  uncommitted(): Promise<UncommittedAnswer>;
};

/** What the handlers need; main.ts binds it. */
type RequirementsBindings = {
  project(projectDir: string): Promise<RequirementsProject>;
  runner(projectDir: string): Pick<Runner, "launchAgent" | "defaultAgent">;
  /** Whether the work store, its settings or the work logic refused, in words for the user. */
  unreadable: IsUnreadableStore;
  /** The user's local time as `YYYY-MM-DD HH:MM`. */
  now(): string;
};

export function handleRequirementRequests(
  orca: OrcaWorker,
  bindings: RequirementsBindings,
): void {
  const handle = <R extends object>(
    request: string,
    answer: (project: ProjectRequest, input: unknown) => Promise<R>,
  ) =>
    orca.panels.handle(request, async (input) => {
      try {
        return await answer(parseProjectRequest(input), input);
      } catch (error) {
        if (error instanceof WorkspaceNotFoundError)
          return { kind: "no-workspace", problem: error.problem };
        throw error;
      }
    });
  /** Runs an action on the work; a refusal comes back in its own words. */
  const act = async (
    project: ProjectRequest,
    apply: (work: Work) => Promise<unknown>,
  ): Promise<ActionAnswer> => {
    const projectDir = await projectDirOf(orca, project);
    try {
      await apply((await bindings.project(projectDir)).work);
      return { kind: "done" };
    } catch (error) {
      if (bindings.unreadable(error))
        return { kind: "refused", cause: error.message };
      throw error;
    }
  };

  handle(requirementRequests.details, async (project) =>
    details(await projectDirOf(orca, project), bindings),
  );
  handle(requirementRequests.open, (project, input) => {
    const { id } = parseEntryRequest(project, input);
    return open(orca, project, id, bindings);
  });
  handle(requirementRequests.todoAdd, (project, input) => {
    const todo = parseTodoAddRequest(project, input);
    return act(project, (work) =>
      work.addTodo(
        {
          title: todo.work,
          body: todo.measures.map((measure) => `- ${measure}`),
          source: name,
          due: todo.due,
          when: todo.when,
        },
        bindings.now(),
      ),
    );
  });
  handle(requirementRequests.todoDone, (project, input) => {
    const { id } = parseEntryRequest(project, input);
    return act(project, (work) => work.markDone(id, bindings.now()));
  });
  handle(requirementRequests.move, (project, input) => {
    const { id, to } = parseMoveRequest(project, input);
    return act(project, (work) => work.move(id, to));
  });
  handle(requirementRequests.remove, (project, input) => {
    const { id } = parseEntryRequest(project, input);
    return act(project, (work) => work.remove(id));
  });
  handle(requirementRequests.capture, (project, input) =>
    capture(orca, parseCaptureRequest(project, input), bindings),
  );
  handle(requirementRequests.sourceControl, () => showSourceControl(orca));
}

async function details(
  projectDir: string,
  bindings: RequirementsBindings,
): Promise<RequirementsDetails> {
  try {
    const project = await bindings.project(projectDir);
    const { workDir, work } = project;
    const [status, todos, reviewDebts, check, uncommitted] = await Promise.all([
      work.status(),
      work.todos(),
      work.debtsUnderReview(),
      checkOf(work, bindings.unreadable),
      project.uncommitted(),
    ]);
    return {
      kind: "details",
      workDir,
      doneTodos: todos.filter((todo) => todo.done !== null),
      todoReviews: status
        .filter(
          (item) =>
            item.type === "todo" &&
            (item.awaitsReview === true || item.delivery === "unmet"),
        )
        .map((item) => ({
          id: item.id,
          awaitsReview: item.awaitsReview === true,
        })),
      reviewDebts,
      check,
      uncommitted,
    };
  } catch (error) {
    if (bindings.unreadable(error))
      return { kind: "error", cause: error.message };
    throw error;
  }
}

async function checkOf(
  work: Work,
  unreadable: IsUnreadableStore,
): Promise<CheckAnswer> {
  try {
    return { kind: "findings", findings: await work.check() };
  } catch (error) {
    if (unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

/** Opens the place of the work item or debt in Orca's editor. */
async function open(
  orca: OrcaWorker,
  project: ProjectRequest,
  id: string,
  bindings: RequirementsBindings,
): Promise<ActionAnswer> {
  const projectDir = await projectDirOf(orca, project);
  let location: string;
  try {
    location = await (await bindings.project(projectDir)).work.locationOf(id);
  } catch (error) {
    if (bindings.unreadable(error))
      return { kind: "refused", cause: error.message };
    throw error;
  }
  const opened = await openFile(orca, project, location);
  switch (opened.kind) {
    case "opened":
      return { kind: "done" };
    case "error":
      return { kind: "refused", cause: opened.cause };
    case "no-workspace":
      return opened;
  }
}

/** Starts an agent session on the prompt of the capture button, in the project's workspace. */
async function capture(
  orca: OrcaWorker,
  request: CaptureRequest,
  bindings: RequirementsBindings,
): Promise<CaptureAnswer> {
  const prompt = await capturePrompt(
    orca.userSettings,
    request.capture,
    request.text,
  );
  if (prompt.kind === "setting") return prompt;
  const workspace = await workspaceOf(orca.workspaces, request);
  const runner = bindings.runner(workspace.path);
  const picked = await agentPick(orca.userSettings, runner.defaultAgent);
  if (picked.kind === "setting") return picked;
  try {
    const { handle } = await runner.launchAgent({
      ...picked.pick,
      workspace: workspace.path,
      prompt: prompt.prompt,
    });
    return { kind: "launched", terminal: handle };
  } catch (error) {
    if (error instanceof RunnerError)
      return { kind: "refused", cause: error.message };
    throw error;
  }
}

/** Orca's command that opens its Source Control, or closes it while it is open. */
async function showSourceControl(orca: OrcaWorker): Promise<ActionAnswer> {
  try {
    await orca.host.call("commands.run", {
      action: "sidebar.sourceControl.toggle",
    });
    return { kind: "done" };
  } catch (error) {
    if (isHostRefusal(error)) return { kind: "refused", cause: error.message };
    throw error;
  }
}
