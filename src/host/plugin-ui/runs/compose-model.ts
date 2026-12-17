// The page "Compose run" without DOM: what the user chose, and what compose-page.ts draws from
// it; the runs it would start come from compose-preview-model.ts. Every function that words
// something takes the texts. test/plugin-ui/compose-model.test.ts checks it with input and output.
import type {
  PipelineFinding,
  RunRequest,
} from "../../../logic/pipeline.contract/index.ts";
import type {
  AgentOffer,
  ComposedRun,
  ItemObstacle,
  LastStart,
  OfferedItem,
  PipelineCheck,
  RunsCheck,
  StepWorker,
} from "../../ui-facade.contract/index.ts";
import {
  changedSetups,
  effortWithoutModel,
  type SetupRow,
  setupRow,
  type TypedSetup,
} from "../step-setups.ts";
import type { Texts } from "../texts/index.ts";

/**
 * What the user put together. `ids` keep the order of the work. `off` names, per step after the
 * first, the chosen ids that skip it; a step it does not name runs for all. `max` holds the text
 * of the field as typed; empty sets no cap. `setups` holds, per step of the pipeline, the model
 * and effort typed for this run; a step it does not name keeps its own.
 */
export type Compose = ComposedRun;

/** A step of the chosen pipeline, as `runs.check` names it. */
export type PipelineStep = Extract<
  PipelineCheck,
  { kind: "ok" }
>["steps"][number];

/** The pipeline a run follows unless another one is picked. */
const preferred = (pipelines: string[]) =>
  pipelines.includes("default") ? "default" : (pipelines[0] ?? "default");

function offeredIds(offered: OfferedItem[]): Set<string> {
  return new Set(
    offered.filter((item) => item.type !== "feature").map((item) => item.id),
  );
}

/**
 * The page as it opens: the last start, as far as it is still offered, with the worktree choice of
 * the settings, not parallel.
 * `dropped` names the ids of the last start that are gone.
 */
export function prefill(
  last: LastStart | null,
  offered: OfferedItem[],
  pipelines: string[],
  worktree: boolean,
): { compose: Compose; dropped: string[] } {
  const fresh: Compose = {
    ids: [],
    off: {},
    max: "",
    setups: {},
    pipeline: preferred(pipelines),
    worktree,
    parallel: false,
  };
  if (last === null) return { compose: fresh, dropped: [] };
  const open = offeredIds(offered);
  const ids = last.items.filter((id) => open.has(id));
  return {
    compose: {
      ...fresh,
      ids,
      off: Object.fromEntries(
        Object.entries(last.only).map(([step, only]) => [
          step,
          ids.filter((id) => !only.includes(id)),
        ]),
      ),
      max: last.max === null ? "" : String(last.max),
      pipeline: pipelines.includes(last.pipeline)
        ? last.pipeline
        : fresh.pipeline,
    },
    dropped: last.items.filter((id) => !open.has(id)),
  };
}

/**
 * The compose for `ids`, such as a feature's stories: the open ones chosen with every step, in
 * the order of `ids`, along the last run's pipeline while it still exists; no cap.
 */
export function prefillChosen(
  ids: string[],
  last: LastStart | null,
  offered: OfferedItem[],
  pipelines: string[],
  worktree: boolean,
): Compose {
  const pipeline = last === null ? preferred(pipelines) : last.pipeline;
  return prefill(
    { items: ids, pipeline, only: {}, max: null },
    offered,
    pipelines,
    worktree,
  ).compose;
}

/**
 * The unfinished run after the worktree setting went from `before` to `now`: a worktree choice the
 * user made for this run stays, one that came from the setting follows it.
 */
export function followSetting(
  kept: Compose,
  before: boolean | null,
  now: boolean,
): Compose {
  return kept.worktree === before ? { ...kept, worktree: now } : kept;
}

/**
 * The unfinished run `kept`, as far as its items are still offered. A pipeline that is gone gives
 * way to the preferred one, and the steps left out and the setups typed for it go with it.
 * `dropped` names the ids that are gone.
 */
