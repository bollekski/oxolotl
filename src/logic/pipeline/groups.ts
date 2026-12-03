import type { ItemStatus } from "../work.contract/index.ts";

// Independent groups of a run's items (docs/domain-model.md, "Runs"): a start with a worktree
// works each group in a run of its own, so items that do not wait for each other run in parallel.

type NonEmpty<T> = [T, ...T[]];

/**
 * The items split into groups that no `blocked_by` connects. Two items share a group when one
 * waits for the other: a blocker of the item or of an ancestor (ItemStatus.blocked) is the other
 * item or a container that holds it. Each group keeps the order of `items`; the groups come in
 * the order of their first item. Todos and debts wait for nothing and form groups of their own.
 */
export function independentGroups<T extends { id: string }>(
  items: NonEmpty<T>,
  status: ItemStatus[],
): NonEmpty<NonEmpty<T>> {
  const group = items.map((_, index) => index);
  const root = (index: number): number => {
    let at = index;
    while (group[at] !== at) at = group[at] as number;
    return at;
  };
  items.forEach((item, index) => {
    // status lists no debt, and a debt waits for nothing.
    const blockers = status.find(({ id }) => id === item.id)?.blocked ?? [];
    items.forEach((other, otherIndex) => {
      if (blockers.some((blocker) => holds(blocker, other.id)))
        group[root(otherIndex)] = root(index);
    });
  });
  const byRoot = new Map<number, NonEmpty<T>>();
  items.forEach((item, index) => {
    const members = byRoot.get(root(index));
    if (members === undefined) byRoot.set(root(index), [item]);
    else members.push(item);
  });
  const [first, ...rest] = [...byRoot.values()];
  if (first === undefined) throw new Error("independentGroups got no item");
  return [first, ...rest];
}

/** Whether the blocker is the item or a container above it. */
function holds(blocker: string, id: string): boolean {
  return id === blocker || id.startsWith(`${blocker}/`);
}
