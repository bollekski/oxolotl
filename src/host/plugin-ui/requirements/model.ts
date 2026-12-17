// The logic of the Requirements page without DOM: the page's state, the events that change it, and
// the view it draws from the work list and from `requirements.details`.
import type {
  DebtSize,
  DebtState,
  DebtStatus,
  Disposition,
  ItemStatus,
  TodoStatus,
  WorkItemType,
} from "../../../logic/work.contract/index.ts";
import type {
  CheckAnswer,
  ListMemory,
  RequirementsDetails,
  RequirementsTab,
  TalkReason,
  UncommittedAnswer,
} from "../../ui-facade.contract/index.ts";
import { type StartTarget, talkReasonOf } from "../start/model.ts";

/** What the page shows of `work.list`. */
export type PageData = {
  /** The name of the project. */
  project: string;
  /** Every work item, each parent before its children. */
  items: ItemStatus[];
  /** Every open todo. */
  todos: TodoStatus[];
  /** Every open and accepted debt. */
  debts: DebtStatus[];
  /** The ids of the stories and bugs a run may start for. */
  frontier: string[];
};

export type TabKey = RequirementsTab;

/** The chips of the head, in their order: each filters the tree by one deviation. */
const CHIP_KEYS = ["next", "waiting", "bugs", "review"] as const;
export type ChipKey = (typeof CHIP_KEYS)[number];

/** The state a row of the tree draws its sign for. */
export type RowState =
  | "todo"
  | "doing"
  | "done"
  | "blocked"
  | "raw"
  | "wontfix";

/** The dispositions that hold an item back from an agent. */
export type Triage = Extract<
  Disposition,
  "needs-triage" | "needs-info" | "ready-for-human"
>;

/** The one mark at the end of a row: its most pressing deviation. */
export type Mark =
  | { mark: "triage"; triage: Triage }
  | { mark: "review" }
  | { mark: "unmet" }
  /** `slug` is the last segment of the first blocker. */
  | { mark: "waits"; slug: string }
  | { mark: "bug" }
  | { mark: "due"; date: string }
  | { mark: "no-date" }
  | { mark: "debt"; size: DebtSize | null; state: DebtState };

/** Finished entries under one node, as a count: whether they are shown below it. */
export type Finished = { count: number; shown: boolean };

/** Ticked criteria of a unit, or delivered units below a container. */
export type Progress = {
  kind: "criteria" | "units";
  done: number;
  total: number;
};

/** One line of the tab "Tree". `depth` is the number of ancestors in the list. */
export type TreeRow = {
  id: string;
  type: WorkItemType;
  title: string;
  depth: number;
  /** The id of the row's node above in the tree; null for a root. */
  parent: string | null;
  state: RowState;
  /** In the frontier: a run may start for it. */
  next: boolean;
  /** An open story, bug or container awaiting a talk, which the dialog "Start" starts at. */
  startable: boolean;
  /** Why its start is a talk with the user, else null. */
  talk: TalkReason | null;
  progress: Progress | null;
  mark: Mark | null;
  /** Whether the node shows its children; null for an entry without any. */
  expanded: boolean | null;
  /** The finished children the row counts as "✓ n"; null without any or under a filter. */
  finished: Finished | null;
};

/** One line of the tabs "Todos" and "Debts". */
export type FlatRow = {
  id: string;
  kind: "todo" | "debt";
  talk: TalkReason | null;
  title: string;
  /** Delivered: nothing is left to do. */
  done: boolean;
  /** An open todo, which "Done" finishes. */
  finishable: boolean;
  /** An open todo or debt, which the dialog "Start" starts at. */
  startable: boolean;
  mark: Mark | null;
};

type TabList =
  /** `rootFinished` counts the finished roots of the tree, null without one. */
  | { tab: "tree"; rows: TreeRow[]; rootFinished: Finished | null }
  | { tab: "todos"; rows: FlatRow[]; finished: Finished | null }
  | { tab: "debts"; rows: FlatRow[] };

/**
 * The signal of the head for `check` and the uncommitted files: none while both are clean; quiet
 * with the count of warnings and uncommitted files; an error with the count of errors, each failed
 * question counting one.
 */
export type Signal =
  | { level: "none" }
  | { level: "quiet" | "error"; count: number };