export function resume(
  kept: Compose,
  offered: OfferedItem[],
  pipelines: string[],
): { compose: Compose; dropped: string[] } {
  const open = offeredIds(offered);
  const ids = kept.ids.filter((id) => open.has(id));
  const compose: Compose = pipelines.includes(kept.pipeline)
    ? {
        ...kept,
        ids,
        off: Object.fromEntries(
          Object.entries(kept.off).map(([step, off]) => [
            step,
            off.filter((id) => open.has(id)),
          ]),
        ),
      }
    : { ...kept, ids, off: {}, setups: {}, pipeline: preferred(pipelines) };
  return { compose, dropped: kept.ids.filter((id) => !open.has(id)) };
}

/**
 * The compose for `ids`, such as a feature's stories, while the run `kept` is unfinished: they join
 * its selection, so nothing the user chose is lost. A kept run that still is what the page opens
 * with holds no choice of the user and gives way.
 */
export function joinChosen(
  ids: string[],
  kept: Compose,
  last: LastStart | null,
  offered: OfferedItem[],
  pipelines: string[],
  worktree: boolean,
): { compose: Compose; dropped: string[] } {
  const { compose, dropped } = resume(kept, offered, pipelines);
  const opening = prefill(last, offered, pipelines, worktree).compose;
  if (sameRun(compose, opening))
    return {
      compose: prefillChosen(ids, last, offered, pipelines, worktree),
      dropped: [],
    };
  const open = offeredIds(offered);
  const missing = ids.filter((id) => open.has(id) && !compose.ids.includes(id));
  return { compose: missing.reduce(toggle, compose), dropped };
}

/** Compares field by field: a run read back from the memory may hold its fields in another order. */
function sameRun(a: Compose, b: Compose): boolean {
  return (Object.keys(a) as (keyof Compose)[]).every(
    (field) => JSON.stringify(a[field]) === JSON.stringify(b[field]),
  );
}

/** A click on an offer: it goes to the end of the selection with every step, or leaves it when it was chosen. */
export function toggle(compose: Compose, id: string): Compose {
  const off = Object.fromEntries(
    Object.entries(compose.off).map(([step, ids]) => [
      step,
      ids.filter((i) => i !== id),
    ]),
  );
  if (!compose.ids.includes(id))
    return { ...compose, ids: [...compose.ids, id], off };
  return { ...compose, ids: compose.ids.filter((i) => i !== id), off };
}

/**
 * A click on an offer that stands for `ids`, the stories and bugs of a feature: while one is not
 * chosen, the missing ones go to the end in their order with every step; else all leave.
 */
export function toggleOffer(compose: Compose, ids: string[]): Compose {
  const missing = ids.filter((id) => !compose.ids.includes(id));
  return (missing.length > 0 ? missing : ids).reduce(toggle, compose);
}

/** Model and effort of a step typed for this run. */
export function typeSetup(
  compose: Compose,
  step: string,
  setup: TypedSetup,
): Compose {
  return { ...compose, setups: { ...compose.setups, [step]: setup } };
}

/** A click on the chip of `step` in the row of `id`. */
export function toggleStep(
  compose: Compose,
  step: string,
  id: string,
): Compose {
  const now = compose.off[step] ?? [];
  const next = now.includes(id) ? now.filter((i) => i !== id) : [...now, id];
  return { ...compose, off: { ...compose.off, [step]: next } };
}

/**
 * The button above the list that stands for `steps`: on for every chosen id while one lacks one
 * of them, else off for all.
 */
export function toggleStepsAll(compose: Compose, steps: string[]): Compose {
  const anyOff = steps.some((step) =>
    compose.ids.some((id) => (compose.off[step] ?? []).includes(id)),
  );
  const off = anyOff ? [] : compose.ids;
  return {
    ...compose,
    off: {
      ...compose.off,
      ...Object.fromEntries(steps.map((step) => [step, [...off]])),
    },
  };
}

/** Whether the chosen `id` gets the step; the first one holds for every id. */
export function gets(
  compose: Compose,
  step: PipelineStep,
  id: string,
): boolean {
  return step.first || !(compose.off[step.id] ?? []).includes(id);
}

/**
 * Puts the id at index `from` to index `to`; the ones between shift by one. A `to` outside the
 * list stops at its end, so an arrow key at the first or last place changes nothing.
 */
export function move<T>(ids: T[], from: number, to: number): T[] {
  const id = ids[from];
  if (id === undefined)
    throw new Error(
      `compose-model move: no id at index ${from} of ${ids.length}`,
    );
  const next = ids.filter((_, index) => index !== from);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
  return next;
}

