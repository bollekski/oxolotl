import type { StoredDocument } from "../../data/document-store.contract/index.ts";
import type {
  Criterion,
  CriterionLinePrefix,
  DebtSize,
  DebtState,
  DebtTrigger,
  Disposition,
  NewDebt,
  NewItem,
  NewRecord,
  VerdictLinePrefix,
  WorkItemType,
} from "../../data/work-store.contract/index.ts";

// Work items with their derived dimensions (docs/domain-model.md, "Derived dimensions").

export {
  debtSizes,
  debtTriggers,
  dispositions,
  listFacts,
} from "../../data/work-store.contract/index.ts";

export type {
  Criterion,
  CriterionLinePrefix,
  DebtSize,
  DebtState,
  DebtTrigger,
  Disposition,
  NewDebt,
  NewItem,
  NewRecord,
  StoredDocument,
  VerdictLinePrefix,
  WorkItemType,
};

/** The pipeline an item or debt names, with the place where the user changes it. */
export type ItemPipeline = { id: string; location: string; name: string };

/** The `built` a record carried at an earlier commit (Work.builtAt). */
export type PastBuilt =
  /** The store's history holds the record's commits; `built` is null when it carried none. */
  | { kind: "tracked"; built: string | null }
  /** The store keeps no history in the project's commits, so it cannot tell. */
  | { kind: "untracked" };

/** How far a story, bug, todo or debt is. `accepted` needs approvals, which no release derives yet. */
export type Delivery = "open" | "built" | "verified" | "unmet" | "accepted";

/** How far an epic or feature is. `specified` needs approvals, which no release derives yet. */
export type Maturity = "raw" | "specified" | "cut";

export type Progress = {
  /** Units at or below the item, per delivery; a unit counts itself. */
  units: Record<Delivery, number>;
  /** Criteria of those units. */
  criteria: { ticked: number; total: number };
};

/** `bundled`: no item skill and no mapping, so the skill oxolotl ships for the purpose. */
export type EffectiveSkill = {
  name: string;
  source: "item" | "map" | "bundled";
};
export type NextItem = ItemStatus & { effectiveSkill?: EffectiveSkill };

export type ItemStatus = {
  /** The store confirms an external completion. */
  completed?: true;
  /** The stored record, when the caller requests it. */
  record?: WorkRecord;
  id: string;
  type: WorkItemType;
  title: string;
  parent: string | null;
  /** `blocked_by` of the item as written, met targets included; empty without the key. */
  blockedBy: string[];
  /** null for epic and feature. */
  delivery: Delivery | null;
  /**
   * Built without `review: required`, or verified or accepted; a done todo without
   * `review: required` too. For epic and feature true once the source completed it or when it was
   * delivered once and has no units below, else null: its units tell.
   */
  delivered: boolean | null;
  /** Built with `review: required` and no verdict. null for epic and feature. */
  awaitsReview: boolean | null;
  /** null for story, bug and todo. */
  maturity: Maturity | null;
  /** For a todo, the day from which it is due, YYYY-MM-DD; null without one and for every other type. */
  due: string | null;
  /** For a todo, `done` as written once it is done; null while open and for every other type. */
  done: string | null;
  /** Inherited from the nearest ancestor that has one; null if none has. */
  disposition: Disposition | null;
  /**
   * Ids of the targets in `blocked_by` of the item and its ancestors that are neither delivered
   * nor wontfix, own first; empty when the item is not blocked or is wontfix itself.
   */
  blocked: string[];
  /** Units at or below the item; wontfix units count nowhere. */
  progress: Progress;
};

/** Effective blockers declared on the item itself. */
export function directBlockersOf({
  blockedBy,
  blocked,
}: Pick<ItemStatus, "blockedBy" | "blocked">): string[] {
  return blocked.filter((id) => blockedBy.includes(id));
}

/** An entry of `refs` with the document it resolves to. */
export type Reference = { ref: string; document: StoredDocument };

/** A story, bug, todo or debt with what a run and its briefs need of it. */
export type ItemContent = {
  effectiveSkill?: EffectiveSkill;
  id: string;
  title: string;
  /** Where the user changes it in the work store; the local store names its file. */
  location: string;
  /** `built` as written, the builder's commit; null until the builder finishes. */
  built: string | null;
  delivery: Delivery;
  /** Of a story or bug; empty for a todo and a debt. */
  criteria: Criterion[];
  /** The lines below the title of a todo or debt; empty for a story and a bug. */
  body: string;
  /** Each entry of `refs` in the order written; a debt's entries naming work items left out. */
  references: Reference[];
} & (
  | { type: "story" | "bug" }
  | {
      type: "todo";
      /** `done` as written once it is done; null while open. */
      done: string | null;
    }
  | {
      type: "debt";
      /** As stored, else `paid` once a story or bug that pays it is delivered. */
      state: DebtState;
      /** The delivered story or bug whose `pays` made it paid; null without one. */
      paidBy: string | null;
    }
);

