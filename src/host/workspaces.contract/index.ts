// The workspaces a host shows: the folders of the projects the user works in, one of them focused.
export type Workspace = {
  /** The host's id of the workspace. */
  id: string;
  /** Its folder. */
  path: string;
  /** The name the host shows for it. */
  name: string;
  branch: string | null;
  /** The repository or folder the workspace belongs to; a repository's worktrees share it. */
  projectId?: string | null;
};

/** Why the host cannot tell which workspace a request means; the editor words it. */
export type WorkspaceProblem =
  | { problem: "none-focused" }
  | { problem: "ambiguous"; count: number; name: string; branch: string }
  | { problem: "not-listed"; path: string };

export interface Workspaces {
  /** Every workspace the host shows. */
  list(): Promise<Workspace[]>;
  /** The workspace the user focuses; throws `WorkspaceNotFoundError` when the host names none or not one. */
  focused(): Promise<Workspace>;
}

/** The host shows no workspace this request can mean; the editor words `problem` for the user. */
export class WorkspaceNotFoundError extends Error {
  readonly problem: WorkspaceProblem;

  constructor(problem: WorkspaceProblem) {
    super(
      `No workspace of the host fits the request: ${JSON.stringify(problem)}`,
    );
    this.name = "WorkspaceNotFoundError";
    this.problem = problem;
  }
}

/** The project's workspace and any worktrees of the same project. */
export function projectWorkspaces(
  workspaces: Workspace[],
  workspace: Workspace,
): Workspace[] {
  return workspaces.filter(
    (other) =>
      other.id === workspace.id ||
      (workspace.projectId != null && other.projectId === workspace.projectId),
  );
}
