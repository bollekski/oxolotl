// What the pane's view "runs" takes from its HTML view (story portable-views/120-native-runs), bundled into
// the herdr app mod's bridge/runs.js. Export here what views/runs.js imports.
import { editorMarker } from "../../../cross-cutting/product.model/index.ts";
import {
  type RunActions,
  type RunActionsAnswer,
  type RunNow,
  type RunPoints,
  type RunPointsAnswer,
  type RunsList,
  runsRequests,
  type WorkspaceProblem,
} from "../../ui-facade.contract/index.ts";
import { type ComposeInput, composeView } from "../runs/compose-model.ts";
import {
  type PreviewAnswer,
  startPreview,
} from "../runs/compose-preview-model.ts";
import type { Texts } from "../texts/en.ts";

export { requests, runsRequests } from "../../ui-facade.contract/index.ts";
export {
  move,
  prefill,
  takenIds,
  toggle,
  toggleOffer,
  toggleStep,
  toggleStepsAll,
  typeSetup,
} from "../runs/compose-model.ts";
export { previewRequest } from "../runs/compose-preview-model.ts";
export {
  deviates,
  hookActionRow,
  loud,
  mergeNote,
  once,
  pageView,
  runGroups,
} from "../runs/model.ts";

type Listed = Extract<RunsList, { kind: "runs" }>;

/** Reuse answers only for entries that still name the same coordinator. */
export function retainedStatuses(
  previous: Listed | null,
  statuses: ReadonlyMap<string, RunNow>,
  next: Listed,
): Map<string, RunNow> {
  const coordinators = new Map(
    previous?.runs.map(({ runId, coordinator }) => [runId, coordinator]),
  );
  const kept = new Map<string, RunNow>();
  for (const { runId, coordinator } of next.runs) {
    const status = statuses.get(runId);
    if (coordinators.get(runId) === coordinator && status !== undefined)
      kept.set(runId, status);
  }
  return kept;
}

/** A closed coordinator has a final status. Revisit the rest, including missing runners. */
export function needsStatus(status: RunNow | undefined): boolean {
  return status?.kind !== "known" || !status.coordinatorClosed;
}

/** The start needs both answers for the current selection. */
export function compositionView(
  input: ComposeInput,
  answer: PreviewAnswer | null,
  texts: Texts,
) {
  const view = composeView(input, texts);
  const { items, compose, steps } = input;
  const starts = startPreview({ items, compose, steps, answer }, texts);
  return { ...view, starts, canStart: view.canStart && starts.kind === "runs" };
}

export function checkedPipeline(
  checks: ComposeInput["checks"],
): Pick<ComposeInput, "steps" | "fix"> {
  const pipeline = checks?.kind === "checks" ? checks.pipeline : null;
  return pipeline?.kind === "ok"
    ? { steps: pipeline.steps, fix: pipeline.fix }
    : { steps: null, fix: null };
}

export function workspaceCause(
  problem: WorkspaceProblem,
  texts: Texts,
): string {
  switch (problem.problem) {
    case "none-focused":
      return `${texts.noFocusedWorkspace} ${texts.noFocusedWorkspaceNext}`;
    case "ambiguous":
      return `${texts.ambiguousWorkspace(problem.count, problem.name, problem.branch)} ${texts.ambiguousWorkspaceNext(editorMarker)}`;
    case "not-listed":
      return `${texts.unlistedWorkspace(problem.path)} ${texts.unlistedWorkspaceNext}`;
  }
}

type Facade = { request(name: string, input: object): Promise<unknown> };

/**
 * What the run the user opened shows beyond the list: the points of its workers and its hook
 * actions, each null until the first answer. Every opening makes its own, so a late answer for a
 * run left meanwhile reaches nobody.
 */
export class OpenRun {
  readonly runId: string;
  points: RunPoints | null = null;
  hookActions: RunActions | null = null;
  private pointsRequest = 0;
  private readingActions = false;
  private readonly facade: Facade;
  private readonly texts: Texts;

  constructor(facade: Facade, runId: string, texts: Texts) {
    this.facade = facade;
    this.runId = runId;
    this.texts = texts;
  }

  /** Reads the points again; of several requests only the last one counts. */
  async readPoints(): Promise<void> {
    const request = ++this.pointsRequest;
    const answer = await this.ask<RunPointsAnswer>(runsRequests.runsPoints);
    if (request === this.pointsRequest) this.points = answer;
  }

  /** Reads the hook actions again, unless a read is still out. */
  async readActions(): Promise<void> {
    if (this.readingActions) return;
    this.readingActions = true;
    try {
      this.hookActions = await this.ask<RunActionsAnswer>(
        runsRequests.runsActions,
      );
    } finally {
      this.readingActions = false;
    }
  }

  private async ask<Answer extends RunPointsAnswer | RunActionsAnswer>(
    name: string,
  ): Promise<
    Exclude<Answer, { kind: "no-workspace" }> | { kind: "error"; cause: string }
  > {
    try {
      const answer = (await this.facade.request(name, {
        project: null,
        runId: this.runId,
      })) as Answer;
      return answer.kind === "no-workspace"
        ? { kind: "error", cause: workspaceCause(answer.problem, this.texts) }
        : (answer as Exclude<Answer, { kind: "no-workspace" }>);
    } catch (error) {
      return {
        kind: "error",
        cause: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