/** The cap as typed: a whole number from 1, null when the field is empty, `invalid` else. */
function capOf(text: string): number | null | "invalid" {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  return /^[1-9][0-9]*$/.test(trimmed) ? Number(trimmed) : "invalid";
}

/** The chosen ids the run takes: all, or the first ones up to the cap; all while the cap is invalid. */
export function takenIds({ ids, max }: Compose): string[] {
  const cap = capOf(max);
  return cap === null || cap === "invalid" ? ids : ids.slice(0, cap);
}

/**
 * What `runs.start` gets for the steps of the chosen pipeline and the setups that differ from the
 * steps' own; null while the cap is no whole number from 1. A step every chosen id gets stays out
 * of `only`.
 */
export function startRequest(
  compose: Compose,
  steps: PipelineStep[],
  setups: RunRequest["setups"],
): RunRequest | null {
  const max = capOf(compose.max);
  if (max === "invalid") return null;
  const only: Record<string, string[]> = {};
  for (const step of steps.filter((step) => !step.first)) {
    const subset = compose.ids.filter((id) => gets(compose, step, id));
    if (subset.length < compose.ids.length) only[step.id] = subset;
  }
  return {
    items: compose.ids,
    pipeline: compose.pipeline,
    worktree: compose.worktree,
    coordinator: null,
    parallel: compose.worktree && compose.parallel,
    max,
    only,
    setups,
  };
}

/** The one mark of an offer. */
type OfferMark = { text: string; tone: "quiet" | "accent" | "danger" };
/**
 * One line of the offer. `parent` is a feature that stands for its stories and bugs, `child` one
 * of them below it, `single` any other offer. `ids` are what a click chooses; `chosen` says how
 * many of them are.
 */
export type Offer = {
  id: string;
  title: string;
  mark: OfferMark | null;
  ids: string[];
  chosen: "all" | "some" | "none";
  kind: "parent" | "child" | "single";
};
/** `count` is the number of lines a click on them chooses alone: every line but a feature's. */
type OfferGroup = { name: string; count: number; offers: Offer[] };
/** A step after the first in a chosen row; the first runs for every item and has no chip. */
type Chip = { step: string; on: boolean };
/** `mark` names the steps the row skips, `why` the reason the start check rejects this id; null when none. */
export type Pick = {
  pos: number;
  id: string;
  title: string;
  chips: Chip[];
  mark: string | null;
  why: string | null;
};
/** A button above the list, one per step after the first. `all`: every chosen id gets its `steps`. */
type StepButton = {
  key: string;
  steps: string[];
  label: string;
  action: string;
  all: boolean;
};
/** One start condition as the page lists it. */
export type PreRow = { label: string; ok: boolean; reason: string | null };
/**
 * The section "Preconditions": nothing to check yet (the foot says why), the check is out, it
 * failed, or its conditions split into the missing ones and the met ones.
 */
export type PreView =
  | { kind: "none" }
  | { kind: "checking" }
  | { kind: "bad"; text: string }
  | {
      kind: "list";
      missing: PreRow[];
      met: PreRow[];
      metText: string | null;
    };

export type ComposeView = {
  /**
   * "Stories and bugs" as a tree of features and their stories and bugs by id, "Debts" by id,
   * "Todos" by due date; only what the search finds, a group without offer left out.
   */
  groups: OfferGroup[];
  /** Why the offer shows no line: nothing to start, or nothing matches the search, which `clear` then offers to empty. */
  offerNote: { text: string; clear: boolean } | null;
  /** The ids of the last start that are no longer offered, with a line that counts them. */
  dropped: { text: string; ids: string[] } | null;
  picks: Pick[];
  stepButtons: StepButton[];
  /** The step ids of the pipeline, empty while it is unknown. */
  steps: string[];
  /** Each step, the fix step last, with the model and effort this run gives it; empty while the pipeline is unknown. */
  setups: SetupRow[];
  /** One tag per filled parameter the start sends. */
  tags: string[];
  /** What `runs.start` gets; null while the cap is invalid or the pipeline unknown. */
  request: RunRequest | null;
  pre: PreView;
  /** Why "Start run" is locked, then what it starts: `3 tasks · build 3 · verify 2`. */
  foot: string;
  /** The foot names something that blocks the start and shows in the danger color. */
  footBad: boolean;
  canStart: boolean;
};

