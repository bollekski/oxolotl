import type { DocumentStore } from "../../data/document-store.contract/index.ts";
import {
  type Fact,
  facts,
  listFacts,
  type RecordEdit,
  RecordValueError,
  type StoredDebt,
  type StoredWorkItem,
  type WorkStore,
  WorkStoreError,
} from "../../data/work-store.contract/index.ts";
import { type Finding, WorkError } from "../work.contract/index.ts";
import { findingsFor, findingsIn } from "./check.ts";
import { anyOf, parentTypes } from "./place.ts";

// Changing the title, text and facts of a record so that check finds nothing new: a change that
// brings a finding, or leaves a file the store cannot read, is written back.

type Kind = "container" | "unit" | "todo" | "debt";

/** The facts an agent sets per kind; built, verified and changes have their own commands. */
const editableFacts: Record<Kind, readonly Fact[]> = {
  container: ["type", "blocked_by", "refs", "disposition", "skill"],
  unit: [
    "type",
    "blocked_by",
    "refs",
    "disposition",
    "skill",
    "pipeline",
    "review",
    "pays",
  ],
  todo: [
    "blocked_by",
    "refs",
    "disposition",
    "skill",
    "pipeline",
    "review",
    "source",
    "created",
    "due",
    "when",
    "done",
  ],
  debt: [
    "area",
    "trigger",
    "paths",
    "refs",
    "size",
    "state",
    "resolution",
    "pipeline",
    "review",
  ],
};

/** The types `type` may switch between; a bug and a todo keep theirs, the layout places them. */
const switchableTypes: readonly string[] = ["epic", "feature", "story"];

type Records = { items: StoredWorkItem[]; debts: StoredDebt[] };

export async function editText(
  store: WorkStore,
  documents: DocumentStore,
  id: string,
  title: string,
  body: string[],
): Promise<void> {
  const records = await recordsOf(store);
  recordKind(records, id);
  const heading = title.trim();
  await guarded(store, documents, records, {
    id,
    what: "the new text",
    edit: { title: heading, body },
    change: () => store.setText(id, heading, body),
  });
}

export async function setFact(
  store: WorkStore,
  documents: DocumentStore,
  id: string,
  name: string,
  values: string[],
): Promise<void> {
  const records = await recordsOf(store);
  const fact = editableFact(records, id, name);
  const value = factValue(fact, values);
  if (fact === "type") requireSwitchableType(records, id, values[0] as string);
  await guarded(store, documents, records, {
    id,
    what: fact,
    edit: { fact, value },
    change: () => store.setFact(id, fact, value),
  });
}

export async function removeFact(
  store: WorkStore,
  documents: DocumentStore,
  id: string,
  name: string,
): Promise<void> {
  const records = await recordsOf(store);
  const fact = editableFact(records, id, name);
  await guarded(store, documents, records, {
    id,
    what: `removing ${fact}`,
    edit: { fact, value: null },
    change: () => store.removeFact(id, fact),
  });
}

async function recordsOf(store: WorkStore): Promise<Records> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  return { items, debts };
}

function recordKind({ items, debts }: Records, id: string): Kind {
  if (debts.some((candidate) => candidate.id === id)) return "debt";
  const item = items.find((candidate) => candidate.id === id);
  if (item === undefined) {
    throw new WorkError(
      `${id}: the work store holds no item or debt with this id, nothing changed. Pass an id that status lists.`,
    );
  }
  if (item.type === "todo") return "todo";
  return item.type === "story" || item.type === "bug" ? "unit" : "container";
}

function editableFact(records: Records, id: string, name: string): Fact {
  const kind = recordKind(records, id);
  const allowed = editableFacts[kind];
  const fact = facts.find((candidate) => candidate === name);
  if (fact === undefined || !allowed.includes(fact)) {
    throw new WorkError(
      `${id} has no fact ${JSON.stringify(name)} to set or remove, nothing changed. Name one of ${allowed.join(", ")}; built, verified and changes have commands of their own.`,
    );
  }
  return fact;
}

