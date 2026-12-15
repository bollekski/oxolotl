import type {
  BuildFacts,
  StoredDebt,
  StoredTodo,
  StoredUnit,
  StoredWorkItem,
  Verdict,
  WorkStore,
} from "../../data/work-store.contract/index.ts";
import { WorkError } from "../work.contract/index.ts";
import { isOpen } from "./debts.ts";
import {
  buildableOf,
  isDelivered,
  recordContainerDeliveries,
} from "./delivery.ts";
import { isUnit, treeOf } from "./tree.ts";

// The facts of a build and its review (docs/domain-model.md, "Work items"), on stories, bugs,
// todos and debts.

export async function markBuilt(
  store: WorkStore,
  id: string,
  sha: string,
): Promise<void> {
  const { record, unit, items } = await findBuildable(store, id);
  const build = { built: sha, verified: null, changes: null };
  await store.setBuilt(id, sha);
  if (!isDelivered({ ...record, ...build })) return;
  await store.complete?.(id, `oxo built '${id}' --sha ${sha}`);
  await recordUnitDelivery(store, items, unit, build);
}

export async function markVerdict(
  store: WorkStore,
  id: string,
  verdict: Verdict,
  sha: string,
  verifier: string,
): Promise<void> {
  const { record, unit, items } = await findBuildable(store, id);
  // Reviews can commit their findings at different HEADs. Only markBuilt starts a new build.
  if (verdict === "verified" && record.changes !== null) {
    throw new WorkError(
      `${id} carries changes: ${record.changes}. That objection stands until the next build, so this approval is not recorded. Leave it and finish your review; the fix round records a new build.`,
    );
  }
  await store.setVerdict(id, verdict, `${sha} ${verifier}`);
  const verification = { verified: `${sha} ${verifier}`, changes: null };
  if (verdict !== "verified" || !isDelivered({ ...record, ...verification }))
    return;
  await store.complete?.(
    id,
    `oxo verified '${id}' --sha ${sha} --by ${shellWord(verifier)}`,
  );
  await recordUnitDelivery(store, items, unit, verification);
}

export async function requireReview(
  store: WorkStore,
  id: string,
): Promise<void> {
  await findBuildable(store, id);
  await store.setFact(id, "review", "required");
}

/** Throws WorkError unless the store lists a story, bug, todo or debt with this id. */
async function findBuildable(store: WorkStore, id: string) {
  const items = await store.list();
  const item = items.find((candidate) => candidate.id === id);
  if (item === undefined) {
    const debt = (await store.debts()).find((candidate) => candidate.id === id);
    if (debt !== undefined)
      return { record: deliveryFacts(debt), unit: null, items };
    throw new WorkError(
      `${id}: the work store does not list this id. Pass the id of a story, bug, todo or debt the work store holds.`,
    );
  }
  if (!("built" in item)) {
    throw new WorkError(
      `${id} is a ${item.type}; only a story, bug, todo or debt is built and reviewed. Pass the id of one.`,
    );
  }
  return {
    record: deliveryFacts(item),
    unit: isUnit(item) ? item : null,
    items,
  };
}

async function recordUnitDelivery(
  store: WorkStore,
  items: StoredWorkItem[],
  unit: StoredUnit | null,
  delivery: Partial<BuildFacts>,
): Promise<void> {
  if (unit === null || unit.parent === null) return;
  // The remote list can lag behind a confirmed write. Use its known result for this unit.
  const delivered = { ...unit, ...delivery };
  const tree = treeOf(
    items.map((item) => (item.id === unit.id ? delivered : item)),
  );
  await recordContainerDeliveries(store, delivered, tree);
}

export function deliveryFacts(record: StoredUnit | StoredTodo | StoredDebt) {
  return "type" in record
    ? buildableOf(record)
    : { ...record, criteria: [], closed: !isOpen(record) };
}

function shellWord(value: string) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}