/**
 * What the view is made of. `steps` are those of the chosen pipeline and `fix` its fix step,
 * null while unknown; `offers` the models and efforts the runner offers per installed agent.
 * `checks` is the answer of `runs.check` for exactly this selection, null while it is out.
 * `query` is the text of the search.
 */
export type ComposeInput = {
  items: OfferedItem[];
  dropped: string[];
  compose: Compose;
  steps: PipelineStep[] | null;
  fix: StepWorker | null;
  offers: AgentOffer[];
  checks: Exclude<RunsCheck, { kind: "no-workspace" }> | null;
  query: string;
};

const isUnit = (item: OfferedItem) =>
  item.type === "story" || item.type === "bug";

const byId = (a: OfferedItem, b: OfferedItem) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

/** The earliest due first, todos without one last. */
const byDue = (a: OfferedItem, b: OfferedItem) =>
  a.due === b.due
    ? byId(a, b)
    : a.due === null
      ? 1
      : b.due === null || a.due < b.due
        ? -1
        : 1;

function markOf(item: OfferedItem, texts: Texts): OfferMark | null {
  const c = texts.compose;
  if (item.blocked) return { text: c.blocked, tone: "quiet" };
  if (item.type === "bug") return { text: c.bug, tone: "danger" };
  if (item.due !== null) return { text: c.due(item.due), tone: "accent" };
  return null;
}

/** Whether the search `query`, lower case and trimmed, finds the item by title or id; an empty one finds all. */
const finds = (item: OfferedItem, query: string) =>
  query === "" || `${item.title}\n${item.id}`.toLowerCase().includes(query);

function single(
  item: OfferedItem,
  chosen: string[],
  kind: "child" | "single",
  texts: Texts,
): Offer {
  return {
    id: item.id,
    title: item.title,
    mark: markOf(item, texts),
    ids: [item.id],
    chosen: chosen.includes(item.id) ? "all" : "none",
    kind,
  };
}

function parent(
  item: OfferedItem,
  members: string[],
  chosen: string[],
  texts: Texts,
): Offer {
  const n = members.filter((id) => chosen.includes(id)).length;
  const state = n === 0 ? "none" : n === members.length ? "all" : "some";
  const mark: OfferMark | null =
    state === "some"
      ? { text: texts.compose.someChosen(n, members.length), tone: "quiet" }
      : null;
  return {
    id: item.id,
    title: item.title,
    mark,
    ids: members,
    chosen: state,
    kind: "parent",
  };
}

/**
 * The stories and bugs as a tree: a feature with offered stories or bugs heads them, any other one
 * stands alone, all heads by id. A feature the search finds shows all of its own; a story or bug
 * it finds shows its feature with it.
 */
function unitTree(
  items: OfferedItem[],
  chosen: string[],
  query: string,
  texts: Texts,
): Offer[] {
  const units = items.filter(isUnit).sort(byId);
  const below = (feature: OfferedItem) =>
    units.filter((unit) => unit.parent === feature.id);
  const features = items.filter(
    (item) => item.type === "feature" && below(item).length > 0,
  );
  const heads = [
    ...features,
    ...units.filter((unit) => !features.some((f) => f.id === unit.parent)),
  ].sort(byId);
  return heads.flatMap((head) => {
    if (isUnit(head))
      return finds(head, query) ? [single(head, chosen, "single", texts)] : [];
    const own = below(head);
    const shown = finds(head, query)
      ? own
      : own.filter((unit) => finds(unit, query));
    if (shown.length === 0) return [];
    // The head stands for what it shows: a story the search hides stays out of its click.
    return [
      parent(
        head,
        shown.map((unit) => unit.id),
        chosen,
        texts,
      ),
      ...shown.map((unit) => single(unit, chosen, "child", texts)),
    ];
  });
}