/** The requests that act from the page itself; only the latest of each sets or clears a failure. */
export type ActKind = "open" | "done" | "sourceControl";

/** The last failed request of the page: what it was about and why it failed. */
export type Failure = {
  act: ActKind;
  /** The entry it was about; "" for Source Control. */
  subject: string;
  cause: string;
};

export type PageView = {
  project: string;
  tabs: { key: TabKey; open: number }[];
  chips: { key: ChipKey; count: number }[];
  list: TabList;
  /** What `requirements.details` answered last; null until it answers. */
  details: RequirementsDetails | null;
  signal: Signal;
  chip: ChipKey | null;
  /** A search or chip filters the tree. */
  filtered: boolean;
  findingsOpen: boolean;
  failure: Failure | null;
  /** The ids of the todos whose "Done" is still out. */
  finishing: ReadonlySet<string>;
};

/** The types the tab "Tree" lists; todos and debts have tabs of their own. */
const TREE_TYPES: readonly WorkItemType[] = ["epic", "feature", "story", "bug"];

/** The key of the finished roots in a fold: no id is empty. */
export const ROOT_KEY = "";

/**
 * What the tab "Tree" folds, by node id: `open` the nodes that show their children, `done` the
 * nodes whose finished children show.
 */
type Fold = { open: ReadonlySet<string>; done: ReadonlySet<string> };

type TreeFilter = { query: string; chip: ChipKey | null };

export type PageState = {
  readonly data: PageData;
  readonly details: RequirementsDetails | null;
  readonly tab: TabKey;
  readonly showDone: boolean;
  readonly filter: TreeFilter;
  readonly findingsOpen: boolean;
  readonly fold: Fold;
  /**
   * The nodes the user closed under the current search or chip. A filter opens every match; a
   * new filter forgets these, so the fold from before it shows again once it clears.
   */
  readonly filterClosed: ReadonlySet<string>;
  /** Whether the user has folded the tree, so its open nodes are theirs to remember. */
  readonly folded: boolean;
  readonly failure: Failure | null;
  readonly latest: Readonly<Partial<Record<ActKind, number>>>;
  readonly finishing: ReadonlySet<string>;
};

/**
 * What the page and its user do: a new work list or details, a click or a typed search; `sent`
 * and `answered` frame a request that acts, `ticket` telling its answers apart.
 */
export type PageEvent =
  | { kind: "listed"; data: PageData }
  | { kind: "detailed"; details: RequirementsDetails }
  | { kind: "tab"; tab: TabKey }
  | { kind: "showDone" }
  | { kind: "query"; query: string }
  | { kind: "chip"; chip: ChipKey }
  | { kind: "findings" }
  | { kind: "expand"; id: string; open: boolean }
  | { kind: "finished"; key: string }
  | { kind: "sent"; act: ActKind; ticket: number; subject: string }
  /** `cause` is null for a request that worked. */
  | {
      kind: "answered";
      act: ActKind;
      ticket: number;
      subject: string;
      cause: string | null;
    };

/**
 * The page as it opens: on the tab, with the search and with the open nodes of `memory`. Without
 * open nodes to restore, those that lead to something pressing are open.
 */
export function initialPage(data: PageData, memory: ListMemory): PageState {
  const { tab, query, open } = memory;
  return {
    data,
    details: null,
    tab,
    showDone: false,
    filter: { query, chip: null },
    findingsOpen: false,
    fold:
      open === null
        ? initialFold(treeOf(data))
        : { open: new Set(open), done: new Set() },
    folded: open !== null,
    filterClosed: new Set(),
    failure: null,
    latest: {},
    finishing: new Set(),
  };
}