/** A line below a criterion: `- <prefix>: <text>`; prefix null for a line without a known one. */
export type CriterionLine = {
  prefix: CriterionLinePrefix | null;
  /** The text after the prefix; without a known prefix, the whole line trimmed. */
  text: string;
};

/** A criterion as `show` gives it. */
export type ShownCriterion = {
  /** 1-based, in the order of the body; `markCriterion` takes it. */
  number: number;
  text: string;
  ticked: boolean;
  lines: CriterionLine[];
};

/**
 * A work item or debt with every fact it stores, nothing derived. A fact the type does not carry
 * is null.
 */
export type WorkRecord = {
  area?: string;
  resolution?: string;
  skill?: string;
  pipeline?: string;
  firstDelivered?: true;
  effectiveSkill?: EffectiveSkill;
  id: string;
  type: WorkItemType | "debt";
  title: string;
  /** The lines below the title, blank lines at both ends dropped. */
  body: string;
  /** Of a story or bug; empty for every other type. */
  criteria: ShownCriterion[];
  /** null on the top level and for a debt. */
  parent: string | null;
  /** null for a debt. */
  blockedBy: string[] | null;
  refs: string[];
  /** As stored on this record, not inherited; null without the key and for a debt. */
  disposition: Disposition | null;
  /** null for epic and feature. */
  reviewRequired: boolean | null;
  built: string | null;
  verified: string | null;
  changes: string | null;
  /** Story and bug. */
  pays: string | null;
  /** Todo. */
  source: string | null;
  created: string | null;
  due: string | null;
  when: string | null;
  done: string | null;
  /** Debt; null for every other type. */
  trigger: DebtTrigger[] | null;
  paths: string[] | null;
  size: DebtSize | null;
  /** As stored. */
  state: DebtState | null;
};

/** The tick and line `markCriterion` wrote: a verdict line other than `unmet` ticks. */
export type CriterionVerdict = {
  ticked: boolean;
  prefix: VerdictLinePrefix;
  text: string;
};

/** A todo with the facts it stores; `dueNow` is derived. */
export type TodoStatus = {
  completed?: true;
  id: string;
  title: string;
  source: string | null;
  /** Local time `YYYY-MM-DD HH:MM` as written; null without the key. */
  created: string | null;
  /** `YYYY-MM-DD`, the day from which it is due; null without one. */
  due: string | null;
  /** The event the todo waits for; null without one. */
  when: string | null;
  /** `done` as written once it is done; null while open. */
  done: string | null;
  /** Open, with a due that is not after today. */
  dueNow: boolean;
};

/** The work of a todo as an agent hands it in; `addTodo` adds `created` and the default due. */
export type TodoRequest = {
  /** One line. */
  title: string;
  /** The lines below the title, such as the measures. */
  body: string[];
  /** One line, such as a commit or a spec. */
  source: string;
  /** `YYYY-MM-DD`; null for none, or for the default when `when` is set. */
  due: string | null;
  /** One line, the event the todo waits for. */
  when: string | null;
};

/** A debt that is neither paid nor superseded. */
export type DebtStatus = {
  id: string;
  title: string;
  size: DebtSize | null;
  state: DebtState;
  trigger: DebtTrigger[];
  delivery: Delivery;
  /** As for an item; a paid debt is listed nowhere, so this speaks for `built` and the verdict. */
  delivered: boolean;
  awaitsReview: boolean;
};

/** An open debt with trigger `read`, as an agent gets it when it reads a file the debt covers. */
export type ReadDebt = {
  id: string;
  title: string;
  size: DebtSize | null;
  /** The text below the title: damage, exit and interest. */
  body: string;
};

/** The kinds of finding `check` reports, in the order `check` lists them for one item. */
export const findingRules = [
  "invalid-record",
  "invalid-parent",
  "unknown-blocker",
  "unknown-ref",
  "unknown-debt",
  "blocker-cycle",
  "unknown-line-prefix",
  "too-many-criteria",
  "debt-without-trigger",
  "read-debt-without-paths",
] as const;
export type FindingRule = (typeof findingRules)[number];

/**
 * What a finding of each rule names. The caller words cause and next step from it, in the
 * language of its reader.
 */
export type FindingSubject =
  | { rule: "invalid-record"; message: string }
  | {
      rule: "invalid-parent";
      parent: string;
      type: WorkItemType;
      allowed: readonly string[];
    }
  | { rule: "unknown-blocker"; blocker: string }
  | { rule: "unknown-ref"; ref: string }
  | { rule: "unknown-debt"; debt: string }
  | { rule: "blocker-cycle"; members: string[] }
  | {
      rule: "unknown-line-prefix";
      line: string;
      criterion: string;
      /** The known prefixes, such as "evidence". */
      prefixes: string[];
    }
  | {
      rule: "too-many-criteria";
      count: number;
      limit: number;
      type: WorkItemType;
    }
  | { rule: "debt-without-trigger"; triggers: readonly DebtTrigger[] }
  | { rule: "read-debt-without-paths" };

