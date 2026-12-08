import type {
  ObservedAgent,
  SessionObservation,
} from "../../logic/session-observation.contract/index.ts";
import type {
  ProjectRequest,
  WorkspaceProblem,
} from "../ui-facade.contract/index.ts";
import {
  type Workspace,
  WorkspaceNotFoundError,
  type Workspaces,
} from "../workspaces.contract/index.ts";
import type { UiContext } from "./context.ts";

/** The agents of the given project's workspaces, in workspace order. */
export async function projectAgents(
  observation: Pick<SessionObservation, "agents">,
  workspaces: Workspace[],
): Promise<ObservedAgent[]> {
  const listed = await Promise.all(
    workspaces.map(({ id }) => observation.agents(id)),
  );
  return listed.flat();
}

/** The workspace of the project a request names, or the focused one. */
export function workspaceOf(
  workspaces: Workspaces,
  { project }: ProjectRequest,
): Promise<Workspace> {
  return project === null
    ? workspaces.focused()
    : workspaceAt(workspaces, project);
}

/** The workspace whose folder is `path`. */
async function workspaceAt(
  workspaces: Workspaces,
  path: string,
): Promise<Workspace> {
  const found = (await workspaces.list()).find((w) => w.path === path);
  if (found === undefined)
    throw new WorkspaceNotFoundError({ problem: "not-listed", path });
  return found;
}

/** The folder of the project the request names, or of the focused workspace. */
export async function projectDirOf(
  ui: UiContext,
  { project }: ProjectRequest,
): Promise<string> {
  return project ?? (await ui.workspaces.focused()).path;
}

/** The answer for the project the request means, or why it names no workspace. */
export async function inProject<Answer>(
  ui: UiContext,
  request: ProjectRequest,
  answer: (projectDir: string) => Promise<Answer>,
): Promise<Answer | { kind: "no-workspace"; problem: WorkspaceProblem }> {
  let projectDir: string;
  try {
    projectDir = await projectDirOf(ui, request);
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    throw error;
  }
  return answer(projectDir);
}

/**
 * Registers answers that each get the project the request means; a request that names no
 * workspace is answered with why.
 */
export function handleInProject(ui: UiContext) {
  return <Request extends ProjectRequest>(
    name: string,
    parse: (input: unknown) => Request,
    answer: (projectDir: string, request: Request) => Promise<unknown>,
  ): void => {
    ui.handle(name, async (input) => {
      const request = parse(input);
      return inProject(ui, request, (dir) => answer(dir, request));
    });
  };
}