/** The page after `event`; the answer to an older request leaves the failure as it is. */
export function update(page: PageState, event: PageEvent): PageState {
  switch (event.kind) {
    case "listed":
      return { ...page, data: event.data };
    case "detailed": {
      const next = { ...page, details: event.details };
      // Without a signal the findings close, so a later one does not open them unasked.
      return signalOf(event.details).level === "none"
        ? { ...next, findingsOpen: false }
        : next;
    }
    case "tab":
      return { ...page, tab: event.tab };
    case "showDone":
      return { ...page, showDone: !page.showDone };
    case "query":
      return refiltered(page, { ...page.filter, query: event.query });
    case "chip":
      return refiltered(page, {
        ...page.filter,
        chip: page.filter.chip === event.chip ? null : event.chip,
      });
    case "findings":
      return { ...page, findingsOpen: !page.findingsOpen };
    case "expand":
      return filtering(page.filter)
        ? {
            ...page,
            filterClosed: withId(page.filterClosed, event.id, !event.open),
          }
        : folded(page, {
            ...page.fold,
            open: withId(page.fold.open, event.id, event.open),
          });
    case "finished":
      return folded(page, toggleFinished(page.fold, event.key));
    case "sent":
      return {
        ...page,
        latest: { ...page.latest, [event.act]: event.ticket },
        finishing:
          event.act === "done"
            ? new Set([...page.finishing, event.subject])
            : page.finishing,
      };
    case "answered": {
      const finishing = new Set(page.finishing);
      if (event.act === "done") finishing.delete(event.subject);
      if (page.latest[event.act] !== event.ticket)
        return { ...page, finishing };
      const { act, subject, cause } = event;
      const failure = cause === null ? null : { act, subject, cause };
      return { ...page, finishing, failure };
    }
  }
}

/** The page under `filter`; a filter that differs opens every match again. */
function refiltered(page: PageState, filter: TreeFilter): PageState {
  const same =
    filter.query === page.filter.query && filter.chip === page.filter.chip;
  return same ? page : { ...page, filter, filterClosed: new Set() };
}

/** The page with a new fold; one that opens or closes a node is the user's own from then on. */
function folded(page: PageState, fold: Fold): PageState {
  return { ...page, fold, folded: page.folded || fold.open !== page.fold.open };
}

/** What the editor remembers of the page: its tab, its search and the open nodes of its tree. */
export function listMemory(page: PageState): ListMemory {
  const { tab, filter, fold } = page;
  return {
    tab,
    query: filter.query,
    open: page.folded ? [...fold.open] : null,
  };
}

/** A press of a key outside the search: its modifiers and where the focus and the page are. */
type KeyPress = {
  key: string;
  modified: boolean;
  prevented: boolean;
  hidden: boolean;
  dialogOpen: boolean;
  inField: boolean;
};

/**
 * The page on the tab "Tree" when `press` takes the search to the focus: a plain `/` on a page
 * that shows, with no dialog open and no field holding the focus. Null for any other press.
 */
export function slash(page: PageState, press: KeyPress): PageState | null {
  const { key, modified, prevented, hidden, dialogOpen, inField } = press;
  if (key !== "/" || modified || prevented) return null;
  if (hidden || dialogOpen || inField) return null;
  return { ...page, tab: "tree" };
}

/** What the page draws for its state. */
export function pageView(page: PageState): PageView {
  const tree = treeOf(page.data);
  const todos = todoRows(page);
  const debts = debtRows(page);
  const open = (rows: FlatRow[]) => rows.filter((row) => !row.done).length;
  return {
    project: page.data.project,
    tabs: [
      {
        key: "tree",
        open: tree.items.filter((item) => !tree.finished(item)).length,
      },
      { key: "todos", open: open(todos) },
      { key: "debts", open: open(debts) },
    ],
    chips: CHIP_KEYS.map((key) => ({
      key,
      count: tree.items.filter((item) => tree.passes(key, item)).length,
    })),
    list: tabList(page, tree, todos, debts),
    details: page.details,
    signal: signalOf(page.details),
    chip: page.filter.chip,
    filtered: matcher(page.filter, tree) !== null,
    findingsOpen: page.findingsOpen,
    failure: page.failure,
    finishing: page.finishing,
  };
}

function tabList(
  page: PageState,
  tree: Tree,
  todos: FlatRow[],
  debts: FlatRow[],
): TabList {
  switch (page.tab) {
    case "tree":
      return {
        tab: "tree",
        rows: treeRows(tree, page),
        rootFinished:
          matcher(page.filter, tree) === null
            ? finishedOf(tree, tree.childrenOf(null), page.fold, ROOT_KEY)
            : null,
      };
    case "todos": {
      const count = todos.filter((row) => row.done).length;
      return {
        tab: "todos",
        rows: page.showDone ? todos : todos.filter((row) => !row.done),
        finished: count === 0 ? null : { count, shown: page.showDone },
      };
    }
    case "debts":
      return { tab: "debts", rows: debts };
  }
}

