import {
  RecordPlaceError,
  type StoredDebt,
  type StoredWorkItem,
  type WorkStore,
  WorkStoreError,
} from "../../data/work-store.contract/index.ts";
import { type RecordNaming, WorkError } from "../work.contract/index.ts";
import { recordContainerDeliveries } from "./delivery.ts";
import { parentTypes } from "./place.ts";
import { isUnit, treeOf } from "./tree.ts";

// Moving and deleting a work item with its subtree, or a debt (docs/domain-model.md, "Debt").

type Records = { items: StoredWorkItem[]; debts: StoredDebt[] };

type Naming = RecordNaming;

export async function move(
  store: WorkStore,
  id: string,
  to: string,
): Promise<void> {
  const records = await recordsOf(store);
  const subtree = subtreeOf(records, id);
  if (to === id) {
    throw new WorkError(`${id} has this id already. Give a new one.`);
  }
  await moveRecord(() => store.move(id, to));
  await rename(store, records, id, to, subtree);
  if (records.debts.some((debt) => debt.id === id)) return;
  const moved = (await store.list()).find((item) => item.id === to);
  if (moved === undefined)
    throw new WorkError(
      `${id} was moved, but the work store does not list ${to}. Run oxo check.`,
    );
  await recordDestinationDelivery(store, records, moved.parent);
}

export async function moveUnder(
  store: WorkStore,
  id: string,
  parent: string,
): Promise<string> {
  const records = await recordsOf(store);
  const item = records.items.find((candidate) => candidate.id === id);
  const destination = records.items.find(
    (candidate) => candidate.id === parent,
  );
  if (item === undefined || destination === undefined)
    throw new WorkError(
      `${id} or ${parent} is not a work item. Pass ids that status lists.`,
    );
  if (!parentTypes[item.type].includes(destination.type))
    throw new WorkError(
      `A ${item.type} cannot lie below the ${destination.type} ${parent}. Choose a parent of type ${parentTypes[item.type].join(" or ")}.`,
    );
  const children = new Map(
    records.items.map((candidate) => [candidate.id, candidate.parent]),
  );
  const seen = new Set([id]);
  for (let ancestor: string | null = parent; ancestor !== null; ) {
    if (seen.has(ancestor))
      throw new WorkError(
        `${parent} would put ${id} in a parent cycle. Choose another parent.`,
      );
    seen.add(ancestor);
    ancestor = children.get(ancestor) ?? null;
  }
  const move = store.moveUnder;
  if (move === undefined)
    throw new WorkError(
      "This work store cannot move under a parent. Use a destination id.",
    );
  const to = await moveRecord(() => move(id, parent));
  if (to !== id) await rename(store, records, id, to, subtreeOf(records, id));
  await recordDestinationDelivery(store, records, parent);
  return to;
}

// Work moved under a delivered container must not block its dependents again
// (docs/domain-model.md, "Derived dimensions"): judge the containers by the units before the move.
async function recordDestinationDelivery(
  store: WorkStore,
  before: Records,
  parent: string | null,
): Promise<void> {
  if (parent === null) return;
  const tree = treeOf(before.items);
  const destination = tree.get(parent);
  if (destination === undefined)
    throw new WorkError(
      `${parent}: the destination of the move is not in the work store as it was before the move. Run oxo check.`,
    );
  await recordContainerDeliveries(store, destination, tree);
}

async function rename(
  store: WorkStore,
  records: Records,
  id: string,
  to: string,
  subtree: string[],
) {
  const ids = new Map(subtree.map((old) => [old, to + old.slice(id.length)]));
  const renamed = namingsOf(records).filter((naming) => ids.has(naming.target));
  for (const record of new Set(renamed.map((naming) => naming.record))) {
    await store.renameReferences(ids.get(record) ?? record, ids);
  }
}

