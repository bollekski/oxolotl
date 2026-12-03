import type {
  BuildFacts,
  Criterion,
  StoredContainer,
  StoredTodo,
  StoredUnit,
  StoredWorkItem,
  WorkStore,
} from "../../data/work-store.contract/index.ts";
import type { Delivery } from "../work.contract/index.ts";
import { isContainer, type Tree } from "./tree.ts";

// docs/domain-model.md, "Derived dimensions": delivery comes from `built`, the verdict and the
// ticks, and *delivered* from delivery and `review: required`.

/** Of a record with its criteria; a todo and a debt have none. */
export function deliveryOf(
  facts: BuildFacts,
  criteria: readonly Criterion[],
): Delivery {
  const verified =
    facts.verified !== null && criteria.every((criterion) => criterion.ticked);
  if (facts.completed)
    return facts.changes === null && verified ? "verified" : "built";
  if (facts.changes !== null) return "unmet";
  if (facts.verified !== null) {
    return verified ? "verified" : "unmet";
  }
  return facts.built !== null ? "built" : "open";
}

/** What decides whether a story, bug, todo or debt is delivered. */
type Buildable = BuildFacts & {
  criteria: readonly Criterion[];
  /** A done todo, or a paid or superseded debt: finished even without `built`. */
  closed: boolean;
};

export function isDelivered(record: Buildable): boolean {
  if (record.completed) return true;
  const delivery = deliveryOf(record, record.criteria);
  // `accepted` is an approval on top of `verified`.
  if (delivery === "verified" || delivery === "accepted") return true;
  if (record.reviewRequired) return false;
  return delivery === "built" || record.closed;
}

/** Built with `review: required` and no verdict. */
export function awaitsReview(record: Buildable): boolean {
  return (
    !record.completed &&
    record.reviewRequired &&
    deliveryOf(record, record.criteria) === "built"
  );
}

export function buildableOf(item: StoredUnit | StoredTodo): Buildable {
  return item.type === "todo"
    ? { ...item, criteria: [], closed: item.done !== null }
    : { ...item, closed: false };
}

export function allUnitsDelivered(
  container: StoredContainer,
  tree: Tree,
): boolean {
  const units = tree.unitsAt(container);
  return (
    units.length > 0 &&
    units.every(
      (unit) => tree.isWontfix(unit) || isDelivered(buildableOf(unit)),
    )
  );
}

export async function recordContainerDeliveries(
  store: WorkStore,
  item: StoredWorkItem,
  tree: Tree,
): Promise<void> {
  for (const container of tree.lineOf(item).filter(isContainer)) {
    if (
      !container.firstDelivered &&
      !tree.isWontfix(container) &&
      allUnitsDelivered(container, tree)
    ) {
      await store.setFact(container.id, "first_delivered", "true");
    }
  }
}
