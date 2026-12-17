import type {
  Delivery,
  Disposition,
  ItemStatus,
} from "../../../logic/work.contract/index.ts";
import {
  awaitsMerge,
  type BoardRun,
  type EditablePipeline,
  type WorkList,
} from "../../ui-facade.contract/index.ts";
import { badgeOf, type LiveInputs } from "../map/live-model.ts";
import { runState } from "../runs/model.ts";
import type { Texts } from "../texts/index.ts";

export type WorkContent = Extract<WorkList, { kind: "content" }>;
export type Lane = "open" | "active" | "done";
export type Item = {
  id: string;
  title: string;
  type: "story" | "bug" | "todo" | "debt";
  parent: string | null;
  blocked: string[];
  disposition: Disposition | null;
  delivery: Delivery;
  delivered: boolean;
  awaitsReview: boolean;
  pipeline?: string;
  done: string | null;
  deliveredAt?: string;
};
export type RunPhase =
  | "none"
  | "running"
  | "merge"
  | "stopped"
  | "finished"
  | "unknown"
  | "unreadable";

export function phase(run: BoardRun | undefined): RunPhase {
  if (!run) return "none";
  return awaitsMerge(run, run.now) ? "merge" : runState(run.now).state;
}

export function laneOf(
  item: Pick<Item, "delivered" | "disposition" | "delivery" | "awaitsReview">,
  run: RunPhase,
): Lane {
  if (run === "running" || run === "merge") return "active";
  if (item.delivered || item.disposition === "wontfix") return "done";
  if (run === "stopped") return "open";
  return item.awaitsReview || item.delivery === "unmet" ? "active" : "open";
}

export function itemsOf(work: WorkContent): Item[] {
  const facts = work.board;
  if (!facts)
    throw new Error("work.list: missing board data. Restart the plugin.");
  const entries = work.items.flatMap((item): Item[] => {
    const { type, delivery, delivered, awaitsReview } = item;
    if (type === "epic" || type === "feature") return [];
    if (delivery === null || delivered === null || awaitsReview === null)
      throw new Error(
        `work.list: missing delivery for ${item.id}. Check the work store.`,
      );
    return [{ ...item, type, delivery, delivered, awaitsReview }];
  });
  const debts = facts.debts.map((debt) => ({
    ...debt,
    type: "debt" as const,
    parent: null,
    blocked: [],
    disposition: null,
    done: null,
  }));
  return [...entries, ...debts].map((item) => {
    const pipeline = Object.hasOwn(facts.pipelines, item.id)
      ? facts.pipelines[item.id]
      : undefined;
    const deliveredAt = Object.hasOwn(facts.deliveredAt, item.id)
      ? facts.deliveredAt[item.id]
      : undefined;
    return {
      ...item,
      ...(pipeline === undefined ? {} : { pipeline }),
      ...(deliveredAt === undefined ? {} : { deliveredAt }),
    };
  });
}

export const donePeriods = ["today", "week", "all"] as const;
export type DonePeriod = (typeof donePeriods)[number];
export type Filters = {
  scope: string;
  todo: boolean;
  debt: boolean;
  done: DonePeriod;
};
export type BoardInput = {
  items: Item[];
  tree: readonly Pick<ItemStatus, "id" | "title" | "parent" | "type">[];
  runs: BoardRun[];
  live: LiveInputs;
  pipelines: EditablePipeline[];
  defaultAgent: string;
  filters: Filters;
  now: number;
};
type Words = Texts["board"];
export type Card = ReturnType<typeof cardOf>;

function attention(
  item: Item,
  run: BoardRun | undefined,
  waiting: boolean,
  pipelines: EditablePipeline[],
  t: Words,
) {
  const state = phase(run);
  if (waiting) return t.waiting;
  if (state === "merge")
    return run?.unmet.includes(item.id) || item.delivery === "unmet"
      ? t.unmet
      : t.merge;
  if (state === "stopped")
    return run?.now.kind === "known" &&
      run.now.tasks.some((task) => task.state === "failed")
      ? t.failed
      : t.stopped;
  if (run?.now.kind === "unreadable") return run.now.cause;
  if (state === "unknown") return t.unknown;
  if (state === "running") return null;
  if (item.delivery === "unmet") return t.unmet;
  if (item.disposition === "needs-info") return t.info;
  if (item.disposition === "needs-triage") return t.triage;
  const name = item.pipeline ?? "default";
  const pipeline = pipelines.find((p) => p.name === name);
  if (!pipeline) return t.missing(name);
  return pipeline.kind === "unusable" ? pipeline.cause : null;
}

