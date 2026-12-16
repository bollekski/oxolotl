import { EvolutionError } from "../../logic/evolution.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import {
  type CoachLaunch,
  type EvolutionAnswer,
  type ProjectServices,
  parseProjectRequest,
  projectSettingsRequests,
} from "../ui-facade.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import { coachPick } from "./agent-settings.ts";
import type { UiContext } from "./context.ts";
import { projectDirOf, workspaceOf } from "./workspace.ts";

export function handleEvolution(
  ui: UiContext,
  services: Pick<ProjectServices, "runnerOf" | "evolutionOf" | "unreadable">,
): void {
  ui.handle(
    projectSettingsRequests.evolution,
    async (input): Promise<EvolutionAnswer> => {
      try {
        const path = await projectDirOf(ui, parseProjectRequest(input));
        const evolution = await services.evolutionOf(path);
        return { kind: "evolution", ...(await evolution.coachStatus()) };
      } catch (error) {
        return failure(error);
      }
    },
  );
  ui.handle(
    projectSettingsRequests.coach,
    async (input): Promise<CoachLaunch> => {
      try {
        const { path } = await workspaceOf(
          ui.workspaces,
          parseProjectRequest(input),
        );
        const evolution = await services.evolutionOf(path);
        const chosen = await coachPick(
          ui,
          services.runnerOf(path).defaultAgent,
        );
        if (chosen.kind === "setting") return chosen;
        return {
          kind: "launched",
          ...(await evolution.startCoach(chosen.pick)),
        };
      } catch (error) {
        return failure(error);
      }
    },
  );
  function failure(error: unknown) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem } as const;
    if (
      error instanceof EvolutionError ||
      error instanceof RunnerError ||
      services.unreadable(error)
    )
      return { kind: "error", cause: error.message } as const;
    throw error;
  }
}
