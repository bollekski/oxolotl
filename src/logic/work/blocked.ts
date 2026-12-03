import type { StoredWorkItem } from "../../data/work-store.contract/index.ts";
import { allUnitsDelivered, buildableOf, isDelivered } from "./delivery.ts";
import { isContainer, type Tree } from "./tree.ts";

// docs/domain-model.md, "Derived dimensions": a target blocks until it is delivered or wontfix,
// and a wontfix item takes part in no blockade.

export function blockersOf(item: StoredWorkItem, tree: Tree): string[] {
  if (tree.isWontfix(item)) return [];
  const targets = new Set(tree.lineOf(item).flatMap((line) => line.blockedBy));
  return [...targets].filter((id) => !isSettled(id, tree));
}

// An unknown target keeps blocking: guessing it away would hide a typo, and check reports it.
function isSettled(id: string, tree: Tree): boolean {
  const target = tree.get(id);
  if (target === undefined) return false;
  if (target.completed || tree.isWontfix(target)) return true;
  return isContainer(target)
    ? target.firstDelivered === true || allUnitsDelivered(target, tree)
    : isDelivered(buildableOf(target));
}
