import type { ProjectSettings } from "../../data/project-settings.contract/index.ts";
import type { RunCheckouts } from "../../data/run-checkouts.contract/index.ts";
import {
  type Pipeline,
  PipelineError,
  type Pipelines,
  type SessionRequest,
  type Sessions,
  type StartedSession,
  type StepPrompt,
} from "../pipeline.contract/index.ts";
import type { Runner } from "../runner.contract/index.ts";
import type { Work } from "../work.contract/index.ts";
import { briefOf } from "./brief.ts";
import { requireCommitted } from "./committed.ts";
import { asRefusal } from "./refusal.ts";

// A single agent session on one item, outside any run: it plans no task, writes nothing into the
// item and starts no coordinator.

export type SessionsDependencies = {
  work: Work;
  pipelines: Pipelines;
  settings: ProjectSettings;
  runner: Runner;
  checkouts: RunCheckouts;
  /** The command a brief writes to call the CLI, such as its name on PATH; the host decides. */
  cli: string;
};

export function createSessions(dependencies: SessionsDependencies): Sessions {
  return {
    stepPrompts: (item) => stepPrompts(dependencies, item),
    start: (request, prepareWorktree) =>
      startSession(dependencies, request, prepareWorktree),
  };
}

async function stepPrompts(
  { work, pipelines, settings, cli }: SessionsDependencies,
  item: string,
): Promise<StepPrompt[]> {
  const [content, context, names] = await Promise.all([
    work.content(item),
    settings.context(),
    pipelines.names(),
  ]);
  const usable = await Promise.all(
    names.map((name) => usablePipeline(pipelines, name)),
  );
  return usable.flatMap((pipeline) =>
    pipeline === null
      ? []
      : pipeline.steps.map((step) => ({
          pipeline: pipeline.name,
          step: step.id,
          prompt: briefOf(step, content, context, cli),
        })),
  );
}

/** The pipeline of this name; null for one with a finding, which `check` reports. */
async function usablePipeline(
  pipelines: Pipelines,
  name: string,
): Promise<Pipeline | null> {
  try {
    return await pipelines.pipeline(name);
  } catch (error) {
    if (error instanceof PipelineError) return null;
    throw error;
  }
}

async function startSession(
  dependencies: SessionsDependencies,
  { item, place, ...agent }: SessionRequest,
  prepareWorktree?: (path: string) => Promise<void>,
): Promise<StartedSession> {
  const { runner, work, checkouts } = dependencies;
  if (place.kind === "folder") {
    const { handle } = await runner.launchAgent({
      ...agent,
      workspace: place.path,
    });
    return { terminal: handle, folder: place.path };
  }
  const checkout = await asRefusal(checkouts.current());
  const content = await work.content(item);
  await requireCommitted(work, [content.id], checkout.branch, "session");
  const { handle, worktree } = await runner.launchAgentInWorktree({
    ...agent,
    item,
    base: checkout.branch,
    ...(prepareWorktree === undefined ? {} : { prepareWorktree }),
  });
  return { terminal: handle, folder: worktree.path };
}