/** The signal of the head for what `requirements.details` answered. */
function signalOf(details: RequirementsDetails | null): Signal {
  if (details === null) return { level: "none" };
  if (details.kind !== "details") return { level: "error", count: 1 };
  const { check, uncommitted } = details;
  const errors = errorsOf(check) + (uncommitted.kind === "error" ? 1 : 0);
  if (errors > 0) return { level: "error", count: errors };
  const quiet = warningsOf(check) + filesOf(uncommitted);
  return quiet === 0 ? { level: "none" } : { level: "quiet", count: quiet };
}

function errorsOf(check: CheckAnswer): number {
  return check.kind === "error"
    ? 1
    : check.findings.filter((finding) => finding.severity === "error").length;
}

function warningsOf(check: CheckAnswer): number {
  return check.kind === "error"
    ? 0
    : check.findings.filter((finding) => finding.severity === "warning").length;
}

function filesOf(uncommitted: UncommittedAnswer): number {
  return uncommitted.kind === "files" ? uncommitted.count : 0;
}

/** The items of the tree with what the page derives of each. */
type Tree = {
  items: ItemStatus[];
  childrenOf(id: string | null): ItemStatus[];
  /** Delivered, wontfix, or a container whose units are all delivered. */
  finished(item: ItemStatus): boolean;
  passes(chip: ChipKey, item: ItemStatus): boolean;
  isNext(item: ItemStatus): boolean;
  /** The stories and bugs below a container that count: wontfix ones left out. */
  unitsBelow(item: ItemStatus): ItemStatus[];
};

const isUnit = (item: ItemStatus) =>
  item.type === "story" || item.type === "bug";

function treeOf({ items: all, frontier }: PageData): Tree {
  const items = all.filter((item) => TREE_TYPES.includes(item.type));
  const ids = new Set(items.map((item) => item.id));
  // An entry whose parent is not in the list is a root.
  const children = Map.groupBy(items, ({ parent }) =>
    parent !== null && ids.has(parent) ? parent : null,
  );
  const childrenOf = (id: string | null) => children.get(id) ?? [];
  const unitsBelow = (item: ItemStatus): ItemStatus[] =>
    childrenOf(item.id).flatMap((child) => [
      ...(isUnit(child) && child.disposition !== "wontfix" ? [child] : []),
      ...unitsBelow(child),
    ]);
  const finished = (item: ItemStatus) => {
    if (item.disposition === "wontfix") return true;
    if (isUnit(item)) return item.delivered === true;
    const units = unitsBelow(item);
    return units.length === 0
      ? item.delivered === true
      : units.every((unit) => unit.delivered === true);
  };
  const isNext = (item: ItemStatus) => frontier.includes(item.id);
  const tests: Record<ChipKey, (item: ItemStatus) => boolean> = {
    next: isNext,
    waiting: (item) => !finished(item) && item.blocked.length > 0,
    bugs: (item) => item.type === "bug" && !finished(item),
    review: (item) => item.awaitsReview === true,
  };
  return {
    items,
    childrenOf,
    finished,
    isNext,
    unitsBelow,
    passes: (chip, item) => tests[chip](item),
  };
}

/** Whether an item passes the search, title or id without case, and the chip; null for no filter. */
function matcher(
  filter: TreeFilter,
  tree: Tree,
): ((item: ItemStatus) => boolean) | null {
  if (!filtering(filter)) return null;
  const query = filter.query.trim().toLowerCase();
  const { chip } = filter;
  return (item) =>
    (query === "" ||
      item.title.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query)) &&
    (chip === null || tree.passes(chip, item));
}

/** Whether a search or a chip filters the tree. */
function filtering({ query, chip }: TreeFilter): boolean {
  return query.trim() !== "" || chip !== null;
}

/** The rows of the tree, every entry after its parent. */
function treeRows(tree: Tree, page: PageState): TreeRow[] {
  const matches = matcher(page.filter, tree);
  return matches === null
    ? foldedRows(tree, page.fold)
    : matchingRows(tree, matches, page.filterClosed);
}

