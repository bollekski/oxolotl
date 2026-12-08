// Which project a request of the editor means.

/**
 * The project a request means: the absolute folder the editor's marker file holds, or null for
 * the project of the focused workspace.
 */
export type ProjectRequest = { project: string | null };

export type { WorkspaceProblem } from "../workspaces.contract/index.ts";

/** Parses the input of a request; throws with the input it got for anything else. */
export function parseProjectRequest(input: unknown): ProjectRequest {
  if (typeof input === "object" && input !== null && "project" in input) {
    const { project } = input;
    if (project === null || (typeof project === "string" && project !== ""))
      return { project };
  }
  throw new Error(
    `A request needs {"project": <absolute folder> | null}, got ${JSON.stringify(input)}. Send the folder from the marker file, or null.`,
  );
}
