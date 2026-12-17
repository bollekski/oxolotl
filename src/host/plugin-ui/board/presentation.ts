import type { BoardRun } from "../../ui-facade.contract/index.ts";
import type { Texts } from "../texts/index.ts";
import type { Actions } from "./actions.ts";
import { type Card, type Lane, marked } from "./model.ts";
import type { Pending } from "./moves.ts";

type Columns = Record<Lane, Card[]>;
export function applyActions(
  cards: Columns,
  actions: Actions,
  t: Texts["board"],
) {
  for (const lane of ["open", "active"] as const) {
    for (const card of cards[lane]) {
      const error =
        lane === "active" && card.run
          ? actions.errors.get(card.run.runId)
          : actions.errors.get(card.item.id);
      if (error) card.reason = error;
      if (card.run && actions.merging.has(card.run.runId))
        card.reason = t.pending;
    }
  }
  for (const start of actions.pending) {
    for (const id of start.items) {
      const index = cards.open.findIndex((card) => card.item.id === id);
      if (index < 0) continue;
      const [card] = cards.open.splice(index, 1);
      if (!card) throw new Error(t.reload);
      cards.active.unshift({
        ...card,
        lane: "active",
        run: undefined,
        reason: null,
        pipeline: start.pipeline ?? undefined,
      });
    }
  }
  cards.open.sort(marked);
  cards.active.sort(marked);
}
export function dragGroup(card: Card, columns: Columns, picked: Set<string>) {
  if (card.lane === "open" && picked.has(card.item.id))
    return columns.open.filter((c) => picked.has(c.item.id));
  if (card.lane === "active" && card.run)
    return [
      card,
      ...columns.active.filter((c) => c !== card && c.run === card.run),
    ];
  return [card];
}
/** A run of several items stands as one frame where its first card stands, in the order it works. */
export function grouped(cards: Card[], actions: Actions) {
  const framed = new Set<string>();
  const pending = new Set<Pending>();
  return cards.flatMap<{ members: Card[]; start?: Pending; run?: BoardRun }>(
    (card) => {
      const start = actions.pending.find((start) =>
        start.items.includes(card.item.id),
      );
      if (start && start.items.length > 1) {
        if (pending.has(start)) return [];
        pending.add(start);
        const members = start.items.flatMap((id) =>
          cards.filter((member) => member.item.id === id),
        );
        return [{ members, start }];
      }
      const { run } = card;
      if (!run || run.items.length === 1) return [{ members: [card] }];
      if (framed.has(run.runId)) return [];
      framed.add(run.runId);
      const members = run.items.flatMap((id) =>
        cards.filter((member) => member.run === run && member.item.id === id),
      );
      return [{ members, run }];
    },
  );
}

export function progress(run: BoardRun, t: Texts["board"]) {
  const tasks = run.now.kind === "known" ? run.now.tasks : [];
  const index = run.items.findIndex((id) =>
    tasks.some(
      (task) => task.title.startsWith(`${id} `) && task.state !== "completed",
    ),
  );
  const total = run.items.length;
  return t.progress(index === -1 ? total : index + 1, total);
}
export function cardStatus(card: Card, texts: Texts) {
  const t = texts.board;
  const steps = card.steps.map((step) => ({
    current: step.current,
    label: `${step.current ? "▶" : step.state === "completed" ? "✓" : step.state === "failed" ? "×" : "○"} ${step.name}`,
  }));
  const current = card.agent && steps.some((step) => step.current);
  function detail() {
    if (card.lane === "open") {
      if (card.blocked.length) return t.blocked(card.blocked.join(", "));
      if (!card.reason)
        return card.item.disposition === "ready-for-human" ? t.talk : t.ready;
    }
    if (card.lane === "active") {
      if (current && card.agent)
        return (
          texts.agentName(card.agent) +
          " · " +
          (card.minutes === null ? t.unavailable : t.minutes(card.minutes))
        );
      if (!card.reason && card.item.awaitsReview) return t.review;
      if (!card.reason && !steps.some((step) => step.current))
        return card.steps.every((step) => step.state === "completed")
          ? t.checked
          : t.notStarted;
    }
    return null;
  }
  return {
    steps,
    current,
    detail: detail(),
    sign: card.mergeMissing ? "branch" : "!",
    reason: card.reason,
  };
}