/** The groups of the offer in their order, with the search applied, and why none shows. */
function offerView(
  { items, compose, query: rawQuery }: ComposeInput,
  texts: Texts,
): { groups: OfferGroup[]; offerNote: ComposeView["offerNote"] } {
  const c = texts.compose;
  const query = rawQuery.trim().toLowerCase();
  const flat = (type: OfferedItem["type"], order: typeof byId) =>
    items
      .filter((item) => item.type === type && finds(item, query))
      .sort(order)
      .map((item) => single(item, compose.ids, "single", texts));
  const groups = [
    { name: c.tasks, offers: unitTree(items, compose.ids, query, texts) },
    { name: c.debts, offers: flat("debt", byId) },
    { name: c.todos, offers: flat("todo", byDue) },
  ]
    .filter((group) => group.offers.length > 0)
    .map((group) => ({
      ...group,
      count: group.offers.filter((offer) => offer.kind !== "parent").length,
    }));
  if (groups.length > 0) return { groups, offerNote: null };
  return {
    groups,
    offerNote:
      query === ""
        ? { text: c.noOffers, clear: false }
        : { text: c.noHits(rawQuery.trim()), clear: true },
  };
}

export function obstacleText(obstacle: ItemObstacle, texts: Texts): string {
  const o = texts.compose.obstacle;
  switch (obstacle.kind) {
    case "closed":
      return o.closed;
    case "delivery":
      return o.delivery(texts.map.deliveries[obstacle.delivery]);
    case "blocked":
      return o.blocked(obstacle.by);
    case "disposition":
      return o.disposition(obstacle.disposition);
    case "outside":
      return o.outside;
  }
}

export function findingText(finding: PipelineFinding, texts: Texts): string {
  const f = texts.compose.finding;
  switch (finding.rule) {
    case "unknown-step":
      return f[finding.rule](finding.step);
    case "wrong-kind":
      return f[finding.rule](finding.step, finding.kind, finding.place);
    case "unknown-dep":
      return f[finding.rule](finding.step, finding.dep);
    case "duplicate-step":
    case "round-step-id":
      return f[finding.rule](finding.step);
    case "dep-cycle":
      return f[finding.rule](finding.steps);
    case "missing-pipeline":
      return f[finding.rule]();
  }
}

function picksView(input: ComposeInput, texts: Texts): Pick[] {
  const { items, compose, steps, checks } = input;
  const titles = new Map(items.map((item) => [item.id, item.title]));
  const taken = new Set(takenIds(compose));
  return compose.ids.map((id, index) => {
    const title = titles.get(id);
    if (title === undefined)
      throw new Error(
        `compose-model: chosen id ${id} is not in the offer of runs.offer; a bug in the page, report it`,
      );
    const obstacle =
      checks?.kind === "checks"
        ? checks.items.find((check) => check.id === id)?.obstacle
        : null;
    const chips = (steps ?? [])
      .filter((step) => !step.first)
      .map((step) => ({ step: step.id, on: gets(compose, step, id) }));
    const skipped = chips.filter((chip) => !chip.on).map((chip) => chip.step);
    const mark = !taken.has(id)
      ? texts.compose.beyondCap
      : skipped.length === 0
        ? null
        : texts.compose.without(skipped);
    const why = obstacle ? obstacleText(obstacle, texts) : null;
    return { pos: index + 1, id, title, chips, mark, why };
  });
}

/** How many of `ids` get every one of the steps. */
function reachOf(
  compose: Compose,
  steps: PipelineStep[],
  ids: string[],
): number {
  return ids.filter((id) => steps.every((step) => gets(compose, step, id)))
    .length;
}

/** One button per step after the first. */
function stepButtons(
  compose: Compose,
  steps: PipelineStep[],
  texts: Texts,
): StepButton[] {
  const c = texts.compose;
  const total = compose.ids.length;
  return steps
    .filter((step) => !step.first)
    .map((step) => {
      const n = reachOf(compose, [step], compose.ids);
      const all = n === total;
      return {
        key: `step:${step.id}`,
        steps: [step.id],
        all,
        label: all ? c.stepAll(step.id) : c.stepSome(step.id, n, total),
        action: c.stepAllLabel(step.id, all),
      };
    });
}

/** The pipeline first, then every id the run takes. */
function rowsOf(
  checks: Extract<RunsCheck, { kind: "checks" }>,
  pipeline: string,
  texts: Texts,
): PreRow[] {
  const c = texts.compose;
  const checked = checks.pipeline;
  const pipelineRows: PreRow[] =
    checked.kind === "ok"
      ? [{ label: c.pipelineValid(pipeline), ok: true, reason: null }]
      : checked.kind === "error"
        ? [
            {
              label: c.pipelineBroken(pipeline),
              ok: false,
              reason: checked.cause,
            },
          ]
        : checked.findings.map((finding) => ({
            label: `${c.pipelineBroken(pipeline)} · ${finding.file}`,
            ok: false,
            reason: findingText(finding, texts),
          }));
  return [
    ...pipelineRows,
    ...checks.items.map(({ id, obstacle }) =>
      obstacle === null
        ? { label: c.canRun(id), ok: true, reason: null }
        : {
            label: c.cannotRun(id),
            ok: false,
            reason:
              `${obstacleText(obstacle, texts)} ${c.obstacleNext[obstacle.kind]}`.trim(),
          },
    ),
  ];
}

