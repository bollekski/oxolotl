// The herdr app's spaces as the workspaces of the views (docs/herdr-facts.md, "Worktrees and
// spaces"): `herdr-app ls` lists them, `herdr-app status` names the shown one. A space's folder may
// lie anywhere in a repository; its workspace is the repository's root, as the pane's project is.
import { execFile } from "node:child_process";
import { stat } from "node:fs/promises";
import { promisify } from "node:util";
import {
  type Workspace,
  WorkspaceNotFoundError,
  type Workspaces,
} from "../workspaces.contract/index.ts";
import { type CliJson, changedAnswer, isRecord } from "./cli.ts";

const exec = promisify(execFile);

type Space = { id: string; name: string; folder: string; local: boolean };

export function createHerdrWorkspaces(app: CliJson): Workspaces {
  return {
    list: async () =>
      Promise.all((await spaces(app)).map((space) => workspaceOf(space))),
    // Only the shown space's folder is read, so another space's folder cannot fail it.
    async focused() {
      const [status, listed] = await Promise.all([
        app(["status"]),
        spaces(app),
      ]);
      const shown = isRecord(status) ? status.space : undefined;
      if (shown === null || shown === undefined)
        throw new WorkspaceNotFoundError({ problem: "none-focused" });
      const space = listed.find(({ id }) => id === shown);
      if (space === undefined)
        throw changedAnswer("herdr-app ls", `the shown space ${String(shown)}`);
      return workspaceOf(space);
    },
  };
}

async function spaces(app: CliJson): Promise<Space[]> {
  const answer = await app(["ls"]);
  const listed = isRecord(answer) ? answer.spaces : undefined;
  if (!Array.isArray(listed)) throw changedAnswer("herdr-app ls", "spaces");
  return listed.map((space) => {
    if (
      !isRecord(space) ||
      typeof space.id !== "string" ||
      typeof space.name !== "string" ||
      typeof space.folder !== "string"
    )
      throw changedAnswer("herdr-app ls", "id, name and folder of a space");
    // A space on another machine has its folder there, where git here cannot look.
    return {
      id: space.id,
      name: space.name,
      folder: space.folder,
      local: space.machine === null,
    };
  });
}

async function workspaceOf({
  id,
  name,
  folder,
  local,
}: Space): Promise<Workspace> {
  const repository = local ? await repositoryOf(folder) : null;
  if (repository === null)
    return { id, name, path: folder, branch: null, projectId: null };
  return { id, name, ...repository };
}

/**
 * The repository's root, branch and shared git folder, which its worktrees have in common; null
 * for a folder outside any repository and for a folder that was moved or deleted while its space
 * stayed open, before or between git's two reads.
 */
async function repositoryOf(
  folder: string,
): Promise<Pick<Workspace, "path" | "branch" | "projectId"> | null> {
  let said: string;
  try {
    said = (
      await exec("git", [
        "-C",
        folder,
        "rev-parse",
        "--path-format=absolute",
        "--show-toplevel",
        "--git-common-dir",
      ])
    ).stdout;
  } catch (error) {
    if (outsideRepository(error) || (await vanished(folder))) return null;
    throw unreadable(folder, error);
  }
  const [path, projectId] = said.trim().split("\n");
  if (path === undefined || projectId === undefined)
    throw new Error(
      `git rev-parse in ${folder} named no root and git folder: ${said}. Check the git on PATH.`,
    );
  let branch: string;
  try {
    branch = (
      await exec("git", ["-C", path, "branch", "--show-current"])
    ).stdout.trim();
  } catch (error) {
    if (await vanished(path)) return null;
    throw unreadable(path, error);
  }
  return { path, branch: branch === "" ? null : branch, projectId };
}

function unreadable(folder: string, error: unknown): Error {
  return new Error(
    `git cannot read the repository of the space folder ${folder}: ${error instanceof Error ? error.message : String(error)}. Check the folder of that space in the herdr app.`,
    { cause: error },
  );
}

async function vanished(folder: string): Promise<boolean> {
  try {
    await stat(folder);
    return false;
  } catch (error) {
    if (isRecord(error) && error.code === "ENOENT") return true;
    throw error;
  }
}

function outsideRepository(error: unknown): boolean {
  return (
    isRecord(error) &&
    typeof error.stderr === "string" &&
    error.stderr.includes("not a git repository")
  );
}
