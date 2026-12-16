// What "Compose run" says it starts, without DOM: each run with its items and where it works, from
// the answer of `runs.preview`. test/plugin-ui/compose-preview-model.test.ts checks it.
import type { RunRequest } from "../../../logic/pipeline.contract/index.ts";
import type {
  OfferedItem,
  PlannedRun,
  RunsPreview,
} from "../../ui-facade.contract/index.ts";
import type { Texts } from "../texts/index.ts";
import {
  type Compose,
  gets,
  type PipelineStep,
  startRequest,
  takenIds,
} from "./compose-model.ts";
import { runTitle } from "./model.ts";

/** The parts of the start that decide which runs it makes. */
type PreviewRequest = Pick<
  RunRequest,
  "items" | "worktree" | "parallel" | "max"
>;

/** What `runs.preview` gets; null while the start takes no item or its cap is invalid. */
export function previewRequest(compose: Compose): PreviewRequest | null {
  const request = startRequest(compose, [], {});
  if (request === null || request.items.length === 0) return null;
  const { items, worktree, parallel, max } = request;
  return { items, worktree, parallel, max };
}

/** A run that will start: its name as the list will show it, where it works and its items' titles in order. */
type PreviewRun = { title: string; place: string; items: string[] };

export type StartPreview =
  /** Nothing to start yet; the foot says why. */
  | { kind: "none" }
  | { kind: "checking" }
  | { kind: "bad"; text: string }
  | {
      kind: "runs";
      count: string;
      runs: PreviewRun[];
      /** Names the items without a verify step, null when every one gets a review. */
      unreviewed: string | null;
    };

export type PreviewAnswer = Exclude<RunsPreview, { kind: "no-workspace" }>;

/** `answer` is the one for exactly this selection, null while it is out; `steps` those of the pipeline, null while unknown. */
export function startPreview(
  {
    items,
    compose,
    steps,
    answer,
  }: {
    items: OfferedItem[];
    compose: Compose;
    steps: PipelineStep[] | null;
    answer: PreviewAnswer | null;
  },
  texts: Texts,
): StartPreview {
  const c = texts.compose;
  if (previewRequest(compose) === null) return { kind: "none" };
  if (answer === null) return { kind: "checking" };
  if (answer.kind === "error") return { kind: "bad", text: answer.cause };
  const titles = Object.fromEntries(items.map(({ id, title }) => [id, title]));
  const named = (ids: string[]) => ids.map((id) => titles[id] ?? id);
  const unreviewed = steps === null ? [] : named(withoutReview(compose, steps));
  return {
    kind: "runs",
    count: c.runCount(answer.runs.length),
    runs: answer.runs.map((run) => ({
      title: runTitle(run.items, titles, texts),
      place: placeText(run, texts),
      items: named(run.items),
    })),
    unreviewed: unreviewed.length === 0 ? null : c.unreviewed(unreviewed),
  };
}

function placeText({ place }: PlannedRun, texts: Texts): string {
  return place.kind === "worktree"
    ? place.branch
    : texts.compose.inCheckout(place.branch);
}

/** The items the run takes that get no verify step. */
function withoutReview(compose: Compose, steps: PipelineStep[]): string[] {
  const reviews = steps.filter((step) => step.kind === "verify");
  return takenIds(compose).filter(
    (id) => !reviews.some((step) => gets(compose, step, id)),
  );
}
