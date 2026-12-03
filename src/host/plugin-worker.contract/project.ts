// Which project a request of the editor means.

/**
 * The project a request means: the absolute folder the editor's marker file holds, or null for
 * the project of the focused workspace.
 */
export type ProjectRequest = { project: string | null };

/** Why the worker cannot tell which Orca workspace a request means; the editor words it. */
export type WorkspaceProblem =
  | { problem: "none-focused" }
  | { problem: "ambiguous"; count: number; name: string; branch: string }
  | { problem: "not-listed"; path: string };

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
