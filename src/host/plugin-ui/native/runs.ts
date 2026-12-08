// What the pane's view "runs" takes from its HTML view (story portable-views/120-native-runs), bundled into
// the herdr app mod's bridge/runs.js. Export here what views/runs.js imports.
import { editorMarker } from "../../../cross-cutting/product.model/index.ts";
import type {
  RunNow,
  RunsList,
  WorkspaceProblem,
} from "../../ui-facade.contract/index.ts";
import type { ComposeInput } from "../runs/compose-model.ts";
import type { Texts } from "../texts/en.ts";

export { requests, runsRequests } from "../../ui-facade.contract/index.ts";
export {
  composeView,
  move,
  prefill,
  takenIds,
  toggle,
  toggleOffer,
  toggleStep,
  toggleStepsAll,
  typeSetup,
} from "../runs/compose-model.ts";
export {
  deviates,
  loud,
  mergeNote,
  once,
  pageView,
  selection,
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