/**
 * The rows without a filter: the unfinished children of an open node, the finished ones once the
 * fold asks for them.
 */
function foldedRows(tree: Tree, fold: Fold): TreeRow[] {
  const rows: TreeRow[] = [];
  /** Appends the rows under `parent` while `showing`; answers whether any shows. */
  const visit = (
    parent: string | null,
    depth: number,
    showing: boolean,
  ): boolean => {
    let any = false;
    for (const item of tree.childrenOf(parent)) {
      const at = rows.length;
      const kids = tree.childrenOf(item.id);
      const open = fold.open.has(item.id);
      const shown =
        showing && (!tree.finished(item) || fold.done.has(parent ?? ROOT_KEY));
      visit(item.id, depth + 1, shown && open);
      if (!shown) continue;
      rows.splice(at, 0, {
        ...rowOf(tree, item),
        depth,
        parent,
        expanded: kids.length === 0 ? null : open,
        finished: finishedOf(tree, kids, fold, item.id),
      });
      any = true;
    }
    return any;
  };
  visit(null, 0, true);
  return rows;
}

/**
 * The rows under a search or chip: only the matches and their ancestors, finished matches too,
 * each node open unless the user closed it under this filter.
 */
function matchingRows(
  tree: Tree,
  matches: (item: ItemStatus) => boolean,
  closed: ReadonlySet<string>,
): TreeRow[] {
  const rows: TreeRow[] = [];
  /** Appends the rows under `parent` while `showing`; answers whether any entry below matches. */
  const visit = (
    parent: string | null,
    depth: number,
    showing: boolean,
  ): boolean => {
    let any = false;
    for (const item of tree.childrenOf(parent)) {
      const at = rows.length;
      const open = !closed.has(item.id);
      const below = visit(item.id, depth + 1, showing && open);
      if (!matches(item) && !below) continue;
      any = true;
      if (!showing) continue;
      rows.splice(at, 0, {
        ...rowOf(tree, item),
        depth,
        parent,
        expanded: below ? open : null,
        finished: null,
      });
    }
    return any;
  };
  visit(null, 0, true);
  return rows;
}

/** The finished entries of `kids` that wait behind "✓ n" at the node `key`; null without any. */
function finishedOf(
  tree: Tree,
  kids: ItemStatus[],
  fold: Fold,
  key: string,
): Finished | null {
  const count = kids.filter((kid) => tree.finished(kid)).length;
  return count === 0 ? null : { count, shown: fold.done.has(key) };
}

function rowOf(tree: Tree, item: ItemStatus) {
  const state = stateOf(tree, item);
  const talk = talkReasonOf(item);
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    state,
    next: tree.isNext(item),
    startable:
      (isUnit(item) || talk !== null) &&
      state !== "done" &&
      state !== "wontfix",
    talk,
    progress: progressOf(tree, item),
    mark: markOf(tree, item, state),
  };
}

function stateOf(tree: Tree, item: ItemStatus): RowState {
  if (item.disposition === "wontfix") return "wontfix";
  if (tree.finished(item)) return "done";
  if (item.blocked.length > 0) return "blocked";
  if (isUnit(item)) return item.delivery === "open" ? "todo" : "doing";
  if (item.maturity === "raw") return "raw";
  const started = tree.unitsBelow(item).some((u) => u.delivery !== "open");
  return started ? "doing" : "todo";
}

function progressOf(tree: Tree, item: ItemStatus): Progress | null {
  if (isUnit(item)) {
    const { ticked, total } = item.progress.criteria;
    return total === 0 ? null : { kind: "criteria", done: ticked, total };
  }
  const units = tree.unitsBelow(item);
  if (units.length === 0) return null;
  const done = units.filter((unit) => unit.delivered === true).length;
  return { kind: "units", done, total: units.length };
}

/** The most pressing deviation of a row: triage, review, an unmet verdict, waiting, an open bug. */
function markOf(tree: Tree, item: ItemStatus, state: RowState): Mark | null {
  const { disposition } = item;
  if (
    disposition === "needs-triage" ||
    disposition === "needs-info" ||
    disposition === "ready-for-human"
  )
    return { mark: "triage", triage: disposition };
  if (item.awaitsReview === true) return { mark: "review" };
  if (item.delivery === "unmet") return { mark: "unmet" };
  const [blocker] = item.blocked;
  if (state === "blocked" && blocker !== undefined)
    return { mark: "waits", slug: blocker.slice(blocker.lastIndexOf("/") + 1) };
  if (item.type === "bug" && !tree.finished(item)) return { mark: "bug" };
  return null;
}

