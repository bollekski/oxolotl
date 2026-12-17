import type {
  BoardRun,
  EditablePipeline,
} from "../../ui-facade.contract/index.ts";
import type { Texts } from "../texts/index.ts";
import { type Card, type Lane, phase } from "./model.ts";

export type Start = {
  items: string[];
  pipeline: string | null;
  worktree: boolean;
};
export type Pending = Start & { left: number; runId?: string };
type Move =
  | { kind: "stay" | "refused" | "talk"; text: string }
  | { kind: "start"; text: string; start: Start }
  | { kind: "merge"; text: string; run: BoardRun };
export type Situation = {
  runs: BoardRun[];
  pipelines: EditablePipeline[];
  worktree: boolean;
  pending: Pending[];
  merging: Set<string>;
  /** The items whose cards stand in Open now: only these can be dragged along. */
  open: ReadonlySet<string>;
  titleOf(id: string): string;
};
type Words = Texts["board"];
const refused = (text: string): Move => ({ kind: "refused", text });

/** The items at work in the one checkout, which holds one run at a time. */
function checkoutItems({ pending, runs }: Situation) {
  const busy =
    pending.find((start) => !start.worktree) ??
    runs.find((run) => !run.worktree && phase(run) === "running");
  return busy?.items;
}

function blockedText(id: string, name: string, state: Situation, t: Words) {
  if (state.open.has(id)) return t.together(name);
  return state.worktree ? t.untilMerge(name) : t.untilDone(name);
}

function planStart(cards: Card[], state: Situation, t: Words): Move {
  const { pipelines, worktree } = state;
  if (!cards[0]) return refused(t.none);
  const names = new Set<string>();
  for (const { item } of cards) {
    if (item.disposition === "needs-info") return refused(t.info);
    if (item.disposition === "needs-triage") return refused(t.triage);
    if (item.disposition === "ready-for-human" && cards.length > 1)
      return refused(t.alone(item.title));
    const name = item.pipeline ?? "default";
    const pipeline = pipelines.find((p) => p.name === name);
    if (!pipeline) return refused(t.missing(name));
    if (pipeline.kind === "unusable") return refused(pipeline.cause);
    names.add(name);
  }
  const selected = new Set(cards.map((card) => card.item.id));
  for (const card of cards) {
    const index = card.item.blocked.findIndex((id) => !selected.has(id));
    if (index !== -1) {
      const id = card.item.blocked[index];
      if (id === undefined) throw new Error(t.reload);
      return refused(blockedText(id, card.blocked[index] ?? id, state, t));
    }
  }
  if (cards[0].item.disposition === "ready-for-human")
    return { kind: "talk", text: t.opensTalk };
  const busy = checkoutItems(state);
  if (!worktree && busy) return refused(t.busy(busy.map(state.titleOf)));
  const items: string[] = [];
  while (selected.size) {
    const next = cards.find(
      ({ item }) =>
        selected.has(item.id) && !item.blocked.some((id) => selected.has(id)),
    );
    if (!next) return refused(t.blocked([...selected].join(", ")));
    selected.delete(next.item.id);
    items.push(next.item.id);
  }
  const pipeline =
    names.size === 1 ? (cards[0].item.pipeline ?? "default") : null;
  return {
    kind: "start",
    start: { items, pipeline, worktree },
    text:
      pipeline === null
        ? t.mixed(items.length)
        : t.starts(items.length, pipeline),
  };
}

/** Both the target hint and release use the same decision. Selection follows board order. */
export function planMove(
  cards: Card[],
  to: Lane,
  state: Situation,
  t: Words,
): Move {
  if (!cards[0]) return refused(t.none);
  const { lane, run, item } = cards[0];
  if (lane === to) return { kind: "stay", text: "" };
  if (lane === "open")
    return to === "active"
      ? planStart(cards, state, t)
      : refused(t.onlyFinished);
  if (lane === "done") return refused(t.delivered);
  const pending = state.pending.find((start) => start.items.includes(item.id));
  if (pending) {
    const undoable = pending.pipeline === null || pending.left > 0;
    return refused(undoable ? t.aboutToStart : t.pending);
  }
  if (to === "done" && run && phase(run) === "merge") {
    if (state.merging.has(run.runId)) return refused(t.pending);
    if (
      run.unmet.length ||
      cards.some((card) => card.item.delivery === "unmet")
    )
      return refused(t.unmet);
    return {
      kind: "merge",
      run,
      text: run.items.length > 1 ? t.mergeGroup : t.mergeRun,
    };
  }
  return refused(to === "open" ? t.locked : t.unfinished);
}