function cardOf(item: Item, input: BoardInput, t: Words) {
  const run = input.runs.find((run) => run.items.includes(item.id));
  const state = phase(run);
  const lane = laneOf(item, state);
  const badge =
    input.live.workers.find((worker) => worker.story === item.id) ??
    badgeOf(input.live, item.id);
  const waiting = badge?.state === "waiting" || badge?.state === "blocked";
  const reason =
    lane === "done" ? null : attention(item, run, waiting, input.pipelines, t);
  const tasks =
    run?.now.kind === "known"
      ? run.now.tasks.filter((task) => task.title.startsWith(`${item.id} `))
      : [];
  const steps = tasks.map((task) => ({
    name: task.title.slice(item.id.length + 1),
    state: task.state,
    current: task.worker !== null && state === "running",
  }));
  const current = tasks.find((task) => task.worker !== null);
  const start = current && run?.starts[current.taskId];
  const minutes =
    start === undefined
      ? null
      : Math.max(0, Math.floor((input.now - start) / 60000));

  const pipeline = lane === "active" && run ? run.pipeline : item.pipeline;
  const setup = input.pipelines.find((p) => p.name === (pipeline ?? "default"));
  const stepName = steps.find((step) => step.current)?.name;
  const setupAgent =
    setup?.kind === "usable"
      ? setup.steps.find((step) => step.id === stepName)?.agent
      : null;
  const agent = badge?.agent ?? setupAgent ?? input.defaultAgent;
  if (lane === "active" && !steps.length && setup?.kind === "usable")
    for (const step of setup.steps)
      if (step.kind !== "fix")
        steps.push({ name: step.id, state: "open", current: false });
  const title = (id: string) =>
    input.tree.find((entry) => entry.id === id)?.title ?? id;
  const blocked = item.blocked.map(title);
  return {
    item,
    lane,
    reason,
    waiting,
    mergeMissing: reason === t.merge,
    steps,
    pipeline,
    minutes,
    agent,
    blocked,
    run,
    feature: item.parent === null ? null : title(item.parent),
  };
}

/** Cards that need the user first. */
export const marked = (a: Card, b: Card) =>
  Number(b.reason !== null) - Number(a.reason !== null);

/** Local midnight of today or of this week's Monday. */
function startOf(period: "today" | "week", now: number) {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  if (period === "week") day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day.getTime();
}

/** A date without a time is a local day; `Date.parse` would read it as UTC. */
const timeOf = (date: string) =>
  Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00` : date);

export function columns(input: BoardInput, t: Words) {
  const { scope, todo, debt } = input.filters;
  const visible = input.items.filter((item) => {
    if ((item.type === "todo" && !todo) || (item.type === "debt" && !debt))
      return false;
    if (!scope) return true;
    let parent = item.parent;
    while (parent !== null) {
      if (parent === scope) return true;
      parent = input.tree.find((entry) => entry.id === parent)?.parent ?? null;
    }
    return false;
  });
  const lanes: Record<Lane, Card[]> = { open: [], active: [], done: [] };
  for (const item of visible) {
    const card = cardOf(item, input, t);
    lanes[card.lane].push(card);
  }
  lanes.open.sort(marked);
  lanes.active.sort(marked);
  const date = (card: Card) =>
    card.item.done ?? card.item.deliveredAt ?? card.run?.started;
  lanes.done.sort((a, b) => {
    const first = date(a),
      second = date(b);
    if (!first) return second ? 1 : 0;
    if (!second) return -1;
    return timeOf(second) - timeOf(first);
  });
  if (input.filters.done !== "all") {
    const since = startOf(input.filters.done, input.now);
    lanes.done = lanes.done.filter((card) => {
      const finished = date(card);
      return finished !== undefined && timeOf(finished) >= since;
    });
  }
  return lanes;
}
