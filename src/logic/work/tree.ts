import type {
  StoredContainer,
  StoredUnit,
  StoredWorkItem,
} from "../../data/work-store.contract/index.ts";
import { type Disposition, WorkError } from "../work.contract/index.ts";

import { compareIds } from "./ids.ts";

// The work items as a tree: children in id order, ancestors and the units below an item.

export type Tree = {
  roots: StoredWorkItem[];
  get(id: string): StoredWorkItem | undefined;
  childrenOf(item: StoredWorkItem): StoredWorkItem[];
  /** The item itself, then its parent, up to the top level. */
  lineOf(item: StoredWorkItem): StoredWorkItem[];
  /** The item if it is a unit, else every unit below it. */
  unitsAt(item: StoredWorkItem): StoredUnit[];
  /** The disposition of the nearest item in lineOf(item) that has one, else null. */
  dispositionOf(item: StoredWorkItem): Disposition | null;
  /** True when the item is wontfix, inherited too: it then counts towards neither progress nor blockades. */
  isWontfix(item: StoredWorkItem): boolean;
};

export function treeOf(items: StoredWorkItem[]): Tree {
  const byId = new Map(items.map((item) => [item.id, item]));
  rejectOrphans(items, byId);
  const children = childrenByParent(items);
  const childrenOf = (item: StoredWorkItem) => children.get(item.id) ?? [];
  const lineOf = (item: StoredWorkItem): StoredWorkItem[] => {
    const parent = item.parent === null ? undefined : byId.get(item.parent);
    return parent === undefined ? [item] : [item, ...lineOf(parent)];
  };
  const unitsAt = (item: StoredWorkItem): StoredUnit[] =>
    isUnit(item) ? [item] : childrenOf(item).flatMap(unitsAt);
  const dispositionOf = (item: StoredWorkItem): Disposition | null =>
    lineOf(item).find((line) => line.disposition !== null)?.disposition ?? null;
  return {
    roots: children.get(null) ?? [],
    get: (id) => byId.get(id),
    childrenOf,
    lineOf,
    unitsAt,
    dispositionOf,
    isWontfix: (item) => !item.completed && dispositionOf(item) === "wontfix",
  };
}

export function isUnit(item: StoredWorkItem): item is StoredUnit {
  return item.type === "story" || item.type === "bug";
}

export function isContainer(item: StoredWorkItem): item is StoredContainer {
  return item.type === "epic" || item.type === "feature";
}

function childrenByParent(
  items: StoredWorkItem[],
): Map<string | null, StoredWorkItem[]> {
  const sorted = [...items].sort((a, b) => compareIds(a.id, b.id));
  return Map.groupBy(sorted, (item) => item.parent);
}

function rejectOrphans(
  items: StoredWorkItem[],
  byId: ReadonlyMap<string, StoredWorkItem>,
) {
  const orphan = items.find(
    (item) => item.parent !== null && !byId.has(item.parent),
  );
  if (orphan) {
    throw new WorkError(
      `${orphan.id} names the parent "${orphan.parent}", which the work store does not list. Add the parent or move the item.`,
    );
  }
}