/** A structural defect (error) or a smell (warning) of one work item or debt. */
export type Finding = {
  severity: "error" | "warning";
  /** The item or debt the finding is about; for a cycle, the item with the smallest id in it. */
  id: string;
  /**
   * Where the user fixes it: the place of that item or debt in the work store; the local store
   * names its file relative to the project folder.
   */
  location: string;
} & FindingSubject;

/** The finding of one rule, with the fields that rule names. */
export type FindingOf<R extends FindingRule> = Extract<Finding, { rule: R }>;

/** Today in the user's time zone as YYYY-MM-DD; the frontier compares due with it. */
export type Today = () => string;

export type BoardFacts = {
  revisions: Record<string, string>;
  pipelines: Record<string, string>;
  debts: DebtStatus[];
};

export interface Work {
  /** One read per request, with open todos and debts and the frontier of stories and bugs. */
  list(): Promise<{
    board: BoardFacts;
    items: ItemStatus[];
    todos: TodoStatus[];
    debts: DebtStatus[];
    frontier: string[];
  }>;
  /** Every work item, each parent before its children, siblings ordered by id. */
  status(includeRecords?: boolean): Promise<ItemStatus[]>;
  /**
   * Every debt that is neither paid nor superseded, ordered by id; a debt that a delivered story
   * or bug pays counts as paid.
   */
  debts(): Promise<DebtStatus[]>;
  /**
   * The paid debts, ordered by id, that are not delivered: they await their review or have an
   * unmet verdict. debts() lists none of them.
   */
  debtsUnderReview(): Promise<DebtStatus[]>;
  /**
   * Every debt with state `open` and trigger `read` one of whose `paths` globs matches the file,
   * ordered by id. The file is relative to the project folder, with `/` as separator.
   */
  readDebts(file: string): Promise<ReadDebt[]>;
  /**
   * The frontier, in the order of status(): open stories and bugs, and open todos without due or
   * due by today; each unblocked and without needs-triage, needs-info or wontfix. Never a debt.
   * With `earlier`, the frontier as it stands once those items are delivered: their ids block
   * nothing.
   */
  next(earlier?: readonly string[]): Promise<NextItem[]>;
  /**
   * The story, bug, todo or debt with this id and the documents its refs name. Throws WorkError
   * for an unknown id, an epic or feature, or a ref that resolves to nothing.
   */
  content(id: string): Promise<ItemContent>;
  /**
   * The work item or debt with this id and every fact it stores. Throws WorkError for an unknown
   * id, naming the id and the status command as next step.
   */
  show(id: string): Promise<WorkRecord>;
  /**
   * Writes the verdict line `- <prefix>: <text>` below criterion `number` (1-based) of the story
   * or bug with this id, in place of its earlier `evidence`, `unmet` or `n/a` lines; `unmet`
   * opens the criterion, the others tick it. Throws WorkError, writing nothing, for an unknown id,
   * an item without criteria, a number it has no criterion for, a text that is empty or spans
   * lines, and a criterion with an `overruled` line.
   */
  markCriterion(
    id: string,
    number: number,
    prefix: VerdictLinePrefix,
    text: string,
  ): Promise<CriterionVerdict>;
  /**
   * Where the user changes the work item or debt with this id: a place an editor opens for the
   * user; the local store names its file relative to the project folder. Throws WorkError for an
   * unknown id.
   */
  locationOf(id: string): Promise<string>;
  /**
   * The locations of the work items and debts with these ids whose text the work store's history
   * lacks: changed since its last version, or new. Throws WorkError when the history cannot
   * tell.
   */
  uncommitted(ids: readonly string[]): Promise<string[]>;
  /**
   * Records the text of the work items and debts with these ids as a new version of the work
   * store's history with this message; other pending changes stay. Throws WorkError when the
   * history refuses.
   */
  commit(ids: readonly string[], message: string): Promise<void>;
  /**
   * The text below the title of the story, bug, todo or debt with this id, blank lines at both
   * ends dropped. Throws WorkError for an unknown id, an epic or a feature; refs are not read.
   */
  text(id: string): Promise<string>;
  /** Every finding of the tree, ordered by id; for one item, in the order of FindingRule. */
  check(): Promise<Finding[]>;
  /**
   * Sets `built: <sha>` on the story, bug, todo or debt with this id, the builder's commit. The
   * caller passes a commit hash. Throws WorkError for an unknown id, an epic or a feature.
   */
  markBuilt(id: string, sha: string): Promise<void>;
  /**
   * The `built` the story, bug, todo or debt with this id carried at the commit, such as the one
   * it records as built now: the build before it. Throws WorkError for a commit the store's history
   * does not hold.
   */
  builtAt(id: string, commit: string): Promise<PastBuilt>;
  /**
   * Sets the verdict `verified: <sha> <verifier>`. The caller passes a commit hash and a verifier
   * of one word. Throws WorkError like markBuilt and, writing nothing, while the build carries
   * `changes`: only markBuilt clears that objection.
   */
  markVerified(id: string, sha: string, verifier: string): Promise<void>;
  /** Sets the verdict `changes: <sha> <verifier>` and removes `verified`. Throws WorkError like markBuilt. */
  markChanges(id: string, sha: string, verifier: string): Promise<void>;
  /** Sets `review: required`: a verify step reviews the build. Throws WorkError like markBuilt. */
  requireReview(id: string): Promise<void>;
  /**
   * Adds the epic, feature, story, bug or debt and returns its id: an item at the top or below
   * its parent, a bug in the `bugs/` folder of its parent or of the top, a debt among the debts.
   * Throws WorkError, writing nothing, for a parent the store does not hold or that takes no
   * child of this type, a name that is no segment of an id or whose id is taken, a value that
   * is empty or spans lines, a `blocked_by` or `refs` entry that resolves to nothing, a debt
   * without trigger or with `read` and no paths, and a body that check would find fault with.
   */
  add(request: NewRecord): Promise<string>;
  /** Every todo, done ones too, ordered by id. */
  todos(): Promise<TodoStatus[]>;
  /**
   * Writes the todo with `created: <now>`, the caller's local time `YYYY-MM-DD HH:MM`, and returns
   * it. With `when` and without `due` it is due today plus 182 days. Throws WorkError for a
   * title, source or when that is empty or spans lines, a due that is no date, or a title whose
   * todo exists.
   */
  addTodo(request: TodoRequest, now: string): Promise<TodoStatus>;
  /**
   * Sets `done: <now>` on the open todo with this id. Throws WorkError for an id the store holds
   * no todo for, and for a todo that is done already.
   */
  markDone(id: string, now: string): Promise<void>;
  /**
   * Moves the work item with its subtree, or the debt, to the id `to`; every `blocked_by`,
   * `pays` and `refs` naming a moved id follows. Text below the titles keeps the old id. Throws
   * WorkError for an unknown id and for a `to` that is taken, below `id` or no place for a record
   * of this kind.
   */
  move(id: string, to: string): Promise<void>;
  /** Moves the record under the given parent and returns its resulting id. */
  moveUnder(id: string, parent: string): Promise<string>;
  /**
   * Deletes the work item with its subtree, or the debt. Throws WorkError, deleting nothing, for
   * an unknown id, while a `blocked_by` outside the subtree names one of its ids, and for a debt
   * also while a `pays` or `refs` names it.
   */
  remove(id: string): Promise<void>;
  /**
   * Deletes the work item with its subtree, or the debt, even while something names it, and
   * returns each `blocked_by`, `pays` and `refs` entry outside the deleted records that names
   * one of them, ordered by record, key and target; check reports them afterwards. Throws WorkError,
   * deleting nothing, for an unknown id and while a child lies outside the subtree, as a sub-issue
   * in a store whose ids do not nest.
   */
  discard(id: string): Promise<RecordNaming[]>;
  /**
   * Replaces the title and the text below it of the work item or debt with this id; the
   * frontmatter stays byte for byte, and the criteria of a story or bug are those of the new
   * text. Throws WorkError, changing nothing, for an unknown id, a title that is empty or spans
   * lines, and a text on which check finds what it did not find before.
   */
  editText(id: string, title: string, body: string[]): Promise<void>;
  /**
   * Sets the fact named `fact` of the work item or debt with this id, every other byte of the
   * file kept: one value, or the entries of a list fact (`blocked_by`, `refs`, `trigger`,
   * `paths`). `type` switches only between epic, feature and story where parent and children
   * allow it. Throws WorkError, changing nothing, for an unknown id, a fact the record does not
   * carry or that has a command of its own (`built`, `verified`, `changes`), the wrong number of
   * values, a value the format cannot hold, and a value after which the store cannot read the
   * file or check finds what it did not find before.
   */
  setFact(id: string, fact: string, values: string[]): Promise<void>;
  /** Removes the fact named `fact` like setFact; a file the store cannot read without it stays. */
  removeFact(id: string, fact: string): Promise<void>;
}

/** An entry of a record's `blocked_by`, `pays` or `refs` that names another record. */
export type RecordNaming = {
  record: string;
  key: "blocked_by" | "pays" | "refs";
  target: string;
};

/** Base error of the work logic: facts that contradict each other. */
export class WorkError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "WorkError";
  }
}