/** A place the store refuses is the caller's choice, so it leaves as WorkError. */
async function moveRecord<T>(move: () => Promise<T>): Promise<T> {
  try {
    return await move();
  } catch (error) {
    if (error instanceof RecordPlaceError) {
      throw new WorkError(error.message, { cause: error });
    }
    throw error;
  }
}

export async function remove(store: WorkStore, id: string): Promise<void> {
  const records = await recordsOf(store);
  const isDebt = records.debts.some((debt) => debt.id === id);
  // A work item stays while something waits for it; a debt also while something pays or names it.
  const needed = namingsInto(records, id).filter(
    (naming) => isDebt || naming.key === "blocked_by",
  );
  if (needed.length > 0) {
    const lines = needed
      .map(({ record, key, target }) => `  ${record} ${key} → ${target}`)
      .sort();
    throw new WorkError(
      [
        `${id} is still needed, nothing deleted:`,
        ...lines,
        `Change or delete what names it, then delete ${id} again.`,
      ].join("\n"),
    );
  }
  await store.remove(id);
}

export async function discard(store: WorkStore, id: string): Promise<Naming[]> {
  const records = await recordsOf(store);
  const gone = new Set(subtreeOf(records, id));
  refuseOrphans(records, id, gone);
  await store.remove(id);
  let remaining: Records;
  try {
    remaining = await recordsOf(store);
  } catch (cause) {
    if (!(cause instanceof WorkStoreError)) throw cause;
    throw new WorkError(
      `${id} was deleted. Could not list remaining references: ${cause.message} Run oxo check to locate them.`,
      { cause },
    );
  }
  const left = namingsOf(remaining).filter((naming) => gone.has(naming.target));
  return left.sort(
    (a, b) =>
      compare(a.record, b.record) ||
      compare(a.key, b.key) ||
      compare(a.target, b.target),
  );
}

/**
 * A store whose ids do not nest, such as an issue tracker, deletes the record alone; its children
 * would lose their parent, so the record stays while it has any.
 */
function refuseOrphans(records: Records, id: string, gone: Set<string>) {
  const orphans = records.items
    .filter(
      (item) =>
        item.parent !== null && gone.has(item.parent) && !gone.has(item.id),
    )
    .map((item) => item.id)
    .sort(compare);
  if (orphans.length === 0) return;
  throw new WorkError(
    `${id} still has children, nothing deleted: ${orphans.join(", ")}. Move each with move <child> --parent <id> or delete it, then delete ${id} again.`,
  );
}

function compare(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** The namings outside the record and its subtree that name one of them. */
function namingsInto(records: Records, id: string): Naming[] {
  const gone = new Set(subtreeOf(records, id));
  return namingsOf(records).filter(
    (naming) => !gone.has(naming.record) && gone.has(naming.target),
  );
}

async function recordsOf(store: WorkStore): Promise<Records> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  return { items, debts };
}

/** The id and the ids of every item below it; a debt has none below. */
function subtreeOf({ items, debts }: Records, id: string): string[] {
  const known = [...items, ...debts].some((record) => record.id === id);
  if (!known) {
    throw new WorkError(
      `${id}: the work store holds no item or debt with this id. Pass an id it lists.`,
    );
  }
  const below = items
    .map((item) => item.id)
    .filter((other) => other.startsWith(`${id}/`));
  return [id, ...below];
}

function namingsOf({ items, debts }: Records): Naming[] {
  const naming = (record: string, key: Naming["key"], targets: string[]) =>
    targets.map((target) => ({ record, key, target }));
  return [
    ...items.flatMap((item) => [
      ...naming(item.id, "blocked_by", item.blockedBy),
      ...naming(item.id, "refs", item.refs),
      ...naming(
        item.id,
        "pays",
        isUnit(item) && item.pays !== null ? [item.pays] : [],
      ),
    ]),
    ...debts.flatMap((debt) => naming(debt.id, "refs", debt.refs)),
  ];
}
