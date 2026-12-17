// The stored facts of work items (docs/domain-model.md, "Work items"). Nothing derived lives here.

export type ContainerType = "epic" | "feature";
export type UnitType = "story" | "bug";
export type WorkItemType = ContainerType | UnitType | "todo";

/** The roles of docs/domain-model.md; children inherit the role of the nearest ancestor that has one. */
export const dispositions = [
  "needs-triage",
  "needs-info",
  "ready-for-agent",
  "ready-for-human",
  "wontfix",
] as const;
export type Disposition = (typeof dispositions)[number];

/** The prefixes of the lines below a criterion (docs/domain-model.md, "Work items"). */
export const criterionLinePrefixes = [
  "evidence",
  "unmet",
  "n/a",
  "overruled",
] as const;
export type CriterionLinePrefix = (typeof criterionLinePrefixes)[number];

/** The prefixes of the lines a builder or verifier writes; `overruled` is a human's. */
export type VerdictLinePrefix = Exclude<CriterionLinePrefix, "overruled">;

/** How `setCriterion` leaves a criterion: its tick and the one verdict line below it. */
export type CriterionMark = {
  ticked: boolean;
  prefix: VerdictLinePrefix;
  /** One line. */
  text: string;
};

/** A top-level checkbox in the body of a story or bug. */
export type Criterion = {
  text: string;
  ticked: boolean;
  /** The indented lines right below the checkbox, trimmed, such as `- evidence: <text>`. */
  notes: string[];
};

/** The verdicts of a verify step; a record carries at most one of the two. */
export const verdicts = ["verified", "changes"] as const;
export type Verdict = (typeof verdicts)[number];

/** The facts of a build and its review, on story, bug, todo and debt. */
export type BuildFacts = {
  /** `pipeline: <name>`: the pipeline a run of this record follows; absent without the key. */
  pipeline?: string;
  /** The store marks that the record was completed outside the build workflow. */
  completed?: true;
  /** `review: required`: a verify step reviews the build. */
  reviewRequired: boolean;
  /** `built: <sha>`, the builder's commit; null until the builder finishes. */
  built: string | null;
  /** `verified: <sha> <verifier>`; null without that verdict. */
  verified: string | null;
  /** `changes: <sha> <verifier>`; null without that verdict. */
  changes: string | null;
};

type StoredFacts = {
  /** Completion also applies to a whole container. */
  completed?: true;
  /** The path under the work store without `.md`. */
  id: string;
  /**
   * Where the user changes the item: a place an editor opens for the user and a message names.
   * The local store names its file relative to the project folder. Code outside the store's
   * adapter shows or opens it and reads nothing else from it.
   */
  location: string;
  /** The H1 of the body. */
  title: string;
  /** The lines below the H1, blank lines at both ends dropped. */
  body: string;
  /** The id of the item the layout puts this one under; null on the top level. */
  parent: string | null;
  /** `blocked_by`: ids of the work items this one waits for; empty without the key. */
  blockedBy: string[];
  /** `refs`: the documents and decisions the item rests on, as written; empty without the key. */
  refs: string[];
  /** `disposition` as stored on this item, not inherited; null without the key. */
  disposition: Disposition | null;
  /** The skill explicitly selected for this item, when stored. */
  skill?: string;
};

export type StoredContainer = StoredFacts & {
  type: ContainerType;
  /** `first_delivered: true`: all work under the container was delivered once. */
  firstDelivered?: true;
};

export type StoredUnit = StoredFacts &
  BuildFacts & {
    type: UnitType;
    /** `pays: <debt-id>`: the debt this work pays; null without the key. */
    pays: string | null;
    criteria: Criterion[];
  };

/** A todo under `todos/`: work that is due now, from a date or on an event. */
export type StoredTodo = StoredFacts &
  BuildFacts & {
    type: "todo";
    /** `source`: where the todo came from, such as a commit or a spec; null without the key. */
    source: string | null;
    /** `created` as written, local time `YYYY-MM-DD HH:MM`; null without the key. */
    created: string | null;
    /** `when`: the event the todo waits for; null without the key. */
    when: string | null;
    /** `due: YYYY-MM-DD`, the day from which the todo is due; null without the key. */
    due: string | null;
    /** `done` as written, set once the todo is done; null while it is open. */
    done: string | null;
  };

export type StoredWorkItem = StoredContainer | StoredUnit | StoredTodo;

/** The values of `trigger` (docs/domain-model.md, "Debt"): how a debt reaches an agent. */
export const debtTriggers = [
  "read",
  "plan",
  "merge",
  "release",
  "review",
] as const;
export type DebtTrigger = (typeof debtTriggers)[number];

export const debtSizes = ["S", "M", "L"] as const;
export type DebtSize = (typeof debtSizes)[number];

export const debtStates = ["open", "accepted", "paid", "superseded"] as const;
export type DebtState = (typeof debtStates)[number];

