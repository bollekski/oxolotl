// Starts a companion beside a running session, on that session's agent.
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
    (projectDir, request) => launchCompanion(services, projectDir, request),
  );
}

async function launchCompanion(
  services: CompanionServices,
  projectDir: string,
  { session }: CompanionRequest,
): Promise<CompanionLaunched> {
  const prompt = await services.companionPrompt(session);
  try {
    const { beside } = await services.runnerOf(projectDir).launchCompanion({
      session,
      workspace: projectDir,
      agent: null,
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
