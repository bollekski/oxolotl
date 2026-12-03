import type { DocumentStore } from "../../data/document-store.contract/index.ts";
import type { SkillMap } from "../../data/project-settings.contract/index.ts";
import type {
  StoredDebt,
  StoredTodo,
  StoredUnit,
  StoredWorkItem,
  WorkStore,
} from "../../data/work-store.contract/index.ts";
import {
  type ItemContent,
  type Reference,
  WorkError,
} from "../work.contract/index.ts";
import { type SettledDebt, settledDebts } from "./debts.ts";
import { deliveryOf } from "./delivery.ts";
import { effectiveSkillOf } from "./skills.ts";
import { isUnit } from "./tree.ts";

export async function contentOf(
  store: WorkStore,
  documents: DocumentStore,
  id: string,
  skills?: SkillMap,
): Promise<ItemContent> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  const item = items.find((candidate) => candidate.id === id);
  if (item !== undefined) return itemContent(item, documents, skills);
  const debt = settledDebts(debts, items).find(
    (candidate) => candidate.id === id,
  );
  if (debt !== undefined) return debtContent(debt, items, documents);
  throw unknownId(id);
}

/** The text below the title of a story, bug, todo or debt. */
export async function textOf(store: WorkStore, id: string): Promise<string> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  const item = items.find((candidate) => candidate.id === id);
  if (item !== undefined) return workedItem(item).body;
  const debt = debts.find((candidate) => candidate.id === id);
  if (debt !== undefined) return debt.body;
  throw unknownId(id);
}

/** The item if it is one a run works; throws for an epic or feature. */
function workedItem(item: StoredWorkItem): StoredUnit | StoredTodo {
  if (item.type === "todo" || isUnit(item)) return item;
  throw new WorkError(
    `${item.location}: ${item.id} is a ${item.type}. Name a story, bug, todo or debt.`,
  );
}

function unknownId(id: string): WorkError {
  return new WorkError(
    `No work item or debt has the id ${id}. Name a story, bug, todo or debt of the work store.`,
  );
}

export async function locationOf(
  store: WorkStore,
  id: string,
): Promise<string> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  const record = [...items, ...debts].find((candidate) => candidate.id === id);
  if (record === undefined) {
    throw new WorkError(
      `No work item or debt has the id ${id}. Name one the work store lists.`,
    );
  }
  return record.location;
}

async function itemContent(
  stored: StoredWorkItem,
  documents: DocumentStore,
  skills: SkillMap | undefined,
): Promise<ItemContent> {
  const item = workedItem(stored);
  const { id, title, location, built } = item;
  const common = {
    ...effectiveSkillOf(item, skills),
    id,
    title,
    location,
    built,
    references: await referencesOf(item, item.refs, documents),
  };
  if (item.type === "todo") {
    const { type, body, done } = item;
    const delivery = deliveryOf(item, []);
    return { ...common, type, delivery, criteria: [], body, done };
  }
  const { type, criteria } = item;
  const delivery = deliveryOf(item, criteria);
  return { ...common, type, delivery, criteria, body: "" };
}

// A debt's refs name work items too; only documents and decisions go into its references.
async function debtContent(
  debt: SettledDebt,
  items: StoredWorkItem[],
  documents: DocumentStore,
): Promise<ItemContent> {
  const { id, title, location, built, body, state, paidBy } = debt;
  const documentRefs = debt.refs.filter(
    (ref) => !items.some((item) => item.id === ref),
  );
  return {
    id,
    type: "debt",
    title,
    location,
    built,
    delivery: deliveryOf(debt, []),
    criteria: [],
    body,
    references: await referencesOf(debt, documentRefs, documents),
    state,
    paidBy,
  };
}

function referencesOf(
  record: Pick<StoredDebt, "location">,
  refs: string[],
  documents: DocumentStore,
): Promise<Reference[]> {
  return Promise.all(
    refs.map(async (ref) => {
      const document = await documents.resolve(ref);
      if (document === null) {
        throw new WorkError(
          `${record.location}: the ref ${ref} names no document. Run check and fix the ref.`,
        );
      }
      return { ref, document };
    }),
  );
}