/** Nothing to check while nothing is chosen; else the check's answer. */
function preView(input: ComposeInput, texts: Texts): PreView {
  const { compose, checks } = input;
  if (checks === null)
    return compose.ids.length === 0 ? { kind: "none" } : { kind: "checking" };
  if (checks.kind === "error") return { kind: "bad", text: checks.cause };
  const rows = rowsOf(checks, compose.pipeline, texts);
  const missing = rows.filter((row) => !row.ok);
  // Without a selection only a broken pipeline is worth a card.
  if (compose.ids.length === 0 && missing.length === 0) return { kind: "none" };
  const met = rows.filter((row) => row.ok);
  const c = texts.compose;
  const metText =
    met.length === 0
      ? null
      : missing.length === 0
        ? c.preMet(met.length)
        : c.preMoreMet(met.length);
  return { kind: "list", missing, met, metText };
}

/** The first reason that holds the start, and whether it blocks; only a passed check lets it go. */
function lockOf(
  { compose, checks }: ComposeInput,
  pre: PreView,
  setups: SetupRow[],
  texts: Texts,
): { reason: string | null; blocks: boolean } {
  const c = texts.compose;
  const holds = (reason: string) => ({ reason, blocks: false });
  const blocks = (reason: string) => ({ reason, blocks: true });
  if (capOf(compose.max) === "invalid") return holds(c.numberInvalid);
  const loose = effortWithoutModel(setups);
  if (loose !== null) return holds(c.setupEffort(loose));
  if (compose.ids.length === 0) return holds(c.noPicks);
  if (checks === null) return holds(c.checking);
  if (checks.kind === "error") return blocks(c.checkFailed);
  const missing = pre.kind === "list" ? pre.missing.length : 0;
  return missing > 0
    ? blocks(c.missing(missing))
    : { reason: null, blocks: false };
}

/** What the page shows. Every way the check is not passed locks the start; `runs.start` checks again. */
export function composeView(input: ComposeInput, texts: Texts): ComposeView {
  const c = texts.compose;
  const { compose, steps, fix } = input;
  const own = steps === null || fix === null ? [] : [...steps, fix];
  const setups = setupRows(input);
  const changed = changedSetups(own, setups);
  const request = steps === null ? null : startRequest(compose, steps, changed);
  const taken = takenIds(compose);
  const pre = preView(input, texts);
  const { reason, blocks: footBad } = lockOf(input, pre, setups, texts);
  const counts =
    taken.length === 0
      ? null
      : c.counts(
          taken.length,
          (steps ?? []).map((step) => [
            step.id,
            reachOf(compose, [step], taken),
          ]),
        );
  const max = compose.max.trim();
  return {
    ...offerView(input, texts),
    dropped:
      input.dropped.length === 0
        ? null
        : { text: c.dropped(input.dropped.length), ids: input.dropped },
    picks: picksView(input, texts),
    stepButtons: steps === null ? [] : stepButtons(compose, steps, texts),
    steps: (steps ?? []).map((step) => step.id),
    setups,
    tags: [
      ...(max === "" ? [] : [c.tagMax(max)]),
      ...Object.entries(changed).map(([step, setup]) =>
        c.tagSetup(step, setup.model ?? "", setup.effort ?? ""),
      ),
    ],
    request,
    pre,
    foot: [reason, counts].filter((part) => part !== null).join(" "),
    footBad,
    canStart: request !== null && reason === null,
  };
}

/** The steps, then the fix step, with what the user typed over their own model and effort. */
function setupRows({ steps, fix, offers, compose }: ComposeInput): SetupRow[] {
  if (steps === null || fix === null) return [];
  return [...steps, { ...fix, kind: "fix" as const }].map((step) =>
    setupRow(step, offers, compose.setups[step.id]),
  );
}
