// Starts a companion beside a running session.
import { UnknownAgentError } from "../../logic/agent-catalog.contract/index.ts";
import {
  RunnerError,
  sessionUnavailable,
} from "../../logic/runner.contract/index.ts";
import {
  type CompanionLaunched,
  type CompanionRequest,
  companionRequests,
  type ProjectServices,
  parseCompanionRequest,
} from "../ui-facade.contract/index.ts";
import { companionPick } from "./agent-settings.ts";
import type { UiContext } from "./context.ts";
import { handleInProject } from "./workspace.ts";

type CompanionServices = Pick<ProjectServices, "runnerOf" | "companionPrompt">;

export function handleCompanionRequests(
  ui: UiContext,
  services: CompanionServices,
): void {
  handleInProject(ui)(
    companionRequests.launch,
    parseCompanionRequest,
    (projectDir, request) => launchCompanion(ui, services, projectDir, request),
  );
}

async function launchCompanion(
  ui: UiContext,
  services: CompanionServices,
  projectDir: string,
  { session }: CompanionRequest,
): Promise<CompanionLaunched> {
  const runner = services.runnerOf(projectDir);
  const chosen = await companionPick(ui);
  if (chosen.kind === "setting") return chosen;
  const prompt = await services.companionPrompt(session);
  try {
    const { beside } = await runner.launchCompanion({
      session,
      workspace: projectDir,
      ...chosen.pick,
      prompt,
    });
    return { kind: "launched", beside };
  } catch (error) {
    if (error instanceof RunnerError && error.code === sessionUnavailable)
      return { kind: "session-ended" };
    if (error instanceof RunnerError || error instanceof UnknownAgentError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}