function factValue(fact: Fact, values: string[]): string | string[] {
  if (listFacts.includes(fact)) {
    if (values.length === 0) {
      throw new WorkError(
        `${fact} needs at least one entry, nothing changed. Pass the entries, or remove the fact.`,
      );
    }
    return values;
  }
  const [value] = values;
  if (value === undefined || values.length > 1) {
    throw new WorkError(
      `${fact} holds one value, ${values.length} given, nothing changed. Pass exactly one.`,
    );
  }
  return value;
}

function requireSwitchableType(
  { items }: Records,
  id: string,
  type: string,
): void {
  const item = items.find((candidate) => candidate.id === id) as StoredWorkItem;
  if (!switchableTypes.includes(item.type) || !switchableTypes.includes(type)) {
    throw new WorkError(
      `The type of ${id} cannot change from ${item.type} to ${type}, nothing changed. Only ${anyOf(switchableTypes)} switch; a bug or todo lies where the layout puts it, so add it anew and remove the old one.`,
    );
  }
  const newType = type as StoredWorkItem["type"];
  const parent = items.find((candidate) => candidate.id === item.parent);
  if (parent !== undefined && !parentTypes[newType].includes(parent.type)) {
    throw new WorkError(
      `A ${type} cannot lie below the ${parent.type} ${parent.id}, nothing changed. Move ${id} first, or keep its type.`,
    );
  }
  const misfit = items.find(
    (child) => child.parent === id && !parentTypes[child.type].includes(type),
  );
  if (misfit !== undefined) {
    throw new WorkError(
      `The ${misfit.type} ${misfit.id} cannot lie below a ${type}, nothing changed. Move it first, or keep the type of ${id}.`,
    );
  }
}

/** Refuses edits that introduce findings, validating before applying when the store can plan. */
async function guarded(
  store: WorkStore,
  documents: DocumentStore,
  records: Records,
  {
    id,
    what,
    edit,
    change,
  }: {
    id: string;
    what: string;
    edit: RecordEdit;
    change: () => Promise<void>;
  },
): Promise<void> {
  const before = new Set((await findingsIn(store, documents)).map(keyOf));
  const prepare = store.planEdit;
  if (prepare !== undefined) {
    const plan = await valueOrRefusal(() => prepare(id, edit));
    const { record } = plan;
    const projected =
      "type" in record
        ? {
            items: records.items.map((item) =>
              item.id === id ? record : item,
            ),
            debts: records.debts,
            invalid: [],
          }
        : {
            items: records.items,
            debts: records.debts.map((debt) =>
              debt.id === id ? record : debt,
            ),
            invalid: [],
          };
    const problems = newProblems(
      await findingsFor(projected, documents),
      before,
    );
    refuseProblems(id, what, problems);
    await plan.apply();
    return;
  }
  const restore = await store.checkpoint(id);
  await valueOrRefusal(change);
  const problems = await problemsAfter(store, documents, before);
  if (problems.length === 0) return;
  await restore();
  refuseProblems(id, what, problems);
}

async function valueOrRefusal<T>(action: () => T | Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof RecordValueError) {
      throw new WorkError(`${error.message} Nothing changed.`, {
        cause: error,
      });
    }
    throw error;
  }
}

function refuseProblems(id: string, what: string, problems: string[]) {
  if (problems.length === 0) return;
  throw new WorkError(
    [
      `${what} on ${id} would leave the work store with these problems, so ${id} is as it was:`,
      ...problems.map((problem) => `  ${problem}`),
      "Change the value or the text and try again.",
    ].join("\n"),
  );
}

async function problemsAfter(
  store: WorkStore,
  documents: DocumentStore,
  before: ReadonlySet<string>,
): Promise<string[]> {
  try {
    return newProblems(await findingsIn(store, documents), before);
  } catch (error) {
    if (error instanceof WorkStoreError) return [error.message];
    throw error;
  }
}

function newProblems(
  findings: Finding[],
  before: ReadonlySet<string>,
): string[] {
  return findings.map(keyOf).filter((key) => !before.has(key));
}

function keyOf({
  severity,
  rule,
  id,
  location: _,
  ...subject
}: Finding): string {
  return `${severity} ${rule} ${id} ${JSON.stringify(subject)}`;
}