/** A debt under `debt/`, a record of its own beside the work items. */
export type StoredDebt = BuildFacts & {
  disposition?: "wontfix";
  area?: string;
  resolution?: string;
  /** The path under the work store without `.md`, such as `debt/<slug>`. */
  id: string;
  /** Where the user changes the debt in the store, like the location of a work item. */
  location: string;
  /** The H1 of the body. */
  title: string;
  /** `trigger`; empty without the key, which check reports. */
  trigger: DebtTrigger[];
  /** `paths`: globs; empty without the key. */
  paths: string[];
  /** `refs`: the work items and decisions the debt concerns, as written; empty without the key. */
  refs: string[];
  /** `size`; null without the key. */
  size: DebtSize | null;
  state: DebtState;
  /** The lines below the H1 (damage, exit, interest), blank lines at both ends dropped. */
  body: string;
};

/** The frontmatter keys of docs/domain-model.md that `setFact` and `removeFact` write. */
export const facts = [
  "type",
  "blocked_by",
  "refs",
  "disposition",
  "skill",
  "pipeline",
  "first_delivered",
  "review",
  "built",
  "pays",
  "source",
  "created",
  "due",
  "when",
  "done",
  "trigger",
  "paths",
  "area",
  "size",
  "state",
  "resolution",
] as const;
export type Fact = (typeof facts)[number];
export type FactValue = string | readonly string[];

/** A proposed change to an existing record. Null removes the fact. */
export type RecordEdit =
  | { title: string; body: readonly string[] }
  | { fact: Fact; value: FactValue | null };

/** The facts written as a list, `key: [a, b]`; every other fact is one value. */
export const listFacts: readonly Fact[] = [
  "blocked_by",
  "refs",
  "trigger",
  "paths",
];

/** Writes a record's file back as it was when `checkpoint` read it. */
export type Restore = () => Promise<void>;

/** A todo to create; `addTodo` writes each fact that is not null. */
export type NewTodo = {
  /** One line, the H1 of the file; the store derives the slug of the id from it. */
  title: string;
  /** The lines below the title, written as they are. */
  body: string[];
  source: string;
  /** Local time `YYYY-MM-DD HH:MM`. */
  created: string;
  /** `YYYY-MM-DD`. */
  due: string | null;
  when: string | null;
};

/** The title and text of a record to add, and the name of its file in its folder. */
type NewRecordText = {
  /** The requested name, or null when the store assigns the id. */
  name: string | null;
  /** One line, the H1. */
  title: string;
  /** The lines below the title, written as they are. */
  body: string[];
  refs: string[];
};

/** An epic, feature, story or bug to add; `add` writes each fact that is not null or empty. */
export type NewItem = NewRecordText & {
  type: ContainerType | UnitType;
  /** The id of the item to add it below; null for the top level. */
  parent: string | null;
  blockedBy: string[];
  disposition: Disposition | null;
  skill?: string;
};

/** A debt to add; `add` writes it with `state: open`. */
export type NewDebt = NewRecordText & {
  type: "debt";
  trigger: DebtTrigger[];
  paths: string[];
  /** One word such as `code`, an open list; null without the key. */
  area: string | null;
  size: DebtSize | null;
};

export type NewRecord = NewItem | NewDebt;

/** What a watch of the store tells. */
export type StoreListener = {
  /** Records of the store changed: one call per change the store notices, in bursts. */
  changed(): void;
  /** The store went away, as a branch without it does; the watch has ended. */
  gone(): void;
};

/** Ends a watch; ending one that has ended does nothing. */
export type StopWatching = () => void;

/** An excluded record the store can locate and explain. */
export type InvalidRecord = {
  id: string;
  location: string;
  message: string;
  severity: "error" | "warning";
};

export type WorkStoreInspection = {
  items: StoredWorkItem[];
  debts: StoredDebt[];
  invalid: InvalidRecord[];
};