/**
 * The fold the tree starts with: open is every node with an entry below that is next, awaits its
 * review or is an open bug; no finished entry shows.
 */
function initialFold(tree: Tree): Fold {
  const pressing = (item: ItemStatus) =>
    tree.isNext(item) ||
    item.awaitsReview === true ||
    tree.passes("bugs", item);
  const open = new Set<string>();
  const visit = (id: string | null): boolean => {
    let any = false;
    for (const kid of tree.childrenOf(id))
      if (visit(kid.id) || pressing(kid)) any = true;
    if (any && id !== null) open.add(id);
    return any;
  };
  visit(null);
  return { open, done: new Set() };
}

/** "✓ n" at `key` shows or hides its finished children, and showing them opens a closed node. */
function toggleFinished(fold: Fold, key: string): Fold {
  const done = new Set(fold.done);
  if (done.delete(key)) return { ...fold, done };
  done.add(key);
  return {
    done,
    open: key === ROOT_KEY ? fold.open : new Set([...fold.open, key]),
  };
}

/** `ids` with `id` in it or out of it. */
function withId(
  ids: ReadonlySet<string>,
  id: string,
  member: boolean,
): ReadonlySet<string> {
  const next = new Set(ids);
  if (member) next.add(id);
  else next.delete(id);
  return next;
}

const byId = (a: { id: string }, b: { id: string }) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

/** The earliest date first, a todo without date after all with one, ties by id. */
function byDue(a: TodoStatus, b: TodoStatus): number {
  if (a.due === b.due) return byId(a, b);
  if (a.due === null) return 1;
  if (b.due === null) return -1;
  return a.due < b.due ? -1 : 1;
}

/** The list starts at an entry without preselecting a review. */
export function startTargetOf({
  id,
  title,
  talk,
}: Pick<StartTarget, "id" | "title" | "talk">): StartTarget {
  return { id, title, built: false, talk };
}

/** The open todos and, once the details arrived, the done ones. */
function todoRows({ data, details }: PageState): FlatRow[] {
  const known = details?.kind === "details" ? details : null;
  const todos = [...data.todos, ...(known?.doneTodos ?? [])].sort(byDue);
  const talks = new Map(
    data.items
      .filter((item) => item.type === "todo")
      .map((item) => [item.id, talkReasonOf(item)]),
  );
  return todos.map((todo) => {
    const review = known?.todoReviews.find((entry) => entry.id === todo.id);
    const finishable = todo.done === null;
    return {
      id: todo.id,
      kind: "todo",
      talk: talks.get(todo.id) ?? null,
      title: todo.title,
      done: !finishable && review === undefined,
      finishable,
      startable: finishable,
      mark: todoMark(todo, review),
    };
  });
}

function todoMark(
  todo: TodoStatus,
  review: { awaitsReview: boolean } | undefined,
): Mark | null {
  if (review !== undefined)
    return { mark: review.awaitsReview ? "review" : "unmet" };
  if (todo.done !== null) return null;
  return todo.due === null
    ? { mark: "no-date" }
    : { mark: "due", date: todo.due };
}

/** The open and accepted debts and, once the details arrived, those a review still holds. */
function debtRows({ data, details }: PageState): FlatRow[] {
  const held = details?.kind === "details" ? details.reviewDebts : [];
  const open = new Set(data.debts.map((debt) => debt.id));
  return [...data.debts, ...held].sort(byId).map((debt) => ({
    id: debt.id,
    kind: "debt",
    talk: null,
    title: debt.title,
    done: false,
    finishable: false,
    startable: open.has(debt.id),
    mark: debtMark(debt),
  }));
}

function debtMark(debt: DebtStatus): Mark {
  if (debt.awaitsReview) return { mark: "review" };
  if (debt.delivery === "unmet") return { mark: "unmet" };
  return { mark: "debt", size: debt.size, state: debt.state };
}
