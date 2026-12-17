import type {
  StoredContainer,
  StoredUnit,
  StoredWorkItem,
} from "../../data/work-store.contract/index.ts";
import type {
  Delivery,
  ItemStatus,
  Maturity,
  NextItem,
  Progress,
} from "../work.contract/index.ts";
import { blockersOf } from "./blocked.ts";
import {
  awaitsReview,
  buildableOf,
  deliveryOf,
  isDelivered,
} from "./delivery.ts";
import { isContainer, isUnit, type Tree, treeOf } from "./tree.ts";

export function statusOf(
  items: StoredWorkItem[],
  skillOf?: (item: StoredWorkItem) => Pick<NextItem, "effectiveSkill">,
): NextItem[] {
  const tree = treeOf(items);
  const subtree = (item: StoredWorkItem): NextItem[] => {
    const own = ownStatus(item, tree);
    const below = tree.childrenOf(item).flatMap(subtree);
    const progress = below
      .filter((status) => status.parent === item.id)
      .reduce((total, child) => sum(total, child.progress), own.progress);
    return [{ ...own, ...skillOf?.(item), progress }, ...below];
  };
  return tree.roots.flatMap(subtree);
}

function ownStatus(item: StoredWorkItem, tree: Tree): ItemStatus {
  const { id, type, title, parent, blockedBy } = item;
  const unit = isUnit(item) ? item : null;
  const buildable =
    isUnit(item) || item.type === "todo" ? buildableOf(item) : null;
  const delivery =
    buildable === null ? null : deliveryOf(buildable, buildable.criteria);
  const todo = item.type === "todo" ? item : null;
  return {
    ...(item.completed ? { completed: item.completed } : {}),
    id,
    type,
    title,
    parent,
    blockedBy,
    delivery,
    delivered: item.completed
      ? true
      : buildable === null
        ? emptyDelivered(item, tree)
        : isDelivered(buildable),
    awaitsReview: buildable === null ? null : awaitsReview(buildable),
    maturity: isContainer(item) ? maturityOf(item, tree) : null,
    due: todo?.due ?? null,
    done: todo?.done ?? null,
    disposition: tree.dispositionOf(item),
    blocked: blockersOf(item, tree),
    progress:
      unit === null || delivery === null || tree.isWontfix(unit)
        ? noProgress()
        : unitProgress(unit, delivery),
  };
}

// docs/domain-model.md: cut when stories or features lie below or it was delivered once; bugs
// alone leave it raw.
function maturityOf(container: StoredContainer, tree: Tree): Maturity {
  return container.firstDelivered || isCut(tree.childrenOf(container))
    ? "cut"
    : "raw";
}

/** True for a container delivered once whose units are gone; null when its units tell. */
function emptyDelivered(item: StoredWorkItem, tree: Tree): true | null {
  return isContainer(item) &&
    item.firstDelivered &&
    tree.unitsAt(item).length === 0
    ? true
    : null;
}

export function isCut(children: readonly StoredWorkItem[]): boolean {
  return children.some(
    (child) => child.type === "story" || child.type === "feature",
  );
}

function unitProgress(unit: StoredUnit, delivery: Delivery): Progress {
  const progress = noProgress();
  progress.units[delivery] = 1;
  progress.criteria = {
    ticked: unit.criteria.filter((criterion) => criterion.ticked).length,
    total: unit.criteria.length,
  };
  return progress;
}

// The one place that lists every delivery value; the compiler keeps it complete.
const noUnits: Readonly<Record<Delivery, number>> = {
  open: 0,
  built: 0,
  verified: 0,
  unmet: 0,
  accepted: 0,
};
const deliveries = Object.keys(noUnits) as Delivery[];

function noProgress(): Progress {
  return { units: { ...noUnits }, criteria: { ticked: 0, total: 0 } };
}

function sum(a: Progress, b: Progress): Progress {
  const units = { ...a.units };
  for (const delivery of deliveries) units[delivery] += b.units[delivery];
  return {
    units,
    criteria: {
      ticked: a.criteria.ticked + b.criteria.ticked,
      total: a.criteria.total + b.criteria.total,
    },
  };
}