export interface WorkStore {
  /** Inspect stores that can report unreadable records alongside readable ones. */
  inspect?(): Promise<WorkStoreInspection>;
  /**
   * Tells `listener` of every change to the store's records until the returned function ends the
   * watch. Throws WorkStoreError when the store cannot be watched, such as a missing folder.
   */
  watch(listener: StoreListener): StopWatching;
  /** Every work item of the store, in no particular order. */
  list(): Promise<StoredWorkItem[]>;
  /** Every debt of the store, paid and superseded ones too, in no particular order. */
  debts(): Promise<StoredDebt[]>;
  /** Every todo under `todos/`, in no particular order; empty when the folder is missing. */
  todos(): Promise<StoredTodo[]>;
  /**
   * Writes `todos/<slug>.md`, the folder created when it is missing, and returns its id. Throws
   * TodoExistsError when a todo with that slug exists, WorkStoreError when the title yields no
   * slug.
   */
  addTodo(todo: NewTodo): Promise<string>;
  /**
   * Writes the new epic, feature, story, bug or debt where the layout puts it and returns its
   * id: an item below its parent, a bug in the `bugs/` folder of its parent or of the top, a
   * debt in `debt/`. Throws RecordPlaceError, writing nothing, when the name is no single
   * segment of an id, the parent is missing or the place is no place for that type, or the id is
   * taken; RecordValueError when a value does not fit the format.
   */
  add(record: NewRecord): Promise<string>;
  /** Decodes a proposed record before a store that assigns the final id creates it. */
  previewAdd?(record: NewRecord): StoredWorkItem | StoredDebt;
  /** Decodes a proposed edit and prepares its write without changing the store. */
  planEdit?(
    id: string,
    edit: RecordEdit,
  ): Promise<{
    record: StoredWorkItem | StoredDebt;
    apply(): Promise<void>;
  }>;
  /**
   * Sets `<fact>: <value>` in the frontmatter of the item or debt with this id, a list as
   * `<fact>: [a, b]`: in place of the key and its list lines when the key is there, else as the
   * last key. Every other byte of the file stays. Throws WorkStoreError when the store holds no
   * such file, RecordValueError, writing nothing, for a value that is empty, spans lines or has
   * blanks at an end, and for a list entry with a comma or a bracket.
   */
  setFact(id: string, fact: Fact, value: FactValue): Promise<void>;
  /**
   * Removes the line of `<fact>` and its list lines from the frontmatter of the item or debt with
   * this id; the file stays as it is without the key. Every other byte of the file stays.
   */
  removeFact(id: string, fact: Fact): Promise<void>;
  /**
   * Replaces the H1 and every line below it of the item or debt with this id by `# <title>`, a
   * blank line and the body; the frontmatter stays byte for byte. Throws RecordValueError, writing
   * nothing, for a title that is empty, spans lines or has blanks at an end.
   */
  setText(id: string, title: string, body: readonly string[]): Promise<void>;
  /** Reads the file of the item or debt with this id and returns what writes it back. */
  checkpoint(id: string): Promise<Restore>;
  /**
   * Sets `<verdict>: <value>` like setFact and removes the line of the other verdict, in one
   * write.
   */
  setVerdict(id: string, verdict: Verdict, value: string): Promise<void>;
  /**
   * Sets `built: <sha>` like setFact and removes the line of either verdict, in one write: a
   * verdict judges an earlier build.
   */
  setBuilt(id: string, sha: string): Promise<void>;
  /**
   * Sets the tick of criterion `index` (0-based, in the order of `criteria`) of the story or bug
   * with this id, removes every line below it with a prefix other than `overruled`, and writes
   * `  - <prefix>: <text>` where the first of them stood, else right below the checkbox. Every
   * other byte of the file stays. Throws WorkStoreError when the store holds no such file or the
   * item has no criterion at that index.
   */
  setCriterion(id: string, index: number, mark: CriterionMark): Promise<void>;
  /**
   * Moves the file of the item or debt with this id, and the folder of its children, to the id
   * `to`; folders left empty go. No other file changes. Throws RecordPlaceError when `to` is
   * taken, lies below `id`, or is no place for a record of this kind: a todo stays in `todos/`, a
   * debt in `debt/`, a bug in a `bugs/` folder, and the item above `to` must exist.
   */
  move(id: string, to: string): Promise<void>;
  /** Moves under an existing parent and returns the resulting id. */
  moveUnder?(id: string, parent: string): Promise<string>;
  /**
   * The `built` the story, bug, todo or debt with this id carried at the commit; null when its
   * record at that commit carried none or did not exist. Absent for a store whose history is no
   * commit of the project. Throws WorkStoreError for a commit the history does not hold.
   */
  builtAt?(id: string, commit: string): Promise<string | null>;
  /** Records delivery in a store that closes records when delivered. */
  complete?(id: string, retry: string): Promise<void>;
  /**
   * Deletes the file of the item or debt with this id and the folder of its children; folders left
   * empty go.
   */
  remove(id: string): Promise<void>;
  /**
   * Replaces every entry of `blocked_by`, `pays` and `refs` of the item or debt with this id that
   * is a key of `ids` by its value. Every other byte of the file stays.
   */
  renameReferences(id: string, ids: ReadonlyMap<string, string>): Promise<void>;
  /**
   * The locations of those records with these ids whose text the store's history lacks: changed
   * since the last version, or new. Locally the history is the last commit of the project.
   * Throws WorkStoreError when the history cannot tell, such as outside a repository.
   */
  uncommitted(ids: readonly string[]): Promise<string[]>;
  /**
   * Records the text of the records with these ids as a new version of the store's history with
   * this message; other pending changes stay as they were, and unchanged records add nothing.
   * Locally that is a commit of their files in the project folder. Throws WorkStoreError when
   * the history refuses.
   */
  commit(ids: readonly string[], message: string): Promise<void>;
}

/** Base error of the work store: a file or folder that does not follow the format. */
export class WorkStoreError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "WorkStoreError";
  }
}

/** An id a record cannot move to; the caller chose it. */
export class RecordPlaceError extends WorkStoreError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RecordPlaceError";
  }
}

/** A value of a new record that the format cannot hold, such as a title that spans lines. */
export class RecordValueError extends WorkStoreError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RecordValueError";
  }
}

/** A todo with the slug of the new title exists; the caller chose a title already taken. */
export class TodoExistsError extends WorkStoreError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "TodoExistsError";
  }
}
